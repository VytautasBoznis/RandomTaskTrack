-- ─────────────────────────────────────────────────────────────────────────────
-- Which catalog feeds have been read all the way to the end.
--
-- The importer used to treat "has rows" as "is loaded". It commits in batches of
-- 50,000, so a run that died partway left rows behind, and every later run then
-- skipped the feed: a catalog stuck at 200,000 of two million, reporting
-- "nothing new".
--
-- Deliberately not backfilled: from here a partial feed and a whole one look the
-- same. The next "check for new" re-reads each feed once and records it.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.recipe_catalog_feeds
(
    feed         text        NOT NULL PRIMARY KEY,
    completed_at timestamptz NOT NULL DEFAULT now()
);
