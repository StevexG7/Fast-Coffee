 -- Seed data for basic e-commerce

 -- Admin (idempotente)
 INSERT INTO users (email, password_hash, full_name, role)
 SELECT 'nitsongarcia@gmail.com', 'Superadmin322900', 'Administrador', 'admin'
 WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'nitsongarcia@gmail.com');

 -- Productos demo (idempotentes por nombre)
INSERT INTO products (name, description, price_cents, stock, is_active)
SELECT 'Café Espresso', 'Shot de espresso intenso (aprox. 30 ml)', 600000, 25, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Café Espresso');

 INSERT INTO products (name, description, price_cents, stock, is_active)
SELECT 'Capuchino', 'Café con leche espumosa 12 oz', 950000, 15, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Capuchino');

 INSERT INTO products (name, description, price_cents, stock, is_active)
SELECT 'Latte Vainilla', 'Latte sabor vainilla 12 oz', 1050000, 10, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Latte Vainilla');

 INSERT INTO products (name, description, price_cents, stock, is_active)
SELECT 'Cold Brew', 'Café en frío, 500 ml', 1150000, 8, 1
 WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Cold Brew');

 -- Optional example order to test stock + totals (solo si no existe un pedido reciente de este usuario)
 INSERT INTO orders (user_id, status)
 SELECT (SELECT id FROM users WHERE email = 'nitsongarcia@gmail.com'), 'pending'
 WHERE NOT EXISTS (
   SELECT 1 FROM orders WHERE user_id = (SELECT id FROM users WHERE email = 'nitsongarcia@gmail.com')
 );

 INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents)
 SELECT 
 	(SELECT id FROM orders WHERE user_id = (SELECT id FROM users WHERE email = 'nitsongarcia@gmailom') ORDER BY id DESC LIMIT 1) AS order_id,
 	p.id,
 	2 AS quantity,
 	p.price_cents AS unit_price_cents
 FROM products p
 WHERE p.name = 'Café Espresso'
   AND EXISTS (SELECT 1 FROM orders WHERE user_id = (SELECT id FROM users WHERE email = 'nitsongarcia@gmail.com'))
   AND NOT EXISTS (
     SELECT 1 FROM order_items oi
     WHERE oi.order_id = (SELECT id FROM orders WHERE user_id = (SELECT id FROM users WHERE email = 'nitsongarcia@gmail.com') ORDER BY id DESC LIMIT 1)
       AND oi.product_id = (SELECT id FROM products WHERE name = 'Café Espresso')
   );

