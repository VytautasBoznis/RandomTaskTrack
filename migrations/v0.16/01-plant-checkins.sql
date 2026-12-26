-- ─────────────────────────────────────────────────────────────────────────────
-- Daily check-ins — "I stood in front of this plant today".
--
-- One row per plant per day it was confirmed. A day without a row was missed,
-- so nothing is written for one, nothing goes overdue, and there is nothing to
-- catch up on.
--
-- Not a daily recurrence, which is the obvious alternative: that is one more
-- row on the board per plant per day, and a missed one would sit there late.
-- The care tasks due that day stay ordinary tasks. A check-in only says that
-- somebody looked, including on the days when there was nothing to do.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.plant_checkins
(
    id         uuid        NOT NULL PRIMARY KEY,
    plant_id   uuid        NOT NULL REFERENCES tracker.plant_plants (id) ON DELETE CASCADE,

    -- A calendar date in the user's timezone, which created_at is not.
    checked_on date        NOT NULL,
    note       text        NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Once a day. Also what makes a double press harmless (ON CONFLICT DO NOTHING).
CREATE UNIQUE INDEX IF NOT EXISTS ux_plant_checkins_plant_day
    ON tracker.plant_checkins (plant_id, checked_on);

-- The day daily check-ins were switched on, or NULL while they are off. A date
-- rather than a flag, because it is also where missed days start counting: a
-- plant added on Friday did not miss Thursday.
ALTER TABLE tracker.plant_plants
    ADD COLUMN IF NOT EXISTS checkins_from date NULL;

-- On for every plant already here. Seed packets have nothing to look at yet.
UPDATE tracker.plant_plants
SET checkins_from = current_date
WHERE kind = 1;
