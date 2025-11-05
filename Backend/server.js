import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { db, run, get, all, withTransaction } from './db.js';

const app = express();
const ALLOWED_ORIGIN = process.env.ORIGIN || 'http://localhost:5173';
app.use(helmet());
app.use(cors({ origin: ALLOWED_ORIGIN }));
app.options('*', cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

const PORT = process.env.PORT || 3001;

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// Helpers
async function createSession(userId, days = 7) {
  const id = uuidv4();
  const now = new Date();
  const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  await run(db, 'INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, CURRENT_TIMESTAMP, ?)', [id, userId, expires.toISOString()]);
  return id;
}

async function getSession(token) {
  if (!token) return null;
  return await get(db, 'SELECT s.id, s.user_id, s.expires_at, u.email, u.role, u.full_name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > CURRENT_TIMESTAMP', [token]);
}

function authMiddleware(required = true) {
  return async (req, res, next) => {
    try {
      const auth = req.headers['authorization'] || '';
      const token = auth.startsWith('Bearer ') ? auth.substring(7) : null;
      const session = await getSession(token);
      if (!session && required) return res.status(401).json({ error: 'Unauthorized' });
      req.user = session || null;
      next();
    } catch (e) {
      res.status(500).json({ error: 'Auth error' });
    }
  };
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  next();
}

// Auth endpoints
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password, fullName } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || email.length < 3 || password.length < 1) {
      return res.status(400).json({ error: 'email and password required' });
    }
    const existing = await get(db, 'SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'email already exists' });

    let passwordHash = password;
    if (password.length >= 4) {
      try { passwordHash = await bcrypt.hash(password, 10); } catch {}
    }

    const result = await run(db, 'INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)', [email, passwordHash, fullName || null, 'customer']);
    const token = await createSession(result.lastID);
    res.status(201).json({ token });
  } catch (e) {
    res.status(500).json({ error: 'register failed' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'invalid payload' });
    const user = await get(db, 'SELECT * FROM users WHERE email = ?', [email]);
    if (!user) return res.status(401).json({ error: 'invalid credentials' });

    const stored = user.password_hash || '';
    let ok = false;
    if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
      try { ok = await bcrypt.compare(password, stored); } catch { ok = false; }
    } else {
      ok = stored === password; // fallback texto plano para fase inicial
    }
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });

    const token = await createSession(user.id);
    res.json({ token });
  } catch (e) {
    res.status(500).json({ error: 'login failed' });
  }
});

app.post('/auth/logout', authMiddleware(true), async (req, res) => {
  try {
    const auth = req.headers['authorization'] || '';
    const token = auth.startsWith('Bearer ') ? auth.substring(7) : null;
    if (token) await run(db, 'DELETE FROM sessions WHERE id = ?', [token]);
    res.json({ ok: true });
  } catch {
    res.json({ ok: true });
  }
});

app.get('/auth/me', authMiddleware(true), async (req, res) => {
  const { email, role, full_name } = req.user;
  res.json({ email, role, fullName: full_name });
});

// Products
app.get('/products', async (req, res) => {
  try {
    const products = await all(db, 'SELECT * FROM v_products_available');
    res.json(products);
  } catch (e) {
    res.status(500).json({ error: 'failed to list products' });
  }
});

app.post('/products', authMiddleware(true), adminOnly, async (req, res) => {
  try {
    const { name, description, price_cents, stock, is_active } = req.body || {};
    if (typeof name !== 'string' || name.trim() === '' || Number.isNaN(Number(price_cents))) {
      return res.status(400).json({ error: 'name and price_cents required' });
    }
    const result = await run(db,
      'INSERT INTO products (name, description, price_cents, stock, is_active) VALUES (?, ?, ?, ?, ?)',
      [name, description || null, Number(price_cents), Number(stock ?? 0), Number(is_active ?? 1)]
    );
    const product = await get(db, 'SELECT * FROM products WHERE id = ?', [result.lastID]);
    res.status(201).json(product);
  } catch (e) {
    res.status(500).json({ error: 'failed to create product' });
  }
});

// Orders
app.post('/orders', authMiddleware(true), async (req, res) => {
  try {
    const { items } = req.body || {}; // [{ productId, quantity }]
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'items required' });
    for (const it of items) {
      if (!it || Number.isNaN(Number(it.productId)) || Number.isNaN(Number(it.quantity)) || Number(it.quantity) <= 0) {
        return res.status(400).json({ error: 'invalid items' });
      }
    }

    const result = await withTransaction(async () => {
      const orderRes = await run(db, 'INSERT INTO orders (user_id, status, total_cents) VALUES (?, ?, 0)', [req.user.user_id, 'pending']);
      const orderId = orderRes.lastID;
      for (const it of items) {
        const product = await get(db, 'SELECT id, price_cents FROM products WHERE id = ?', [it.productId]);
        if (!product) throw new Error('product not found');
        const qty = Number(it.quantity || 0);
        if (!qty || qty <= 0) throw new Error('invalid quantity');
        await run(db, 'INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents) VALUES (?, ?, ?, ?)', [orderId, product.id, qty, product.price_cents]);
      }
      return orderId;
    });

    const order = await get(db, 'SELECT * FROM orders WHERE id = ?', [result]);
    res.status(201).json(order);
  } catch (e) {
    if (String(e.message || '').includes('Not enough stock')) {
      return res.status(400).json({ error: 'not enough stock' });
    }
    res.status(500).json({ error: 'failed to create order' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'not found' });
});

// Generic error handler (fallback)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err, req, res, next) => {
  try { console.error(err); } catch {}
  res.status(500).json({ error: 'internal error' });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});


