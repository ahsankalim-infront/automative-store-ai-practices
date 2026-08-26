-- Store color theme preset (Admin → Settings → Theme)
-- Run once on production MySQL after deploying theme feature.

USE autozone_store;

ALTER TABLE store_settings
  ADD COLUMN theme_id VARCHAR(32) NOT NULL DEFAULT 'sph-red'
  COMMENT 'Color theme preset id (see STORE_THEME_PRESETS in app code)'
  AFTER currency;

-- Default theme for all existing rows
UPDATE store_settings
SET theme_id = 'sph-red'
WHERE theme_id IS NULL OR theme_id = '';

-- Keep JSON `data` blob in sync for apps that read full document from data column
UPDATE store_settings
SET data = JSON_SET(
  COALESCE(data, JSON_OBJECT()),
  '$.themeId',
  theme_id
)
WHERE JSON_UNQUOTE(JSON_EXTRACT(COALESCE(data, '{}'), '$.themeId')) IS NULL
   OR JSON_UNQUOTE(JSON_EXTRACT(COALESCE(data, '{}'), '$.themeId')) = '';
