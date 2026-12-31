-- SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — WHERE AN ORDER GOES ONCE ITS REQUEST IS IN, AND THE LEDGER OF WHAT WAS ASKED OF STRIPE:
-- service_charges.
--
-- WHAT. The platform owner approves a request, prices it or declines it (POST /api/crm/orders). The spec is design-refs/service-pay-02/.
--
--   service_orders.state — its CHECK gains nine words after today's three, which stay as they are, in their order: charging, refused,
--     linked, paid, hourly, active, ended, closed, declined. The idiom is SERVICE-PAY-01's: drop the CHECK by its production name and
--     re-add it with the new words; never IF EXISTS, so a different name fails loud.
--   service_orders — twelve columns, each empty on a row that is there already, and past_due false. The attempt its last charge or its
--     last pay link was made under; its customer, its monthly plan and its pay link, as Stripe calls them; when it was priced, approved,
--     paid and closed; through when it is paid, and when its plan ends; and whether the bank refused its last month.
--   service_charges — NEW, THE LEDGER. One row for each thing that became of a charge: it was sent, a pay link was made for it, it was
--     paid, it was refused, or it is void. An attempt is one charge, or one link. A row holds what it was for, in cents; for paid, what
--     Stripe collected; for every other, words: what was agreed to, what the link says, why it was refused, or why it is void.
--
-- WHY IT IS WRITTEN DOWN FIRST. A charge is sent once its sent row and the state charging are kept, both in one transaction, and never
-- before; so a charge whose answer is lost is a row that says so, and the order offers nothing but a check until Stripe has been asked.
-- UNIQUE (attempt, event) is what keeps one payment from being told twice, by a press and by Stripe's own news.
--
-- APPEND-ONLY, BY THE DATABASE. The trigger service_charges_no_change refuses every UPDATE and DELETE of a row: whatever happens next to a
-- charge is another row. Which of two is the newer is told by seq and not by created_at: the rows of one transaction carry one instant.
--
-- WHAT THE CHECKS HOLD. A plan has a customer. What is out, a charge or a link, has an attempt. A link is on the order while the order
-- is linked, and at no other time. What was paid has its instant; a plan that runs or ran has its name; an order by the hour has its
-- hourly price and the instant it was approved; and the instant it was closed is there while it is ended, closed or declined.
--
-- WHAT WRITES IT: src/lib/orders/orderFlow.ts, for POST /api/crm/orders (the owner alone) and for POST /api/stripe/webhook (Stripe's
-- signature). No other code writes an order once its request is in. NO BACKFILL: the table is created empty, and no row of any table is
-- read, changed or deleted.
--
-- AUTHORED, NOT APPLIED to any shared database. Claude Code cannot reach Azure Postgres. It applies at the production deploy after
-- Alex merges, through the build's migration gate (PREVIEW-DB-01: a preview never migrates). A database it has not reached has no such
-- columns: every read of an order fails, the Requests block on /crm says that it could not be read, and nothing can be charged.

ALTER TABLE "service_orders" DROP CONSTRAINT "service_orders_state_chk";
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_state_chk"
  CHECK ("state" IN ('open', 'ready', 'replaced', 'charging', 'refused', 'linked', 'paid', 'hourly', 'active', 'ended', 'closed', 'declined'));

