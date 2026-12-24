-- LOOKUP-EXACT-01 (Alex, 2026-12-24) — AN ACCOUNT'S EMAIL IS STORED IN ONE FORM: LOWER CASE.
--
-- An account is found by its email by equality alone (where: { email: <the address, lower-cased> }), through the unique
-- index users_email_key. That is true only while every stored address is in the one form every lookup hands in — so the
-- form is held here, in the database.
--
-- HELD HERE, NOT BY CONVENTION — the CHECK, by name:
--   users_email_lower_case   an account's email equals its own lower case. With users_email_key beside it, two accounts
--                            can never differ by capitals alone.
--
-- THE BACKFILL, SAID: STEP 1 rewrites the email of every account whose stored address holds a capital to its lower case —
-- that column of those rows and nothing else. Were two accounts the same but for capitals, STEP 1 would be refused by
-- users_email_key and this migration would not apply: nothing is merged, dropped or guessed here.
--
-- Every writer of users.email already hands a lower-cased address: sign-up (src/lib/auth/registration.ts) and the Google
-- and GitHub sign-in (src/lib/auth/providerEmail.ts). No other table, column, row, type or index is read or changed.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after
-- Alex merges, through the build's own gate (scripts/migrate-gate.ts; PREVIEW-DB-01: a preview never migrates). Once applied
-- it is never edited or renamed.

-- STEP 1 — every stored address in its one form.
UPDATE "users" SET "email" = lower("email") WHERE "email" <> lower("email");

-- STEP 2 — and held there.
ALTER TABLE "users" ADD CONSTRAINT "users_email_lower_case" CHECK ("email" = lower("email"));
