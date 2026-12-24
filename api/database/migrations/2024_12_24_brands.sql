-- ----------------------------------------------------------------------------
-- Migration: brands (brands table — storefront lookbook-style brand pages)
--
-- NOTE: api/database/schema.sql is the source of truth for fresh installs.
-- This file exists only to apply the same table to an EXISTING dev DB
-- (no PHP migration runner in this repo). Idempotent — safe to re-run.
-- Apply with:
--   mysql -u csstore -p concept_store < 2024_12_24_brands.sql
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS brands (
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