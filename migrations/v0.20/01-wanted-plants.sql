-- ─────────────────────────────────────────────────────────────────────────────
-- Wanted plants, and what it takes to keep a plant.
--
--   kind  1 = a plant you have, 2 = a seed packet you have not sown yet,
--         3 = a plant you want
--
-- A kind for the reason a seed packet is one: getting it is one UPDATE, and the
-- photos, the notes and the needs stay where they are.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE tracker.plant_plants
    DROP CONSTRAINT IF EXISTS ck_plant_plants_kind;

ALTER TABLE tracker.plant_plants
    ADD CONSTRAINT ck_plant_plants_kind CHECK (kind IN (1, 2, 3));

-- The answer to "what am I missing?", for a plant of any kind. The list itself is
-- in gear_needs, by plant_id. The same three gear_projects has.
ALTER TABLE tracker.plant_plants
    ADD COLUMN IF NOT EXISTS needs_summary text NOT NULL DEFAULT '';

ALTER TABLE tracker.plant_plants
    ADD COLUMN IF NOT EXISTS needs_asked_at timestamptz NULL;

ALTER TABLE tracker.plant_plants
    ADD COLUMN IF NOT EXISTS needs_model text NULL;
