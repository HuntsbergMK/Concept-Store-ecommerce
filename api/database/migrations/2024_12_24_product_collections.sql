-- ----------------------------------------------------------------------------
-- Migration: product_collections (many-to-many product <-> collection links)
--
-- NOTE: api/database/schema.sql is the source of truth for fresh installs.
-- This file exists only to apply the same table to an EXISTING dev DB
-- (no PHP migration runner in this repo). Idempotent — safe to re-run.
-- Apply with:
--   mysql -u mkstore -p mkhost_ecommerce < 2024_12_24_product_collections.sql
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_collections (
    product_id    INT UNSIGNED NOT NULL,
    collection_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (product_id, collection_id),
    KEY idx_pc_collection (collection_id),
    CONSTRAINT fk_pc_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_pc_collection FOREIGN KEY (collection_id) REFERENCES collections (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;