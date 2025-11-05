PRAGMA foreign_keys = ON;

-- Basic e-commerce schema (SQLite)

-- USERS: account storage for login
CREATE TABLE IF NOT EXISTS users (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	email TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	full_name TEXT,
	role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
	created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- SESSIONS: simple token-based login sessions
CREATE TABLE IF NOT EXISTS sessions (
	id TEXT PRIMARY KEY,
	user_id INTEGER NOT NULL,
	created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	expires_at DATETIME NOT NULL,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_userId ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiresAt ON sessions(expires_at);

-- PRODUCTS: items for sale
CREATE TABLE IF NOT EXISTS products (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	description TEXT,
	price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
	stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
	is_active INTEGER NOT NULL DEFAULT 1, -- 1=true, 0=false
	created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_isActive ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock);

-- AUTO touch updated_at on products
CREATE TRIGGER IF NOT EXISTS trg_products_touch_updated_at
AFTER UPDATE ON products
FOR EACH ROW
BEGIN
	UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- ORDERS: purchase records
CREATE TABLE IF NOT EXISTS orders (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	user_id INTEGER,
	status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','cancelled')),
	total_cents INTEGER NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
	created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_userId ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- ORDER ITEMS: products within orders
CREATE TABLE IF NOT EXISTS order_items (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	order_id INTEGER NOT NULL,
	product_id INTEGER NOT NULL,
	quantity INTEGER NOT NULL CHECK (quantity > 0),
	unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
	FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
	FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
	UNIQUE(order_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_order_items_orderId ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_productId ON order_items(product_id);

-- Prevent overselling: ensure there is enough stock before adding items
CREATE TRIGGER IF NOT EXISTS trg_order_items_before_insert_check_stock
BEFORE INSERT ON order_items
FOR EACH ROW
BEGIN
	SELECT CASE
		WHEN (SELECT stock FROM products WHERE id = NEW.product_id) < NEW.quantity THEN
			RAISE(ABORT, 'Not enough stock for this product')
	END;
END;

-- After adding an item: decrement stock and update order total
CREATE TRIGGER IF NOT EXISTS trg_order_items_after_insert_update_stock_total
AFTER INSERT ON order_items
FOR EACH ROW
BEGIN
	UPDATE products
	SET stock = stock - NEW.quantity
	WHERE id = NEW.product_id;

	UPDATE orders
	SET total_cents = COALESCE(total_cents, 0) + (NEW.quantity * NEW.unit_price_cents)
	WHERE id = NEW.order_id;
END;

-- Adjust stock and order total if quantity changes
CREATE TRIGGER IF NOT EXISTS trg_order_items_after_update_adjust_stock_total
AFTER UPDATE OF quantity, unit_price_cents ON order_items
FOR EACH ROW
BEGIN
	-- restore old impact
	UPDATE products SET stock = stock + OLD.quantity WHERE id = OLD.product_id;
	UPDATE orders SET total_cents = COALESCE(total_cents, 0) - (OLD.quantity * OLD.unit_price_cents) WHERE id = OLD.order_id;
	-- apply new impact
	UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;
	UPDATE orders SET total_cents = COALESCE(total_cents, 0) + (NEW.quantity * NEW.unit_price_cents) WHERE id = NEW.order_id;
END;

-- Prevent overselling when updating quantity: ensure available stock covers the change
CREATE TRIGGER IF NOT EXISTS trg_order_items_before_update_check_stock
BEFORE UPDATE OF quantity ON order_items
FOR EACH ROW
BEGIN
	-- available stock after reverting old qty
	SELECT CASE
		WHEN (
			(SELECT stock FROM products WHERE id = OLD.product_id) + OLD.quantity
		) < NEW.quantity THEN
			RAISE(ABORT, 'Not enough stock to increase quantity')
	END;
END;

-- When removing an item: restore stock and order total
CREATE TRIGGER IF NOT EXISTS trg_order_items_after_delete_restore_stock_total
AFTER DELETE ON order_items
FOR EACH ROW
BEGIN
	UPDATE products
	SET stock = stock + OLD.quantity
	WHERE id = OLD.product_id;

	UPDATE orders
	SET total_cents = COALESCE(total_cents, 0) - (OLD.quantity * OLD.unit_price_cents)
	WHERE id = OLD.order_id;
END;

-- Auto-toggle product active state based on stock
CREATE TRIGGER IF NOT EXISTS trg_products_after_stock_change_toggle_active
AFTER UPDATE OF stock ON products
FOR EACH ROW
BEGIN
	UPDATE products SET is_active = CASE WHEN NEW.stock > 0 THEN 1 ELSE 0 END WHERE id = NEW.id;
END;

-- Convenience view: only products available for sale
CREATE VIEW IF NOT EXISTS v_products_available AS
SELECT id, name, description, price_cents, stock, created_at, updated_at
FROM products
WHERE is_active = 1 AND stock > 0;


