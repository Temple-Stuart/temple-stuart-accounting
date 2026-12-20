import { getVerifiedEmail } from '@/lib/cookie-auth';
import AnswersClient from '@/components/answers/AnswersClient';

/**
 * NAV-01c → SHELL-02 — /home: the app's front page and the post-login front door
 * (LoginBox, /login and /hub all land here). COMPARE-01 (Alex, 2026-12-11): it holds
 * PERSONAL — Homebase next to Travel, both cards reading the one Dates bar at the top of Home (DATES-01, Alex, 2026-12-20 — each over its own dates until then): each card's income from the books (INCOME-01, Alex, 2026-12-18), its costs from the Time sheet, then the net —
 * then BUSINESS, the Business book's profit and loss over the same dates, budget against the books (STATEMENTS-01, Alex, 2026-12-20 — THE MONTH, the Business month card on its own ?date=, until then). HOME-CLEAR-01 (Alex,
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
