/**
 * /api/operations/ledger — the caller's stop records as a ledger (LEDGER-01, Alex, 2026-10-16).
 *
 * GET ?from=YYYY-MM-DD&to=YYYY-MM-DD → { from, to, as_of, first_record, rows,
 *     said }: every stop record of the caller whose stop falls in [from, to] in
 *     its routine's OWN zone (the stops GET's placing), each as
 *     src/lib/operations/ledger.ts LedgerRow — its day, the covering stay's
 *     city and country, the matched budget line's COA, vendor and cents, the
 *     stop's name, the record's stars, note and actual — and what is said under
 *     the table (said). Both parameters are required real days, in order; a span
 *     past 400 days is refused by name (spanInput — a 400 names the field).
 *     first_record is the caller's earliest record's day, for ALL; null when
 *     nothing was recorded; its reason when its zone cannot be read.
 *
 * THE READS, every one by user_id, every entity of the caller (the COA says
 * which book — the page's entity selector does not filter the ledger):
 *   · the entities → one book each; the chart of those entities, its codes read
 *     by the one reader (reportInputs.ts toReportAccount — an unreadable code is
 *     refused by name, as the report refuses it);
 *   · routines through the ONE loader (loadRoutineBudgetInputs), per entity,
 *     then buildRoutineBudgetLines over the span — the lines as the routines
 *     stand today; their roles, read beside, so an all-day line is not counted
 *     as a stop with no record;
 *   · the plan's vendors: every every-occurrence row and the occurrence rows in
 *     the span's window (planLines.ts decides each line's, by the plan's grain);
 *   · the stays; the records in the any-zone window of the span, with their
 *     routine's words (recordWindow's rule, widened to the span);
 *   · LEDGER-03 (Alex, 2026-10-19): the caller's planned_item_links of kind
 *     routine or routine_line whose target_instant lies in the records' window,
 *     ONE query, each posting's lines for the one amount rule
 *     (src/lib/calendar/postingAmount.ts amountCentsOf — the links route's) — the
 *     rule joins each record to its links by (kind, target_id, occurrence_at).
 *     No per-record query.
 *   · TIME-03 (Alex, 2026-10-26): the line's duration_minutes, read WITH the
 *     record's plan words (RECORD_PLAN's step select — additive, no new query)
 *     — the ledger's PLANNED MIN; the record's own actual_minutes was always in
 *     the row (stopRecordRowOf) — its LOGGED MIN.
 *   · WORK-03b (Alex, 2026-10-26): the routine's start_time and end_time, read
 *     WITH a stepless record's plan words (RECORD_PLAN's routine select —
 *     additive, no new query): a stepless routine with a window is as long as
 *     its window — the one planned-minutes rule (supersession.ts plannedMinutesOf — SUPERSEDE-01a, 2026-11-07;
 *     recordInputOf applies it for both kinds); one without has none.
 * READ ONLY: this route writes nothing, reads no book data, no travel, no paid
 * service. The clock is read HERE, once (as_of); the pure half takes it.
 *
 * FAIL LOUD. A bad parameter → 400 naming it. The day rules refusing a call
 * (BudgetDaysError) or a row that cannot become an input (BudgetInputError) →
 * 500 with its code and message. Anything else → failClosedResponse.
 *
 * The caller's own rows only: the verified cookie, then the user, then every
 * query by user_id (the auth shape of src/app/api/operations/stops/route.ts).
 * Not public.
 *
 * READS-01b (Alex, 2026-11-07, ruling B): the body after the gate and the span — the windows, the reads, the rules and
 * the answer object, with RECORD_PLAN and its helpers — moved VERBATIM to src/lib/operations/ledgerAnswer.ts
 * (taskLedgerAnswerOf(db, userId, span, now)); this route is the gate, the span, one return that reads the clock once
 * and hands it in, and the same catch. /api/home-ledger calls the function directly — no route calls a route.
 *
 * TIMESHEET-01 (Alex, 2026-11-24): the answer carries ONE more list — { from, to, as_of, first_record, rows, sheet,
 * said }. `sheet` is the table's rows: every line of the span that names its account or is all day, planned and
 * recorded (ledger.ts LedgerSheetRow — a recorded expense on its line's row, a line with no record as its plan), by the
 * same rule over the same reads; `rows` is as it was. No query is added and this route's code is unchanged.
 *
 * SHEET-04 (Alex, 2026-11-30): GET ?all=1&today=YYYY-MM-DD (and nothing else) → the same answer over ALL's span, worked out
 * from the caller's own rows: the earliest start day of their active routines, to the latest of today, every one-off's, booking's and ending plan's last
 * day, and (SHEET-04b, Alex's yes, 2026-12-02) the first day of every open-ended plan that starts after those (ledger.ts allSpanOf, over ONE user-scoped
 * aggregate and one user-scoped read — ledgerAnswer.ts allSpanAsked); the answer's from and to are that span. today must be a real day; all anything but 1,
 * today alone, or either beside from or to is a 400 naming the field (allAskInput); ALL starting after its last day is a 400 naming `all`, never turned round.
 * ALL has no day limit (SHEET-04b — past 400 days it was refused, never clamped, until then). Neither given: from and to exactly as before. first_record still rides the answer.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { BudgetDaysError } from '@/lib/budget/days';
import { BudgetInputError } from '@/lib/budget/reportInputs';
import { allAskInput, spanInput } from '@/lib/operations/ledger';
import { allSpanAsked, taskLedgerAnswerOf } from '@/lib/operations/ledgerAnswer';

export async function GET(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // SHEET-04 (Alex, 2026-11-30): all=1&today=YYYY-MM-DD and nothing else — ALL's span worked out from the caller's own rows (ledgerAnswer.ts allSpanAsked:
    // ONE user-scoped aggregate; ledger.ts allSpanOf decides, or refuses it by name), the answer as ever over it. Neither given: from and to as ever. A mix refused by name.
    const asked = allAskInput(request.nextUrl.searchParams.get('all'), request.nextUrl.searchParams.get('today'), request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));
    if (!asked.ok) return NextResponse.json({ error: 'Validation', field: asked.field, message: asked.message }, { status: 400 });
    const span = asked.all ? await allSpanAsked(prisma, user.id, asked.today) : spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));
    if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field, message: span.message }, { status: 400 });
    const { from, to } = span;
    // The server's clock, once, handed to the answer function (READS-01b); the pure half takes it.
    return NextResponse.json(await taskLedgerAnswerOf(prisma, user.id, { from, to }, new Date()));
  } catch (error) {
    if (error instanceof BudgetDaysError || error instanceof BudgetInputError) {
      return NextResponse.json({ error: error.code, message: error.message }, { status: 500 });
    }
    return failClosedResponse('Ledger GET', 'Failed to load the ledger', error);
  }
}
