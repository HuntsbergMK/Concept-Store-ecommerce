-- ============================================================================
-- Concept Store — MySQL schema (8.0+)
-- Money rule: product_variants.price is INTEGER MINOR units of the store
-- currency (MKD); orders store
-- DECIMAL(12,2) MAIN units. Never mix the two.
-- Apply: mysql -u csstore -p concept_store < schema.sql
-- ============================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS webhook_events;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS promo_codes;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS collections;
DROP TABLE IF EXISTS product_collections;
DROP TABLE IF EXISTS look_products;
DROP TABLE IF EXISTS looks;
DROP TABLE IF EXISTS brands;
DROP TABLE IF EXISTS shipping_zones;
DROP TABLE IF EXISTS site_settings;
DROP TABLE IF EXISTS users;

-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(190) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('admin','staff') NOT NULL DEFAULT 'staff',
    locale        CHAR(2) NOT NULL DEFAULT 'mk',
    is_active     TINYINT(1) NOT NULL DEFAULT 1,
    last_login_at DATETIME NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- cart_items: database-backed cart (survives session restarts, multi-worker safe)
-- ----------------------------------------------------------------------------
CREATE TABLE cart_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cart_token CHAR(64) NOT NULL,
    variant_id INT UNSIGNED NOT NULL,
    qty INT UNSIGNED NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_cart_variant (cart_token, variant_id),
    KEY idx_cart_token (cart_token),
    CONSTRAINT fk_cart_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ----------------------------------------------------------------------------
