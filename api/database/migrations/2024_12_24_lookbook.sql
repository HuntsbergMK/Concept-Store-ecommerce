-- ----------------------------------------------------------------------------
-- Migration: lookbook (looks table + look_products many-to-many links)
--
-- NOTE: api/database/schema.sql is the source of truth for fresh installs.
-- This file exists only to apply the same tables to an EXISTING dev DB
-- (no PHP migration runner in this repo). Idempotent — safe to re-run.
-- Apply with:
--   mysql -u csstore -p concept_store < 2024_12_24_lookbook.sql
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS looks (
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

CREATE TABLE IF NOT EXISTS look_products (
    product_id  INT UNSIGNED NOT NULL,
    look_id     INT UNSIGNED NOT NULL,
    PRIMARY KEY (product_id, look_id),
    KEY idx_lp_product (product_id),
    CONSTRAINT fk_lp_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_lp_look FOREIGN KEY (look_id) REFERENCES looks (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Seed: the 4 looks previously hardcoded in LookbookPage.tsx.
-- Captions are the English text; image_path stays NULL (frontend renders a
-- neutral placeholder when NULL). Idempotent via INSERT IGNORE on slug.
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO looks (name, slug, caption, image_path, is_active, sort_order) VALUES
    ('Quiet Morning',  'quiet-morning',  'Stoneware cups, linen throw, morning light — the kitchen as a sanctuary.', NULL, 1, 1),
    ('Warm Corner',    'warm-corner',    'A reading chair, a sculptural lamp, and nothing else that competes for attention.', NULL, 1, 2),
    ('Craft Table',    'craft-table',    'Handmade plates and bowls set for a long dinner with close friends.', NULL, 1, 3),
    ('Everyday Shelf', 'everyday-shelf', 'Objects earned, not accumulated — a shelf that tells a story over years.', NULL, 1, 4);