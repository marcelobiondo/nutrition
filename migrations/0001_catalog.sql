-- Local catalog only. No users, health profiles, production deployment or access policy.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS catalog_sources (
 id TEXT PRIMARY KEY, institution TEXT NOT NULL, citation TEXT NOT NULL,
 source_url TEXT NOT NULL, terms_url TEXT NOT NULL, accessed_on TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS catalog_foods (
 id TEXT NOT NULL, catalog_version TEXT NOT NULL, source_id TEXT NOT NULL REFERENCES catalog_sources(id),
 source_record INTEGER NOT NULL, source_line INTEGER NOT NULL, name TEXT NOT NULL,
 food_state TEXT NOT NULL CHECK(food_state IN ('raw','prepared','preserved','other')),
 food_group TEXT NOT NULL, basis TEXT NOT NULL CHECK(basis='per_100g_edible'),
 allergen_review TEXT NOT NULL CHECK(allergen_review='unverified'),
 PRIMARY KEY(id,catalog_version), UNIQUE(source_id,source_record,catalog_version)
);
CREATE TABLE IF NOT EXISTS catalog_nutrients (
 id TEXT NOT NULL, catalog_version TEXT NOT NULL, nutrient_key TEXT NOT NULL,
 value REAL, status TEXT NOT NULL CHECK(status IN ('reported','missing','trace','not_applicable')),
 original_value TEXT NOT NULL,
 CHECK((status='reported' AND value IS NOT NULL AND value>=0) OR (status<>'reported' AND value IS NULL)),
 PRIMARY KEY(id,catalog_version,nutrient_key),
 FOREIGN KEY(id,catalog_version) REFERENCES catalog_foods(id,catalog_version)
);
CREATE INDEX IF NOT EXISTS catalog_foods_name ON catalog_foods(name COLLATE NOCASE);
