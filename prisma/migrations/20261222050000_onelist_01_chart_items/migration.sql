-- ONELIST-01 (Alex, 2026-12-22) — A TABLE: THE CHART'S ITEMS.
--
-- The chart has four levels: the book (the ENTITY), its account (the CATEGORY), the account's sub-account (the SUBCATEGORY,
-- chart_of_sub_accounts) and — new here — under a subcategory its ITEM / SERVICE. A code of the shape L-AAAA-SS-II reads entity,
-- category, subcategory, item (src/lib/accountString.ts deriveAccountString renders the fourth segment from objectCode).
--
--   chart_of_items — NEW. A two-digit code and a name under ONE row of chart_of_sub_accounts. The code is two digits (a CHECK)
--     and stands once under its subcategory, as its name does (the two unique indexes); the name is never blank (a CHECK). The
--     code is never typed: it is the next by the one code rule (src/lib/coa/subAccounts.ts nextSubCode — the next ten, then the
--     lowest free code from 01 to 99). None is deleted: is_archived retires one, and a retired one keeps its code and its name;
--     the subcategory it sits under cannot be deleted from under it (ON DELETE RESTRICT); a deleted user's go with the user (ON
--     DELETE CASCADE). The rule is src/lib/coa/chartItems.ts. WRITTEN by /api/chart-of-accounts/items
--     (src/app/api/chart-of-accounts/items/route.ts) — the table's one writer.
--
-- NO BACKFILL. The table is created empty. No existing row of any table is read, updated or deleted. No column is added to
-- any other table; no trigger and no enum value is added.
--
-- AUTHORED, NOT APPLIED to any database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after Alex
-- merges, through the build's own gate (scripts/migrate-gate.ts; PREVIEW-DB-01: a preview never migrates). A database it has not
-- reached holds no such table, and the generated client names it: there a read or a write of an item is refused by the database,
-- and the route answers its fixed fault line. Nothing is saved, nothing guessed.

CREATE TABLE "chart_of_items" ("id" UUID NOT NULL DEFAULT gen_random_uuid(), "userId" TEXT NOT NULL, "sub_account_id" UUID NOT NULL, "code" VARCHAR(2) NOT NULL, "name" VARCHAR(100) NOT NULL, "is_archived" BOOLEAN NOT NULL DEFAULT false, "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMPTZ(6) NOT NULL, "created_by" TEXT, CONSTRAINT "chart_of_items_pkey" PRIMARY KEY ("id"), CONSTRAINT "chart_of_items_code_two_digits" CHECK ("code" ~ '^[0-9]{2}$'), CONSTRAINT "chart_of_items_name_not_blank" CHECK (length(btrim("name")) > 0));
CREATE UNIQUE INDEX "chart_of_items_sub_account_id_code_key" ON "chart_of_items"("sub_account_id", "code");
CREATE UNIQUE INDEX "chart_of_items_sub_account_id_name_key" ON "chart_of_items"("sub_account_id", "name");
CREATE INDEX "chart_of_items_userId_idx" ON "chart_of_items"("userId");
ALTER TABLE "chart_of_items" ADD CONSTRAINT "chart_of_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "chart_of_items" ADD CONSTRAINT "chart_of_items_sub_account_id_fkey" FOREIGN KEY ("sub_account_id") REFERENCES "chart_of_sub_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
