 -- Extra seed idempotente: nuevos productos de café y usuario de prueba (no admin)

 -- Usuario de prueba (idempotente)
 INSERT INTO users (email, password_hash, full_name, role)
 SELECT 'cliente@example.com', 'cliente123', 'Cliente Demo', 'customer'
 WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'cliente@example.com');

 -- 3 tipos de café (idempotentes por nombre)
 INSERT INTO products (name, description, price_cents, stock, is_active)
 SELECT 'Café en cápsula', 'Cápsulas compatibles, caja x10', 1200, 30, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Café en cápsula');

 INSERT INTO products (name, description, price_cents, stock, is_active)
 SELECT 'Café molido', 'Blend molido para filtros y moka', 900, 20, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Café molido');

 INSERT INTO products (name, description, price_cents, stock, is_active)
 SELECT 'Café en grano', 'Tostado medio, bolsa 500g', 1500, 18, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Café en grano');

-- Aumentar stock de todos los productos a 1000 unidades para pruebas
UPDATE products
SET stock = 1000
WHERE stock < 1000;


