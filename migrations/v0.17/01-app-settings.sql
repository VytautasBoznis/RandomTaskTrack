-- ─────────────────────────────────────────────────────────────────────────────
-- Settings — the first the app stores rather than reads from its environment.
--
-- One row for the household, and a column per setting rather than key/value
-- pairs: there will be a handful of them, each with its own type, and the next
-- one is an ALTER TABLE.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.app_settings
(
    id            int         NOT NULL PRIMARY KEY DEFAULT 1,

    -- What goes in front of /plant/... in the codes on the pots, as in
    -- "http://tasks.lan". NULL means whatever address the browser is using.
    label_address text        NULL,

    updated_at    timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT ck_app_settings_one_row CHECK (id = 1)
);

INSERT INTO tracker.app_settings (id)
VALUES (1)
ON CONFLICT DO NOTHING;
