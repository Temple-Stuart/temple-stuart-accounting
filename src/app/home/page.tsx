import { getVerifiedEmail } from '@/lib/cookie-auth';
import AnswersClient from '@/components/answers/AnswersClient';

/**
 * NAV-01c → SHELL-02 — /home: the app's front page and the post-login front door
 * (LoginBox, /login and /hub all land here). STATEMENTS-02 (Alex, 2026-12-20): it holds each book's three statements
 * under the one Dates bar — for each Business book its P&L, its cash flow and its balance sheet; then yours (home/HomeStatements.tsx; then One truth, the page's checks of itself, until TRUTHOFF-01, 2026-12-21) — with no Homebase vs Travel (your P&L's two Life sections hold it) and no Net worth read (your balance sheet holds it). Until then: PERSONAL — Homebase next to Travel (COMPARE-01, Alex, 2026-12-11), both cards reading the one Dates bar (DATES-01, Alex, 2026-12-20 — each over its own dates until then): each card's income from the books (INCOME-01, Alex, 2026-12-18), its costs from the Time sheet, then the net —
 * then BUSINESS, the Business book's profit and loss over the same dates, budget against the books (STATEMENTS-01, Alex, 2026-12-20 — THE MONTH, the Business month card on its own ?date=, until then), then the balance sheets and One truth (WORTH-01, Alex, 2026-12-20). HOME-CLEAR-01 (Alex,
 * 2026-12-10): THE ANSWERS (four cards in ANSWER_ROWS order, then Net worth as a read,
 * src/lib/answers.ts), the day card, the two tables and THE SHEET left it, so the page
 * hands the client no offer map (SELL-04's price-id presence map fed the answer cards' offer until then).
 *
 * Auth: a protected path — middleware (src/middleware.ts) bounces an
 * unverified visitor to '/' before this renders; every read the page makes is
 * user-scoped and cookie-gated in its own route (a failure prints as declared
 * state, never a number). The verified cookie names the viewer for
 * the shell bar; nothing here touches the database, so the page renders for a
 * signed cookie alone — the NAV-01c verification shape.
 */
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const viewer = await getVerifiedEmail();
  return <AnswersClient viewer={viewer ?? ''} />;
}
