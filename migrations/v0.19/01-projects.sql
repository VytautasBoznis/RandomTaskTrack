-- ─────────────────────────────────────────────────────────────────────────────
-- Projects — something to build, what it takes, and which of that is in the
-- gear already.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.gear_projects
(
    id         uuid        NOT NULL PRIMARY KEY,

    -- "Automatic watering for the balcony".
    title      text        NOT NULL,

    -- Size, budget, what is decided already. Goes to the AI with the title.
    details    text        NOT NULL DEFAULT '',

    -- How the AI would build it. The needs below are for that way of doing it.
    summary    text        NOT NULL DEFAULT '',
    asked_at   timestamptz NULL,
    ask_model  text        NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- One thing that is needed, for a project or for keeping a plant. It is there
-- when `gear_id` is set, and still to get when it is not.
--
-- `picked`, `rejected_ids` and `not_needed` are what the owner said, and asking
-- the AI again leaves them alone. The rest is the AI's to rewrite.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.gear_needs
(
    id           uuid          NOT NULL PRIMARY KEY,

    project_id   uuid          NULL REFERENCES tracker.gear_projects (id) ON DELETE CASCADE,
    plant_id     uuid          NULL REFERENCES tracker.plant_plants (id) ON DELETE CASCADE,

    -- The order the AI listed them in.
    position     int           NOT NULL,

    -- As in gear_items: what it becomes once somebody has it.
    kind         int           NOT NULL,
    name         text          NOT NULL,
    quantity     text          NOT NULL DEFAULT '',
    specs        text          NOT NULL DEFAULT '',
    why          text          NOT NULL DEFAULT '',
    optional     boolean       NOT NULL DEFAULT false,

    -- Roughly, in euros, for all of it.
    price        numeric(12, 2) NULL,

    -- About the match: "there is 1 m, this takes 5".
    note         text          NOT NULL DEFAULT '',

    gear_id      uuid          NULL REFERENCES tracker.gear_items (id) ON DELETE SET NULL,

    -- The owner chose gear_id. Means nothing once that item is deleted, and then
    -- the AI may match it again.
    picked       boolean       NOT NULL DEFAULT false,

    -- Gear the owner said is not this. Only those: something bought later can
    -- still match.
    rejected_ids uuid[]        NOT NULL DEFAULT '{}',

    not_needed   boolean       NOT NULL DEFAULT false,

    CONSTRAINT ck_gear_needs_kind CHECK (kind BETWEEN 1 AND 4),
    CONSTRAINT ck_gear_needs_owner CHECK (num_nonnulls(project_id, plant_id) = 1)
);

CREATE INDEX IF NOT EXISTS ix_gear_needs_project
    ON tracker.gear_needs (project_id, position);

CREATE INDEX IF NOT EXISTS ix_gear_needs_plant
    ON tracker.gear_needs (plant_id, position);
