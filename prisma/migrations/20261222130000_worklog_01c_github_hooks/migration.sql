-- WORKLOG-01c (Alex, 2026-12-22) — A TABLE: EACH ACCOUNT'S GITHUB HOOKUP.
--
-- Connect GitHub: each account gets its own address and its own secret, and its repository's pull requests, commits and
-- deploys fill its work log by themselves (work_log_tasks and work_log_events, WORKLOG-01a's tables).
--   work_log_github_hooks — NEW. One row per account (the unique index work_log_github_hooks_user_id_key):
--     hook_key          the address's own part, /api/webhooks/github/<hook_key> — sixteen lowercase hex, one per row (the
--                       unique index work_log_github_hooks_hook_key_key).
--     secret_cipher     the secret GitHub signs each delivery with, kept ONLY as src/lib/secrets/tokenCipher.ts's
--                       ciphertext (encryptToken; AES-256-GCM, its key from the environment) — never the secret itself.
--     repo_id,          the repository the address is bound to: GitHub's id for it and its owner/name, both set by the
--     repo_name         first signed delivery, or neither. The id binds; the name follows a rename.
--     last_delivery_at  the arrival of the last signed delivery — set only once a repository is bound.
-- WRITTEN by src/app/api/worklog/github/route.ts (the account makes its hookup), src/app/api/worklog/github/secret/route.ts
-- (a new secret) and src/app/api/webhooks/github/[hook]/route.ts (GitHub's signed deliveries: the bind and the last delivery).
--
-- HELD HERE, NOT BY CONVENTION — the CHECKs, by name:
--   work_log_github_hooks_key_shape             hook_key is sixteen lowercase hex.
--   work_log_github_hooks_secret_is_cipher      secret_cipher is tokenCipher's stored form, enc:v1:<keyId>:<iv>:<tag>:<ct>
--                                               — a plain secret is refused by the database.
--   work_log_github_hooks_repo_both_or_neither  repo_id and repo_name are both set or both empty.
--   work_log_github_hooks_repo_id_positive      repo_id, when set, is above zero.
--   work_log_github_hooks_repo_name_shape       repo_name, when set, is owner/name as GitHub spells it.
--   work_log_github_hooks_delivery_needs_repo   a last delivery is kept only once a repository is bound.
--
-- THE FOREIGN KEY is held here: schema.prisma declares NO relation to users — it would add a line to that model's block,
-- and the schema's lines are cited — so user_id is a scalar there, as on the work log's two tables. onDelete: CASCADE —
-- a deleted account takes its hookup with it.
--
-- NO BACKFILL. The table is created empty. No existing table, column, row, type, index or constraint is read or changed.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after
-- Alex merges, through the build's own gate (scripts/migrate-gate.ts; PREVIEW-DB-01: a preview never migrates). Once applied
-- it is never edited or renamed.

CREATE TABLE "work_log_github_hooks" (
  "id"               UUID           NOT NULL DEFAULT gen_random_uuid(),
  "user_id"          TEXT           NOT NULL,
  "hook_key"         VARCHAR(16)    NOT NULL,
  "secret_cipher"    TEXT           NOT NULL,
  "repo_id"          BIGINT,
  "repo_name"        VARCHAR(140),
  "last_delivery_at" TIMESTAMPTZ(6),
  "created_at"       TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"       TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "work_log_github_hooks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "work_log_github_hooks_key_shape" CHECK ("hook_key" ~ '^[0-9a-f]{16}$'),
  CONSTRAINT "work_log_github_hooks_secret_is_cipher" CHECK ("secret_cipher" ~ '^enc:v1:[A-Za-z0-9_-]+:[A-Za-z0-9+/]+={0,2}:[A-Za-z0-9+/]+={0,2}:[A-Za-z0-9+/]+={0,2}$'),
  CONSTRAINT "work_log_github_hooks_repo_both_or_neither" CHECK (("repo_id" IS NULL) = ("repo_name" IS NULL)),
  CONSTRAINT "work_log_github_hooks_repo_id_positive" CHECK ("repo_id" IS NULL OR "repo_id" > 0),
  CONSTRAINT "work_log_github_hooks_repo_name_shape" CHECK ("repo_name" IS NULL OR "repo_name" ~ '^[A-Za-z0-9_.-]{1,39}/[A-Za-z0-9_.-]{1,100}$'),
  CONSTRAINT "work_log_github_hooks_delivery_needs_repo" CHECK ("last_delivery_at" IS NULL OR "repo_id" IS NOT NULL)
);

ALTER TABLE "work_log_github_hooks"
  ADD CONSTRAINT "work_log_github_hooks_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "work_log_github_hooks_user_id_key" ON "work_log_github_hooks"("user_id");
CREATE UNIQUE INDEX "work_log_github_hooks_hook_key_key" ON "work_log_github_hooks"("hook_key");
