-- Forward migration for DEV only. Source line refers to indexed text, not page.
ALTER TABLE catalog_foods ADD COLUMN micro_source_line INTEGER;