CREATE TABLE categories (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    parent_id   INT UNSIGNED NULL,
    name        VARCHAR(120) NOT NULL,
    slug        VARCHAR(140) NOT NULL,
    description TEXT NULL,
    image_path  VARCHAR(255) NULL,
    is_active   TINYINT(1) NOT NULL DEFAULT 1,
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_categories_slug (slug),
    KEY idx_categories_parent (parent_id),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE collections (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(120) NOT NULL,
    slug        VARCHAR(140) NOT NULL,
    description TEXT NULL,
    image_path  VARCHAR(255) NULL,
    is_active   TINYINT(1) NOT NULL DEFAULT 1,
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_collections_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- product_collections: many-to-many product <-> collection links.
-- Migration note: schema.sql is the source of truth for fresh installs.
-- To apply this table to an EXISTING dev DB without dropping anything, use:
--   api/database/migrations/2024_12_24_product_collections.sql
CREATE TABLE product_collections (
    product_id    INT UNSIGNED NOT NULL,
    collection_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (product_id, collection_id),
    KEY idx_pc_collection (collection_id),
    CONSTRAINT fk_pc_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_pc_collection FOREIGN KEY (collection_id) REFERENCES collections (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE looks (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(140) NOT NULL,
    slug        VARCHAR(160) NOT NULL,
    caption     TEXT NULL,
    image_path  VARCHAR(500) NULL,
    is_active   TINYINT(1) NOT NULL DEFAULT 1,
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_looks_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- look_products: many-to-many product <-> look links.
-- Migration note: schema.sql is the source of truth for fresh installs.
-- To apply these tables to an EXISTING dev DB without dropping anything, use:
--   api/database/migrations/2024_12_24_lookbook.sql
CREATE TABLE look_products (
    product_id  INT UNSIGNED NOT NULL,
    look_id     INT UNSIGNED NOT NULL,
    PRIMARY KEY (product_id, look_id),
    KEY idx_lp_product (product_id),
    CONSTRAINT fk_lp_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_lp_look FOREIGN KEY (look_id) REFERENCES looks (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE products (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    category_id  INT UNSIGNED NULL,
    name         VARCHAR(200) NOT NULL,
    slug         VARCHAR(220) NOT NULL,
    sku          VARCHAR(64) NULL,
    short_description VARCHAR(500) NOT NULL DEFAULT '',
    description  MEDIUMTEXT NULL,
    is_active    TINYINT(1) NOT NULL DEFAULT 1,
    is_featured  TINYINT(1) NOT NULL DEFAULT 0,
    is_new       TINYINT(1) NOT NULL DEFAULT 0,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_products_slug (slug),
    KEY idx_products_category (category_id),
    KEY idx_products_active_featured (is_active, is_featured),
    FULLTEXT KEY ft_products_search (name, short_description, description),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- price = MINOR units (e.g. 2499 = 24.99 MKD). stock is authoritative.
CREATE TABLE product_variants (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id  INT UNSIGNED NOT NULL,
    name        VARCHAR(160) NOT NULL,
    sku         VARCHAR(64) NOT NULL,
    price       INT NOT NULL,                     -- MINOR units
    stock       INT NOT NULL DEFAULT 0,
    is_active   TINYINT(1) NOT NULL DEFAULT 1,
    attributes  JSON NULL,                        -- e.g. {"color":"red","size":"M"}
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_variants_sku (sku),
    KEY idx_variants_product (product_id),
    CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE product_images (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id  INT UNSIGNED NOT NULL,
    path        VARCHAR(255) NOT NULL,           -- web path, e.g. uploads/products/xxx.webp
    alt         VARCHAR(200) NOT NULL DEFAULT '',
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_images_product (product_id),
    CONSTRAINT fk_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE promo_codes (
    id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
    code               VARCHAR(40) NOT NULL,
    name               VARCHAR(160) NULL,
    discount_type      ENUM('percent','fixed') NOT NULL DEFAULT 'percent',
    discount_value     INT NOT NULL,             -- percent: 1..100 | fixed: MINOR units
    min_subtotal_minor INT UNSIGNED NULL,       -- NULL = no minimum
    max_uses           INT UNSIGNED NULL,       -- NULL = unlimited
    used_count         INT UNSIGNED NOT NULL DEFAULT 0,
    starts_at          DATETIME NULL,
    expires_at         DATETIME NULL,
    is_active          TINYINT(1) NOT NULL DEFAULT 1,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_promos_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE orders (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_ref        VARCHAR(32) NOT NULL,           -- MK-2026-XXXXXX
    idempotency_key  VARCHAR(80) NULL,              -- client-supplied, UNIQUE
    customer_name    VARCHAR(160) NOT NULL,
    customer_email   VARCHAR(190) NOT NULL,
    customer_phone   VARCHAR(40) NOT NULL DEFAULT '',
    address_line1    VARCHAR(200) NOT NULL,
    address_line2    VARCHAR(200) NOT NULL DEFAULT '',
    city             VARCHAR(120) NOT NULL,
    postal_code      VARCHAR(20) NOT NULL DEFAULT '',
    country          VARCHAR(120) NOT NULL,
    country_code     CHAR(2) NOT NULL DEFAULT '',
    subtotal         DECIMAL(12,2) NOT NULL,        -- MAIN units
    discount         DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    shipping         DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total            DECIMAL(12,2) NOT NULL,
    currency         CHAR(3) NOT NULL DEFAULT 'MKD',
    promo_code       VARCHAR(40) NULL,
    payment_method   ENUM('cod','sandbox') NOT NULL DEFAULT 'cod',
    payment_status   ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
    order_status     ENUM('new','processing','shipped','delivered','cancelled','refunded','payment_failed') NOT NULL DEFAULT 'new',
    tracking_number  VARCHAR(80) NULL,
    notes            TEXT NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_orders_ref (order_ref),
    UNIQUE KEY uq_orders_idempotency (idempotency_key),
    KEY idx_orders_email (customer_email),
    KEY idx_orders_status (order_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE order_items (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id     INT UNSIGNED NOT NULL,
    variant_id   INT UNSIGNED NULL,                -- kept for history; variant may be deleted later
    product_name VARCHAR(200) NOT NULL,           -- snapshot at purchase time
    variant_name VARCHAR(160) NOT NULL DEFAULT '',
    sku          VARCHAR(64) NOT NULL DEFAULT '',
    unit_price   DECIMAL(12,2) NOT NULL,          -- MAIN units, snapshot
    qty          INT NOT NULL,
    line_total   DECIMAL(12,2) NOT NULL,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_items_order (order_id),
    KEY idx_items_variant (variant_id),
    CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE shipping_zones (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name         VARCHAR(120) NOT NULL,
    countries    TEXT NOT NULL,                    -- comma list of ISO codes, or '*' for everywhere
    price        DECIMAL(12,2) NOT NULL DEFAULT 0.00,  -- MAIN units
    free_over    DECIMAL(12,2) NULL,              -- NULL = never free
    is_active    TINYINT(1) NOT NULL DEFAULT 1,
    sort_order   INT NOT NULL DEFAULT 0,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
CREATE TABLE site_settings (
    skey         VARCHAR(100) NOT NULL,
    svalue       TEXT NULL,
    setting_group VARCHAR(60) NOT NULL DEFAULT 'general',
    value_type   ENUM('string','int','bool','json') NOT NULL DEFAULT 'string',
    is_public    TINYINT(1) NOT NULL DEFAULT 0,
    updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (skey)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Webhook event log: guarantees idempotent webhook processing (replays no-op).
CREATE TABLE webhook_events (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id    VARCHAR(80) NOT NULL,             -- provider-supplied event id
    driver      VARCHAR(40) NOT NULL,
    type        VARCHAR(60) NOT NULL,
    payload     MEDIUMTEXT NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_webhook_event (event_id),
    KEY idx_webhook_driver (driver)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- brands: storefront lookbook-style brand pages (admin-editable).
-- Migration note: schema.sql is the source of truth for fresh installs.
-- To apply to an EXISTING dev DB without dropping anything, use:
--   api/database/migrations/2024_12_24_brands.sql
CREATE TABLE brands (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name        VARCHAR(140) NOT NULL,
    slug        VARCHAR(160) NOT NULL,
    logo_path   VARCHAR(500) NULL,
    image_path  VARCHAR(500) NULL,
    description TEXT NULL,
    is_active   TINYINT(1) NOT NULL DEFAULT 1,
    sort_order  INT NOT NULL DEFAULT 0,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_brands_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;