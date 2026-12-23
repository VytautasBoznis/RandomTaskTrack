-- ─────────────────────────────────────────────────────────────────────────────
-- Plant health — "something is wrong with it and I do not know what".
--
-- One row per entry in a plant's health log: a comment, some photos, or both,
-- and what the AI made of them if it was asked. There is no separate "problem"
-- that gets opened and closed. How the plant is doing is the verdict on its
-- newest entry that has one, so a log that ends in "healthy" is a closed case.
--
--   status  1 = healthy, 2 = watch, 3 = sick
--
-- NULL is a real value here, not a missing one: "repotted it, roots were brown"
-- is worth writing down without passing a verdict. The CHECK lets it through on
-- purpose.
--
-- `analysis` is a blob for the reason plant_plants.profile is: the UI renders
-- it and nothing queries it. Its shape is PlantHealthAnalysis. `status` is
-- lifted out because an entry can carry one the AI never saw.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.plant_health_checks
(
    id             uuid        NOT NULL PRIMARY KEY,
    plant_id       uuid        NOT NULL REFERENCES tracker.plant_plants (id) ON DELETE CASCADE,

    status         int         NULL,
    comment        text        NOT NULL DEFAULT '',

    -- NULL until a diagnosis has been asked for and has come back.
    analysis       jsonb       NULL,
    analyzed_at    timestamptz NULL,
    analysis_model text        NULL,

    -- Set once its treatment steps are on the board. The steps are dated tasks
    -- that get ticked off and leave the pending list, so without this a finished
    -- treatment would be offered again.
    planned_at     timestamptz NULL,

    -- A calendar date in the user's timezone, which created_at is not.
    checked_on     date        NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT ck_plant_health_checks_status CHECK (status IS NULL OR status IN (1, 2, 3))
);

CREATE INDEX IF NOT EXISTS ix_plant_health_checks_plant
    ON tracker.plant_health_checks (plant_id, created_at DESC);

-- A health photo is a plant photo with an entry it belongs to: same bytes, same
-- endpoint to serve them. What it is not is a stage. A close-up of one spotted
-- leaf is neither what the plant looks like now nor a step in how it grew, so
-- everything reading stages filters on this being NULL.
ALTER TABLE tracker.plant_photos
    ADD COLUMN IF NOT EXISTS health_check_id uuid NULL
        REFERENCES tracker.plant_health_checks (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS ix_plant_photos_health_check
    ON tracker.plant_photos (health_check_id)
    WHERE health_check_id IS NOT NULL;
