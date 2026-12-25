-- ============================================================================
-- Concept Store — seed data (demo products with variants, promo codes, admin user)
-- Apply AFTER schema.sql:  mysql -u csstore -p concept_store < seed.sql
-- Admin login: admin@concept-store.example / Admin#1234  (password_hash below)
-- SECURITY: This is a DEV-ONLY seed. Change the admin password immediately
-- after first deployment, or delete this user and create a new one via the API.
-- ============================================================================
-- Idempotent re-run: clear tables before seeding (schema.sql already created them)
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE order_items;
TRUNCATE TABLE orders;
TRUNCATE TABLE webhook_events;
TRUNCATE TABLE product_images;
TRUNCATE TABLE product_variants;
TRUNCATE TABLE products;
TRUNCATE TABLE categories;
TRUNCATE TABLE collections;
TRUNCATE TABLE promo_codes;
TRUNCATE TABLE shipping_zones;
TRUNCATE TABLE site_settings;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- Admin user (password: Admin#1234)
INSERT INTO users (name, email, password_hash, role, locale) VALUES
('Site Admin', 'admin@concept-store.example',
 '$2y$12$rqyqtPyI..FWkn8KlSTg2O8bnp3ot9qT2HPslkvNJbZ.c6UMLJMfm', 'admin', 'mk');

-- ----------------------------------------------------------------------------
-- Shipping zones
INSERT INTO shipping_zones (name, countries, price, free_over, sort_order) VALUES
('Domestic (MK)',        'MK',           153.75, 3075.00, 1),
('Regional (EU)',        'RS,AL,XK,ME,BG,GR,RO,HR,SI,TR', 369.00, 7380.00, 2),
('Worldwide (fallback)', '*',            922.50, 15375.00, 3);

-- ----------------------------------------------------------------------------
-- Categories
INSERT INTO categories (id, parent_id, name, slug, description, is_active, sort_order) VALUES
(1, NULL, 'KonCEPT Tees',    'koncept-tees',   'Premium statement t-shirts with bold designs',   1, 1),
(2, NULL, 'Hoodies & More',  'hoodies-more',   'Cozy hoodies, sweatshirts and outerwear',       1, 2),
(3, NULL, 'Accessories',     'accessories',    'Caps, tote bags, stickers and more',             1, 3),
(4, 1,    'Limited Drops',   'limited-drops',  'Small-batch releases, while stocks last',       1, 1);

-- ----------------------------------------------------------------------------
-- Collections (flat editorial edits shown on the storefront Collections page)
INSERT INTO collections (id, name, slug, description, is_active, sort_order) VALUES
(1, 'Autumn Objects',   'autumn-objects',   'A curated edit of warm, tactile pieces.',            1, 1),
(2, 'Minimal Ceramics', 'minimal-ceramics', 'Hand-thrown vessels and tableware in quiet glazes.', 1, 2),
(3, 'Studio Lighting',  'studio-lighting',  'Sculptural lamps for soft, warm evenings in.',       1, 3),
(4, 'Everyday Carry',   'everyday-carry',   'Durable bags, wallets and tools built for daily use.', 1, 4);

-- ----------------------------------------------------------------------------
-- Products
INSERT INTO products (id, category_id, name, slug, sku, short_description, description, is_active, is_featured, is_new) VALUES
(1, 1, 'MK-Host Concept Tee',      'mk-host-concept-tee',     'TEE-MKH-001', 'The flagship tee — minimal logo, maximum comfort.',      'Heavyweight 220gsm cotton tee with the Concept Store monogram. Pre-shrunk, relaxed fit.',   1, 1, 0),
(2, 1, 'Midnight Grid Tee',        'midnight-grid-tee',        'TEE-GRID-002', 'Grid print on deep indigo — a night-coder favourite.', 'Screen-printed grid pattern that glows under UV. 100% combed cotton.',                        1, 1, 0),
(3, 4, 'Alpha Drop #001',          'alpha-drop-001',           'TEE-ALPHA-01','Numbered drop #001 of 200. When they are gone, they are gone.', 'Limited small-batch release with hand-numbered care card. Restocks never.', 1, 0, 1),
(4, 2, 'Concept Hoodie — Ash',     'concept-hoodie-ash',       'HOD-ASH-001', 'Brushed fleece hoodie with kangaroo pocket.',          '320gsm brushed-back fleece, double-layer hood, metal-tipped drawcords.',                     1, 1, 0),
(5, 2, 'Concept Hoodie — Black',   'concept-hoodie-black',     'HOD-BLK-002', 'The same great hoodie, in stealth black.',             '320gsm brushed-back fleece. Black-on-black embroidery on the chest.',                         1, 0, 0),
(6, 3, 'Canvas Tote Bag',          'canvas-tote-bag',          'ACC-TOTE-001','Heavy-duty 12oz canvas tote for all your merch.',      '12oz canvas, reinforced handles, interior slip pocket. Fits A4 and a 15" laptop.',             1, 0, 0),
(7, 3, 'Logo Cap — Unisex',        'logo-cap-unisex',          'ACC-CAP-001', 'Six-panel cap with embroidered logo.',                 'Adjustable strap, structured crown, breathable eyelets.',                                      1, 0, 0),
(8, 3, 'Holographic Sticker Pack','holographic-sticker-pack',  'ACC-STK-001', 'Five holographic stickers for laptops and bottles.',   'Waterproof holographic finish, 5 designs per pack.',                                           1, 0, 1);

-- ----------------------------------------------------------------------------
-- Product variants (price in MINOR units of MKD: 1537 = 15.37 MKD)
INSERT INTO product_variants (product_id, name, sku, price, stock, is_active, attributes) VALUES
(1, 'S / White',   'TEE-MKH-001-S-WHT', 153688, 40, 1, '{"size":"S","color":"white"}'),
(1, 'M / White',   'TEE-MKH-001-M-WHT', 153688, 60, 1, '{"size":"M","color":"white"}'),
(1, 'L / White',   'TEE-MKH-001-L-WHT', 153688, 50, 1, '{"size":"L","color":"white"}'),
(1, 'XL / White',  'TEE-MKH-001-XL-WHT',165988, 25, 1, '{"size":"XL","color":"white"}'),
(2, 'S / Indigo',  'TEE-GRID-002-S-IND',172138, 30, 1, '{"size":"S","color":"indigo"}'),
(2, 'M / Indigo',  'TEE-GRID-002-M-IND',172138, 45, 1, '{"size":"M","color":"indigo"}'),
(2, 'L / Indigo',  'TEE-GRID-002-L-IND',172138, 35, 1, '{"size":"L","color":"indigo"}'),
(3, 'M / Black',   'TEE-ALPHA-01-M-BLK',215188, 8,  1, '{"size":"M","color":"black","drop":"001"}'),
(3, 'L / Black',   'TEE-ALPHA-01-L-BLK',215188, 6,  1, '{"size":"L","color":"black","drop":"001"}'),
(3, 'XL / Black',  'TEE-ALPHA-01-XL-BLK',215188, 4, 1, '{"size":"XL","color":"black","drop":"001"}'),
(4, 'S / Ash',     'HOD-ASH-001-S-ASH', 307438, 20, 1, '{"size":"S","color":"ash"}'),
(4, 'M / Ash',     'HOD-ASH-001-M-ASH', 307438, 30, 1, '{"size":"M","color":"ash"}'),
(4, 'L / Ash',     'HOD-ASH-001-L-ASH', 307438, 25, 1, '{"size":"L","color":"ash"}'),
(4, 'XL / Ash',    'HOD-ASH-001-XL-ASH',325888, 15, 1, '{"size":"XL","color":"ash"}'),
(5, 'M / Black',   'HOD-BLK-002-M-BLK', 307438, 18, 1, '{"size":"M","color":"black"}'),
(5, 'L / Black',   'HOD-BLK-002-L-BLK', 307438, 22, 1, '{"size":"L","color":"black"}'),
(6, 'One size / Natural', 'ACC-TOTE-001-OS', 122938, 80, 1, '{"size":"one"}'),
(7, 'One size',    'ACC-CAP-001-OS',    110638, 60, 1, '{"size":"one"}'),
(8, 'Pack of 5',   'ACC-STK-001-P5',    61438,  120,1, '{"pack":"5"}');

-- ----------------------------------------------------------------------------
-- Promo codes
INSERT INTO promo_codes (code, name, discount_type, discount_value, min_subtotal_minor, max_uses, used_count, starts_at, expires_at, is_active) VALUES
('WELCOME10',  '10% попуст за сите нови клиентки', 'percent', 10,  NULL, NULL, 0, NULL, NULL, 1),
('SAVE5',      '307.50 ден. попуст за нарачки над 3.075 ден.', 'fixed', 30750, 307500, 1000, 0, NULL, NULL, 1),
('DROP15',     '15% попуст на лимитираните серии',             'percent', 15,  NULL, 500,  0, NULL, NULL, 1),
('EXPIRED20',  'Истечен тест код',                 'percent', 20,  NULL, NULL,  0, '2026-01-01 00:00:00', '2026-06-01 00:00:00', 1);

-- ----------------------------------------------------------------------------
-- Site settings
INSERT INTO site_settings (skey, svalue, setting_group, value_type, is_public) VALUES
('store_name',        'Concept Store',                    'general', 'string', 1),
('currency',          'MKD',                              'general', 'string', 1),
('currency_symbol',   'ден.',                               'general', 'string', 1),
('free_shipping_threshold', '5000',                       'shipping','int',    1),
('contact_email',     'hello@concept-store.example',      'general', 'string', 1),
('meta_description',  'Concept store — tees, hoodies & accessories with attitude.', 'seo', 'string', 1),
('social_links',      '{"instagram":"https://instagram.com/conceptstore","facebook":"https://facebook.com/conceptstore"}', 'general', 'json', 1);