ALTER TABLE "service_orders"
  ADD COLUMN "attempt"             UUID,
  ADD COLUMN "stripe_customer"     VARCHAR(255),
  ADD COLUMN "stripe_subscription" VARCHAR(255),
  ADD COLUMN "link_id"             VARCHAR(255),
  ADD COLUMN "link_url"            TEXT,
  ADD COLUMN "priced_at"           TIMESTAMPTZ(6),
  ADD COLUMN "approved_at"         TIMESTAMPTZ(6),
  ADD COLUMN "paid_at"             TIMESTAMPTZ(6),
  ADD COLUMN "paid_through"        TIMESTAMPTZ(6),
  ADD COLUMN "ends_at"             TIMESTAMPTZ(6),
  ADD COLUMN "closed_at"           TIMESTAMPTZ(6),
  ADD COLUMN "past_due"            BOOLEAN NOT NULL DEFAULT false,
  ADD CONSTRAINT "service_orders_stripe_subscription_key" UNIQUE ("stripe_subscription"),
  ADD CONSTRAINT "service_orders_customer_chk" CHECK ("stripe_subscription" IS NULL OR "stripe_customer" IS NOT NULL),
  ADD CONSTRAINT "service_orders_attempt_chk" CHECK ("state" NOT IN ('charging', 'linked') OR "attempt" IS NOT NULL),
  ADD CONSTRAINT "service_orders_link_chk" CHECK (num_nonnulls("link_id", "link_url") = CASE WHEN "state" = 'linked' THEN 2 ELSE 0 END),
  ADD CONSTRAINT "service_orders_paid_chk" CHECK ("state" NOT IN ('paid', 'active', 'ended') OR "paid_at" IS NOT NULL),
  ADD CONSTRAINT "service_orders_plan_chk" CHECK ("state" NOT IN ('active', 'ended') OR "stripe_subscription" IS NOT NULL),
  ADD CONSTRAINT "service_orders_hourly_chk" CHECK ("state" <> 'hourly' OR ("hour_cents" IS NOT NULL AND "approved_at" IS NOT NULL)),
  ADD CONSTRAINT "service_orders_closed_chk" CHECK (("closed_at" IS NOT NULL) = ("state" IN ('ended', 'closed', 'declined')));

CREATE TABLE "service_charges" (
  "id"              UUID NOT NULL DEFAULT gen_random_uuid(),
  "seq"             SERIAL NOT NULL,
  "order_id"        UUID NOT NULL,
  "attempt"         UUID NOT NULL,
  "event"           VARCHAR(10) NOT NULL,
  "kind"            VARCHAR(10) NOT NULL,
  "once_cents"      INTEGER,
  "month_cents"     INTEGER,
  "hours"           NUMERIC(5,2),
  "collected_cents" INTEGER,
  "stripe_id"       VARCHAR(255),
  "words"           TEXT,
  "by_user"         VARCHAR(255) NOT NULL,
  "created_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT "service_charges_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "service_charges_seq_key" UNIQUE ("seq"),
  CONSTRAINT "service_charges_attempt_event_key" UNIQUE ("attempt", "event"),
  CONSTRAINT "service_charges_event_chk" CHECK ("event" IN ('sent', 'linked', 'paid', 'refused', 'void')),
  CONSTRAINT "service_charges_kind_chk" CHECK ("kind" IN ('first', 'plan', 'hours')),
  CONSTRAINT "service_charges_sums_chk" CHECK (num_nonnulls("once_cents", "month_cents") > 0 AND ("once_cents" IS NULL OR "once_cents" > 0) AND ("month_cents" IS NULL OR "month_cents" > 0)),
  CONSTRAINT "service_charges_hours_chk" CHECK (("hours" IS NOT NULL) = ("kind" = 'hours')),
  CONSTRAINT "service_charges_collected_chk" CHECK (("collected_cents" IS NOT NULL) = ("event" = 'paid')),
  CONSTRAINT "service_charges_stripe_chk" CHECK ("event" NOT IN ('paid', 'linked') OR "stripe_id" IS NOT NULL),
  CONSTRAINT "service_charges_words_chk" CHECK ("event" = 'paid' OR "words" IS NOT NULL)
);
CREATE INDEX "service_charges_order_id_idx" ON "service_charges"("order_id");
ALTER TABLE "service_charges" ADD CONSTRAINT "service_charges_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "service_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- What was written down stays as it was written. The error names the table, what was tried, and the row.
CREATE FUNCTION "service_charges_no_change"() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'service_charges is append-only. % not permitted on row %: whatever happens next to a charge is another row', TG_OP, OLD.id
    USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "service_charges_no_change" BEFORE UPDATE OR DELETE ON "service_charges" FOR EACH ROW EXECUTE FUNCTION "service_charges_no_change"();
