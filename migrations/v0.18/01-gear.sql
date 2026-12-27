-- ─────────────────────────────────────────────────────────────────────────────
-- Gear — what there is in the house to build and keep things with.
--
--   kind  1 = tool, 2 = equipment, 3 = part, 4 = consumable
--
-- How much there is comes in two shapes. For most things it is `quantity`, text
-- as the owner typed it. A consumable has a number and a unit instead, because
-- the question about soil or plant food is whether it is running out.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.gear_items
(
    id            uuid          NOT NULL PRIMARY KEY,
    kind          int           NOT NULL,

    -- Empty for one added from a photo that has not been read yet.
    name          text          NOT NULL,

    quantity      text          NOT NULL DEFAULT '',

    -- What is left, by hand: nothing here takes any off. At `low_at` or under,
    -- in the same unit, it is running low.
    amount        numeric(12, 3) NULL,
    unit          text          NULL,
    low_at        numeric(12, 3) NULL,

    location      text          NOT NULL DEFAULT '',

    -- "4 L, up to 70%".
    specs         text          NOT NULL DEFAULT '',

    -- What it is already in use for. A warning, not a reservation: it still
    -- counts as something there is.
    used_for      text          NOT NULL DEFAULT '',

    -- What the AI made of the photos, whole. Its shape is GearReading.
    reading       jsonb         NULL,
    read_at       timestamptz   NULL,
    reading_model text          NULL,

    created_at    timestamptz   NOT NULL DEFAULT now(),
    updated_at    timestamptz   NOT NULL DEFAULT now(),

    CONSTRAINT ck_gear_items_kind CHECK (kind BETWEEN 1 AND 4),
    CONSTRAINT ck_gear_items_unit CHECK (unit IN ('ml', 'l', 'g', 'kg', 'm', 'pcs')),
    CONSTRAINT ck_gear_items_amount CHECK (
        (amount IS NULL AND unit IS NULL AND low_at IS NULL)
            OR (kind = 4 AND amount >= 0 AND low_at >= 0 AND unit IS NOT NULL AND low_at IS NOT NULL))
);

-- The label, the back of the bag, the thing itself. In the database for the
-- same reason plant_photos is.
CREATE TABLE IF NOT EXISTS tracker.gear_photos
(
    id         uuid        NOT NULL PRIMARY KEY,
    item_id    uuid        NOT NULL REFERENCES tracker.gear_items (id) ON DELETE CASCADE,
    image      bytea       NOT NULL,
    media_type text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_gear_photos_item
    ON tracker.gear_photos (item_id, created_at DESC);

-- "19-22 °C, 35% humidity in winter". Prose, because it is read by the AI and by
-- people, and by nothing that computes with it.
ALTER TABLE tracker.app_settings
    ADD COLUMN IF NOT EXISTS home_conditions text NOT NULL DEFAULT '';
