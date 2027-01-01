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
 *
 * FRAME-01 (Alex, 2026-12-29): the page reads no cookie. It read the signed one only
 * to name the viewer; the page's own read of /api/auth/me names them now, and until it
 * has answered nothing does (AnswersClient.tsx). Who may open the page did not change:
 * the middleware turns an unverified visitor away before it is drawn, and every read
 * the page makes is gated in its own route, as the lines above say.
 *
 * DASH-09 (2027-01-02): the page mounts the client no more. /home has four pages under it, and one host over them all mounts
 * it once (layout.tsx), so that walking from one page to another asks no read again. What this file returns is the mark of
 * the Dashboard at the top, which the browser is scrolled to when the page is opened; the client draws the page by its address.
 */
export const dynamic = 'force-dynamic';

export default function HomePage() {
  return <div data-home-page="dashboard" />;
}
