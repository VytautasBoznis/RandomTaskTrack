-- ─────────────────────────────────────────────────────────────────────────────
-- AI jobs — every call to the model that can outlast an HTTP request.
--
-- An answer takes minutes. A proxy, a browser or a sleeping tablet gives up long
-- before that, and the answer that arrives afterwards has been paid for and has
-- nobody to go to. So the request starts a job and returns; the page asks after
-- it with short requests, from this table.
--
--   status  1 = running, 2 = done, 3 = failed
--
-- `result` is the response the operation would have returned over HTTP, so a
-- page that comes back late still gets its answer. What the job was *for* (the
-- plant's profile, the plan, the diagnosis) is saved in its own table by the
-- operation itself; rows here are disposable and are swept after a week.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracker.ai_jobs
(
    id           uuid        NOT NULL PRIMARY KEY,
    kind         text        NOT NULL,

    -- What it is about: a plant, a health check, a goal. Not a foreign key,
    -- since which table it points into depends on the kind.
    target_id    uuid        NOT NULL,

    status       int         NOT NULL DEFAULT 1,
    result       jsonb       NULL,
    error        text        NULL,
    error_code   text        NULL,

    -- Touched while the job is alive. A running job that stops touching it was
    -- on a server that is gone. Going by this rather than failing everything at
    -- startup is what lets an old pod finish its jobs beside a new one.
    heartbeat_at timestamptz NOT NULL DEFAULT now(),

    created_at   timestamptz NOT NULL DEFAULT now(),
    finished_at  timestamptz NULL,

    CONSTRAINT ck_ai_jobs_status CHECK (status IN (1, 2, 3))
);

-- One running job per thing. This is the guard against paying twice: a second
-- press finds the first one's job and waits for that instead.
CREATE UNIQUE INDEX IF NOT EXISTS ux_ai_jobs_running
    ON tracker.ai_jobs (kind, target_id)
    WHERE status = 1;
