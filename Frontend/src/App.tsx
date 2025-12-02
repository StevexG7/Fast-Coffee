import React, { useEffect, useMemo, useState } from 'react';
import { apiCreateOrder, apiGetProducts, apiLogin, apiRegister, Product } from './api';
import { formatPriceCOP } from './utils';
import Header from './components/Header';
import { Inicio, SobreNosotros, Ajustes, Carrito } from './components/Pages';
import './App.css';

type Page = 'inicio' | 'sobre-nosotros' | 'ajustes' | 'carrito';
type Theme = 'light' | 'dark';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('fc_token'));
  const [qty, setQty] = useState<Record<number, number>>({});
  const [authOpen, setAuthOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [currentPage, setCurrentPage] = useState<Page>('inicio');
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem('fc_theme') as Theme | null;
    return stored || 'dark';
  });

  // Sincronizar clase del tema con el body
  useEffect(() => {
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.classList.add(theme === 'dark' ? 'theme-dark' : 'theme-light');
    localStorage.setItem('fc_theme', theme);
  }, [theme]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const list = await apiGetProducts();
        setProducts(list);
      } catch (e) {
        setError('No se pudieron cargar los productos');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const total = useMemo(() => {
    return products.reduce((acc, p) => acc + (qty[p.id] || 0) * p.price_cents, 0);
  }, [qty, products]);

  const hasItems = useMemo(() => {
    return Object.values(qty).some(v => v > 0);
  }, [qty]);

  const cartItemsCount = useMemo(() => {
    return Object.values(qty).reduce((sum, v) => sum + v, 0);
  }, [qty]);

  function setProductQty(id: number, value: number) {
    setQty(prev => ({ ...prev, [id]: Math.max(0, Math.floor(value || 0)) }));
  }

  async function doRegister() {
    try {
      const res = await apiRegister(email, password, fullName || undefined);
      localStorage.setItem('fc_token', res.token);
      setToken(res.token);
      setAuthOpen(false);
      setEmail('');
      setPassword('');
      setFullName('');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al registrar';
      alert(msg);
    }
  }

  async function doLogin() {
    try {
      const res = await apiLogin(email, password);
      localStorage.setItem('fc_token', res.token);
      setToken(res.token);
      setAuthOpen(false);
      setEmail('');
      setPassword('');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error de login';
      alert(msg);
    }
  }

  function doLogout() {
    localStorage.removeItem('fc_token');
    setToken(null);
    setQty({});
  }

  async function createOrder() {
    try {
      if (!token) {
        setAuthOpen(true);
        return;
      }
      const items = Object.entries(qty)
        .filter(([, q]) => Number(q) > 0)
        .map(([id, q]) => ({ productId: Number(id), quantity: Number(q) }));
      if (items.length === 0) return;
      await apiCreateOrder(token, items);
      setOrderSuccess(true);
      setQty({});
      setTimeout(() => setOrderSuccess(false), 3000);
    } catch (e) {
      alert('No se pudo crear el pedido (revisa stock)');
    }
  }

  function goToCart() {
    if (!token) {
      setAuthOpen(true);
      return;
    }
    setCurrentPage('carrito');
  }

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="app">
      <Header
        token={token}
        onAuthClick={() => setAuthOpen(true)}
        onNavChange={setCurrentPage}
        currentPage={currentPage}
        cartItemsCount={cartItemsCount}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {authOpen && (
        <section className="auth-section">
          <div className="auth-toggle" onClick={() => setAuthOpen(!authOpen)}>
            <h3>{token ? 'Sesión activa' : 'Iniciar sesión / Registrarse'}</h3>
            <span style={{ fontSize: '12px', color: '#999' }}>{authOpen ? '▲' : '▼'}</span>
          </div>
          {authOpen && (
            <div className="auth-content">
              <div className="auth-inputs">
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
                <input
                  type="password"
                  placeholder="Contraseña"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Nombre completo (opcional)"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                />
              </div>
              <div className="auth-buttons">
                <button className="btn" onClick={doLogin}>Iniciar sesión</button>
                <button className="btn btn-secondary" onClick={doRegister}>Registrarse</button>
                {token && (
                  <button className="btn btn-secondary" onClick={doLogout}>Cerrar sesión</button>
                )}
              </div>
              <div className="auth-status">
                {token ? '✓ Sesión iniciada' : 'Ingresa o crea una cuenta para realizar pedidos'}
              </div>
            </div>
          )}
        </section>
      )}

      {currentPage === 'inicio' && (
        <Inicio
          products={products}
          loading={loading}
          error={error}
          qty={qty}
          onQtyChange={setProductQty}
        />
      )}

      {currentPage === 'sobre-nosotros' && <SobreNosotros />}
      {currentPage === 'ajustes' && <Ajustes />}
      {currentPage === 'carrito' && (
        <Carrito
          products={products}
          qty={qty}
          onQtyChange={setProductQty}
          total={total}
          formatPrice={formatPriceCOP}
          onCreateOrder={createOrder}
          orderSuccess={orderSuccess}
        />
      )}

      {hasItems && currentPage === 'inicio' && (
        <div className="cart-summary">
          <div className="cart-total">
            <span className="cart-total-label">Total:</span>
            <span className="cart-total-amount">{formatPriceCOP(total)}</span>
          </div>
          <button
            className="btn cart-button"
            onClick={goToCart}
            disabled={!token}
          >
            Ver carrito
          </button>
        </div>
      )}
    </div>
  );
}
