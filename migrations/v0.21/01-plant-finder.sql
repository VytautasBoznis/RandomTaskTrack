-- ─────────────────────────────────────────────────────────────────────────────
-- The plant finder: "low light, safe for cats, trailing", and what came of it.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.plant_searches
(
    id         uuid        NOT NULL PRIMARY KEY,

    -- As it was typed.
    query      text        NOT NULL,

    -- NULL until the AI has answered.
    asked_at   timestamptz NULL,
    model      text        NULL,

    created_at timestamptz NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────────────────────
--   kind  1 = a plant you have, 2 = a seed packet you have not sown yet,
--         3 = a plant you want, 4 = a plant the finder came up with
--
-- A kind once more, so that wanting it is one UPDATE and what was looked up and
-- paid for stays. Everything that lists plants leaves kind 4 out.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE tracker.plant_plants
    DROP CONSTRAINT IF EXISTS ck_plant_plants_kind;

ALTER TABLE tracker.plant_plants
    ADD CONSTRAINT ck_plant_plants_kind CHECK (kind IN (1, 2, 3, 4));

-- Stays once it is wanted, so the search can still show what became of it.
-- Deleting a search deletes its kind 4 plants by hand and lets go of the others.
ALTER TABLE tracker.plant_plants
    ADD COLUMN IF NOT EXISTS search_id uuid NULL REFERENCES tracker.plant_searches (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ix_plant_plants_search
    ON tracker.plant_plants (search_id)
    WHERE search_id IS NOT NULL;

-- Why it was suggested, and what the plant databases say. Its shape is
-- PlantSuggestion. NULL for a plant that did not come from the finder.
ALTER TABLE tracker.plant_plants
    ADD COLUMN IF NOT EXISTS suggestion jsonb NULL;

-- Where plants are bought: how hard one is to get, and which are restricted.
ALTER TABLE tracker.app_settings
    ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'Lithuania';
