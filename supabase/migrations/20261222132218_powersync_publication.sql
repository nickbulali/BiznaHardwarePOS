-- PowerSync replicates Supabase Postgres through logical replication on this publication.
-- It starts empty: every migration that creates a synced table also adds it here
-- (`alter publication powersync add table public.<table>;`), per AGENTS.md section 9 step 4.
--
-- The dedicated replication role (`powersync_role`) is created per hosted environment
-- with a generated password, never in a migration: see docs/adr/0001-supabase-powersync.md.
-- Local development connects as the local `postgres` user.

create publication powersync;
