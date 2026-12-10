'use client';

/**
 * NAV-01c — THE ANSWERS, the app's front page: the deck's step 11 on the
 * viewer's own lines. Four cards in ANSWER_ROWS order — the question and the
 * math line verbatim from the deck (money words ink gold, as there) — and the
 * NUMBER when a computation exists in the code today, with its SOURCE LINE
 * beside it (ANSWER_READS, src/lib/answers.ts; a number with no source fails
 * the build). Below the four: Net worth as a READ, sourced the same way.
 *
 * Fail loud (HYG-01): a read that fails prints its HTTP status and the
 * route's own error, never a number; an empty ledger prints the empty state in
 * words, never $0 as if it were a sum. No retry, no fallback, no placeholder.
 *
 * SELL-04 — FIRST VALUE: before any route is read, each card's state comes
 * from the viewer's facts (src/lib/answersState.ts cardState): a free account
 * sees THE OFFER line from offer.ts with its buy door — the gated routes are
 * never read, so there is no HTTP line to print; a paid account with no bank
 * sees "link a bank" with the door to Books; one with a bank but no sole-prop
 * entity sees "set up your business entity" with the door to the step, on the
 * two cards whose route reads one. Only then does a card read its route.
 *
 * The shell is the one shell (NAV-01b → SHELL-01): ShellBar + THE RAIL (the
 * steps, in link mode; Home is its first entry). Mobile: cards stack; ≥10px.
 *
 * HOME-03 (Alex, 2026-10-27) — /home IS THE HOME: a signed-in `/` lands here
 * (src/app/page.tsx), and THE DAY CARD sits between THE ANSWERS and THE SHEET.
 * The card is TIME'S component (toolRegistry.ts, the Time row), moved here from
 * the cockpit's Runway panel (HOME-01, 2026-10-24) with everything it carries —
 * the deck, the stops, the work block, the journal cards, the reel kit and its
 * downloads — unchanged inside (day/DayCard.tsx). Every URL it writes is
 * dayCard.ts DAY_CARD_PATH ('/home'): ?date= and ?step= are this page's. The
 * order, held by the two-lists law (scripts/assert-tool-registry.ts): the four
 * cards, Net worth, the card in its Suspense boundary, the sheet.
 */
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import ShellBar from '@/components/ui/ShellBar';
import Rail from '@/components/shell/Rail';
import TheSheet from '@/components/shell/TheSheet';
// HOME-03 (Alex, 2026-10-27): the day card — Time's component — on the home page, between the answers and the sheet.
import DayCard from '@/components/workbench/operations/day/DayCard';
// HOME-LEDGER-01 (Alex, 2026-11-06): the home's DAY table — the shell's own component — between the day card and the sheet.
import HomeLedger from '@/components/home/HomeLedger';
// HOME-LEDGER-02a (Alex, 2026-11-07): the home's MONTH table — Budget's own report on the card's year, the trip budget lines under it — between the DAY table and the sheet.
import HomeMonth from '@/components/home/HomeMonth';
// MONTHCARDS-01 (Alex, 2026-12-10): THE MONTH at the top of /home — Personal and Business, budget against the books, the Budget report's own figures — before THE ANSWERS.
import HomeMonthCards from '@/components/home/HomeMonthCards';
import CheckoutResultBanner from '@/components/CheckoutResultBanner';
import { deriveRunwayReceipts } from '@/components/hub/RunwayBudgetPanel';
import { ANSWER_ROWS, ANSWER_READS, NET_WORTH_READ, type AnswerRead, type ComputedRead } from '@/lib/answers';
import { cardState, answersLocked, type CardState, type ViewerFacts } from '@/lib/answersState';
import { startEntitlementCheckout } from '@/lib/checkoutDoor';

type Read<T> = { status: 'reading' } | { status: 'failed'; message: string } | { status: 'ok'; data: T };

/** One cookie-gated GET. A non-2xx answer or a network failure is a declared failure — never retried, never defaulted. */
async function readJson<T>(endpoint: string): Promise<Read<T>> {
  try {
    const res = await fetch(endpoint, { cache: 'no-store' });
    if (!res.ok) {
      let detail = '';
      try {
        const body = (await res.json()) as { error?: unknown };
        if (typeof body.error === 'string') detail = body.error;
      } catch {
        detail = 'no error body';
      }
      return { status: 'failed', message: `HTTP ${res.status}${detail ? ` · ${detail}` : ''}` };
    }
    return { status: 'ok', data: (await res.json()) as T };
  } catch (e) {
    return { status: 'failed', message: `network — ${e instanceof Error ? e.message : String(e)}` };
  }
}

/** One read, made only when `enabled` — a card whose state is not 'read' never touches its route. */
function useRead<T>(endpoint: string, enabled = true): Read<T> {
  const [read, setRead] = useState<Read<T>>({ status: 'reading' });
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    readJson<T>(endpoint).then((r) => { if (live) setRead(r); });
    return () => { live = false; };
  }, [endpoint, enabled]);
  return read;
}

const usd = (n: number) => `$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const signed = (n: number) => `${n < 0 ? '−' : '+'}${usd(n)}`;
const niceDate = (ymd: string) => new Date(`${ymd}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const YEAR = new Date().getFullYear();

/** What a card shows once its read resolved: a number (with its detail), or the declared state in words. */
type Figure = { kind: 'number'; value: string; tone: 'pos' | 'neg' | 'flat'; detail: string; note?: string } | { kind: 'state'; text: string; detail?: string };

// ── the four lenses + the read, each a pure map from the route's own answer to a Figure ──

interface TaxAnswer {
  tax_year: number;
  disclaimer: string;
  form_1040_full: { line9: number; totalTax: number; totalPayments: number; amountOwed: number; filingStatus: string };
}
function taxFigure(d: TaxAnswer): Figure {
  const f = d.form_1040_full;
  if (f.line9 === 0) return { kind: 'state', text: `No income on the lines for ${d.tax_year} — nothing to tax yet.`, detail: `${f.filingStatus} · ${d.disclaimer}` };
  return {
    kind: 'number',
    value: `${f.amountOwed < 0 ? 'refund ' : 'owe '}${usd(f.amountOwed)}`,
    tone: f.amountOwed > 0 ? 'neg' : 'pos',
    detail: `tax year ${d.tax_year} · income ${usd(f.line9)} · total tax ${usd(f.totalTax)} · paid or withheld ${usd(f.totalPayments)} · ${f.filingStatus}`,
    note: d.disclaimer,
  };
}

type RunwayAnswer = Parameters<typeof deriveRunwayReceipts>[0];
function runwayFigure(d: RunwayAnswer): Figure {
  const r = deriveRunwayReceipts(d);
  const w = d.windows[0];
  const basis = `cash ${r.cash ?? 'no bank linked'} (${r.accountsLinked} linked account${r.accountsLinked === 1 ? '' : 's'}) · burn ${r.burnLine ?? '—'} over the trailing ${w.months} full months · as of ${d.asOf}`;
  if (r.runwayValue === null || w.state !== 'ok') return { kind: 'state', text: r.runwayEmpty, detail: basis };
  return { kind: 'number', value: r.runwayValue, tone: 'flat', detail: `zero date ${niceDate(w.zeroDate as string)} · ${basis}` };
}

interface TradingAnswer { summary: { totalRealizedPL: number; openPositions: number; closedPositions: number; winRate: number } }
function tradingFigure(d: TradingAnswer): Figure {
  const s = d.summary;
  if (s.closedPositions === 0 && s.openPositions === 0) return { kind: 'state', text: 'No trades committed yet — nothing to score.' };
  return {
    kind: 'number',
    value: `${signed(s.totalRealizedPL)} realized`,
    tone: s.totalRealizedPL < 0 ? 'neg' : 'pos',
    detail: `${s.closedPositions} closed · win rate ${s.winRate}% · ${s.openPositions} open (counted, not priced)`,
  };
}

interface EntitiesAnswer { entities: Array<{ id: string; name: string; entity_type: string }> }
interface StatementsAnswer { accounts: Array<{ accountType: string; debits: number; credits: number; entityName: string | null }> }
/** Money in minus money out for the sole-prop entity, from the statements read (ledger cents → dollars). */
function businessFigure(entities: EntitiesAnswer['entities'], statements: ReadonlyArray<StatementsAnswer>): Figure {
  if (entities.length === 0) return { kind: 'state', text: 'No business (sole-prop) entity on your books — nothing to sum.' };
  const rows = statements.flatMap((s) => s.accounts);
  if (rows.length === 0) return { kind: 'state', text: `No journal entries committed for ${YEAR} on ${entities.map((e) => e.name).join(', ')}.` };
  let moneyIn = 0;
  let moneyOut = 0;
  for (const a of rows) {
    if (a.accountType === 'revenue') moneyIn += (a.credits - a.debits) / 100;
    else if (a.accountType === 'expense') moneyOut += (a.debits - a.credits) / 100;
  }
  const net = moneyIn - moneyOut;
  return {
    kind: 'number',
    value: `${signed(net)} net`,
    tone: net < 0 ? 'neg' : 'pos',
    detail: `money in ${usd(moneyIn)} − money out ${usd(moneyOut)} · ${YEAR} · ${entities.map((e) => e.name).join(', ')}`,
  };
}

interface NetWorthAnswer { summary: { totalAssets: number; totalDebt: number; netWorth: number }; assets: unknown[]; debt: unknown[] }
function netWorthFigure(d: NetWorthAnswer): Figure {
  if (d.assets.length === 0 && d.debt.length === 0) return { kind: 'state', text: 'No asset or debt lines from your linked accounts yet.' };
  return {
    kind: 'number',
    value: `${d.summary.netWorth < 0 ? '−' : ''}${usd(d.summary.netWorth)}`,
    tone: d.summary.netWorth < 0 ? 'neg' : 'pos',
    detail: `assets ${usd(d.summary.totalAssets)} − debt ${usd(d.summary.totalDebt)}`,
  };
}

// ── rendering ──

const TONE: Record<'pos' | 'neg' | 'flat', string> = { pos: 'text-emerald-700', neg: 'text-rose-700', flat: 'text-text-primary' };

const DOOR_CLASS = 'self-start rounded border border-brand-purple px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-brand-purple hover:bg-brand-purple-wash';

/**
 * SELL-04: what a card shows BEFORE its route — the offer line (free account),
 * "link a bank" (paid, no bank) or "set up your business entity" (paid, a
 * bank, no sole-prop) — each with its door. The offer's buy door is the one
 * checkout call every selling surface makes (checkoutDoor.ts) when the price
 * is live; otherwise the door is the offer page. A failed checkout is declared.
 */
function StateBlock({ state }: { state: Exclude<CardState, { kind: 'read' }> }) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  if (state.kind === 'offer') {
    const buy = async () => {
      if (state.door.kind !== 'checkout') return;
      setError('');
      setStarting(true);
      try {
        window.location.href = await startEntitlementCheckout(state.door.key);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not start checkout');
        setStarting(false);
      }
    };
    return (
      <div data-read="offer" data-offer={state.card.key} data-buyable={state.card.buyable}>
        <p className="font-mono text-sm text-text-secondary" data-offer-line>{state.line}</p>
        {state.door.kind === 'checkout' ? (
          <button type="button" onClick={buy} disabled={starting} className={`mt-2 ${DOOR_CLASS} disabled:opacity-60`} data-offer-door="button">
            {starting ? 'Starting checkout…' : `Subscribe to ${state.card.label} — ${state.card.price.text}`}
          </button>
        ) : (
          <Link href={state.door.href} className={`mt-2 inline-block ${DOOR_CLASS}`} data-offer-door="link">
            The offer · {state.door.href}
          </Link>
        )}
        {error && <p role="alert" className="mt-1 text-[10px] text-rose-700">{error}</p>}
      </div>
    );
  }
  return (
    <div data-read="line" data-why={state.why}>
      <p className="font-mono text-sm text-text-secondary" data-state-line>{state.line}</p>
      <Link href={state.door} className={`mt-2 inline-block ${DOOR_CLASS}`} data-state-door>
        Open · {state.door}
      </Link>
    </div>
  );
}

function FigureBlock({ read, figure }: { read: Read<unknown>; figure: (d: never) => Figure }) {
  if (read.status === 'reading') return <p className="font-mono text-xs text-text-faint" data-read="reading">Reading…</p>;
  if (read.status === 'failed') return <p role="alert" className="font-mono text-xs text-rose-700" data-read="failed">Could not read — {read.message}</p>;
  const f = figure(read.data as never);
  if (f.kind === 'state') {
    return (
      <div data-read="state">
        <p className="font-mono text-sm text-text-secondary">{f.text}</p>
        {f.detail && <p className="mt-1 text-[10px] text-text-faint">{f.detail}</p>}
      </div>
    );
  }
  return (
    <div data-read="number">
      <p className={`font-mono text-2xl sm:text-3xl tracking-tight tabular-nums ${TONE[f.tone]}`}>{f.value}</p>
      <p className="mt-1 text-[10px] text-text-faint">{f.detail}</p>
      {f.note && <p className="mt-1 text-[10px] text-text-faint italic">{f.note}</p>}
    </div>
  );
}

/** The card frame: the question, the math line, the read (number or state), and — for a computed read — its source line. */
function AnswerCard({ question, math, read, children }: { question: string; math: ReadonlyArray<readonly [string, boolean]>; read: AnswerRead; children: React.ReactNode }) {
  return (
    <article className="flex flex-col gap-2 rounded border border-border bg-white p-4 sm:p-5" data-answer={question}>
      <h2 className="text-base sm:text-lg font-semibold tracking-tight text-text-primary">{question}</h2>
      <p className="font-mono text-[11px] sm:text-xs uppercase tracking-wider text-text-secondary" data-math>
        {math.map(([text, gold], i) => (gold ? <span key={i} className="text-brand-gold">{text}</span> : <span key={i}>{text}</span>))}
      </p>
      <div className="mt-1 min-h-[3rem]">{children}</div>
      {read.computed ? (
        <>
          <p className="text-[10px] leading-relaxed text-text-muted" data-source>
            <span className="font-mono uppercase tracking-wider text-text-faint">Source · </span>
            {read.source}
          </p>
          <Link href={read.home} className="self-start rounded border border-brand-purple px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-brand-purple hover:bg-brand-purple-wash">
            Open · {read.home}
          </Link>
        </>
      ) : (
        <p className="text-[10px] leading-relaxed text-text-muted" data-honest>{read.honest}</p>
      )}
    </article>
  );
}

interface CardProps { question: string; math: ReadonlyArray<readonly [string, boolean]>; read: ComputedRead; state: CardState }

function TaxCard({ question, math, read, state }: CardProps) {
  const r = useRead<TaxAnswer>(`${read.endpoint}?year=${YEAR}`, state.kind === 'read');
  return <AnswerCard question={question} math={math} read={read}>{state.kind === 'read' ? <FigureBlock read={r} figure={taxFigure} /> : <StateBlock state={state} />}</AnswerCard>;
}
function RunwayCard({ question, math, read, state }: CardProps) {
  const r = useRead<RunwayAnswer>(read.endpoint, state.kind === 'read');
  return <AnswerCard question={question} math={math} read={read}>{state.kind === 'read' ? <FigureBlock read={r} figure={runwayFigure} /> : <StateBlock state={state} />}</AnswerCard>;
}
function TradingCard({ question, math, read, state }: CardProps) {
  const r = useRead<TradingAnswer>(read.endpoint, state.kind === 'read');
  return <AnswerCard question={question} math={math} read={read}>{state.kind === 'read' ? <FigureBlock read={r} figure={tradingFigure} /> : <StateBlock state={state} />}</AnswerCard>;
}
function BusinessCard({ question, math, read, state }: CardProps) {
  // Two reads, one source: the sole-prop entity (entities), then its statements for the year.
  const [r, setR] = useState<Read<{ entities: EntitiesAnswer['entities']; statements: StatementsAnswer[] }>>({ status: 'reading' });
  const enabled = state.kind === 'read';
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    (async () => {
      const ents = await readJson<EntitiesAnswer>('/api/entities');
      if (ents.status !== 'ok') { if (live) setR(ents); return; }
      const business = ents.data.entities.filter((e) => e.entity_type === 'sole_prop');
      const statements: StatementsAnswer[] = [];
      for (const e of business) {
        const s = await readJson<StatementsAnswer>(`${read.endpoint}?year=${YEAR}&entityId=${encodeURIComponent(e.id)}`);
        if (s.status !== 'ok') { if (live) setR(s); return; }
        statements.push(s.data);
      }
      if (live) setR({ status: 'ok', data: { entities: business, statements } });
    })();
    return () => { live = false; };
  }, [read.endpoint, enabled]);
  return (
    <AnswerCard question={question} math={math} read={read}>
      {state.kind === 'read'
        ? <FigureBlock read={r} figure={(d: { entities: EntitiesAnswer['entities']; statements: StatementsAnswer[] }) => businessFigure(d.entities, d.statements)} />
        : <StateBlock state={state} />}
    </AnswerCard>
  );
}

/** Which card renders which lens — keyed by the read's endpoint, so the questions themselves come from ANSWER_ROWS only. */
const CARD_BY_ENDPOINT: Record<string, typeof TaxCard> = {
  '/api/tax/calculate': TaxCard,
  '/api/runway': RunwayCard,
  '/api/positions/summary': TradingCard,
  '/api/statements': BusinessCard,
};

interface MeAnswer { user: { id: string; isAdmin?: boolean; entitledCategories?: string[] } }
interface AccountsAnswer { items: Array<{ accounts: unknown[] }> }

export default function AnswersClient({ viewer, offerAvailability }: { viewer: string; offerAvailability: Readonly<Record<string, boolean>> }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  // SELL-04: the viewer's facts — entitlement keys (the same /api/auth/me payload the cockpit's
  // isTabLocked reads), then, for an unlocked viewer only, linked accounts and entities.
  const [facts, setFacts] = useState<ViewerFacts | null>(null);
  const [factsError, setFactsError] = useState<string | null>(null);

  // The utilities menu is admin-only (the same /api/auth/me flag both headers read). A failed
  // profile read is declared, never swallowed: no menu, and the failure printed under the bar.
  useEffect(() => {
    let live = true;
    (async () => {
      const me = await readJson<MeAnswer>('/api/auth/me');
      if (!live) return;
      if (me.status !== 'ok') { if (me.status === 'failed') setProfileError(me.message); return; }
      setIsAdmin(Boolean(me.data.user.isAdmin));
      const base = { isAdmin: me.data.user.isAdmin === true, entitledKeys: me.data.user.entitledCategories ?? [] };
      if (answersLocked(base)) { setFacts({ ...base, accountsLinked: null, soleProp: null }); return; }
      const [accounts, entities] = await Promise.all([readJson<AccountsAnswer>('/api/accounts'), readJson<EntitiesAnswer>('/api/entities')]);
      if (!live) return;
      if (accounts.status !== 'ok') { setFactsError(`accounts — ${accounts.status === 'failed' ? accounts.message : 'reading'}`); return; }
      if (entities.status !== 'ok') { setFactsError(`entities — ${entities.status === 'failed' ? entities.message : 'reading'}`); return; }
      setFacts({
        ...base,
        accountsLinked: accounts.data.items.reduce((n, item) => n + item.accounts.length, 0),
        soleProp: entities.data.entities.some((e) => e.entity_type === 'sole_prop'),
      });
    })();
    return () => { live = false; };
  }, []);

  const handleSignOut = async () => {
    document.cookie = 'userEmail=; path=/; max-age=0';
    if (session) {
      await signOut({ callbackUrl: '/' });
    } else {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
    }
  };

  const netWorth = useRead<NetWorthAnswer>(NET_WORTH_READ.endpoint);

  return (
    <div className="min-h-screen bg-bg-terminal flex flex-col">
      <ShellBar userLabel={viewer.split('@')[0]} isAdmin={isAdmin} onSignOut={handleSignOut} />
      {/* SELL-02: a purchase lands here (checkout-entitlement success_url) — the unlock banner reads ?unlocked=. */}
      <CheckoutResultBanner />
      <div className="flex flex-1 flex-col sm:flex-row">
      <Rail entitledKeys={facts?.entitledKeys} isAdmin={isAdmin} />
      <main className="max-w-7xl mx-auto w-full min-w-0 px-4 lg:px-8 py-6 sm:py-8">
        {profileError && (
          <p role="alert" className="mb-4 font-mono text-[10px] text-rose-700">Profile read failed — {profileError}. Utilities hidden.</p>
        )}
        {/* MONTHCARDS-01 (Alex, 2026-12-10): THE MONTH, first on the page — one card per book, Personal then Business, budget
            against the books for the month of the day card's day: the Budget report's own figures through Budget's one read
            (home/HomeMonthCards.tsx, the leaf src/lib/home/monthCards.ts). It reads ?date= as the card does, so the boundary
            stays for useSearchParams. The shell's own component: no registry row. The home month law pins this mount —
            once, in its boundary, before the four answers. */}
        <div className="mb-6 sm:mb-8" data-home-month-cards-mount>
          <Suspense>
            <HomeMonthCards />
          </Suspense>
        </div>
        <header className="mb-5 sm:mb-6">
          <p className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em] text-text-faint">The answers</p>
          <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">Every answer is math on the lines.</h1>
          <p className="mt-1 text-xs text-text-muted">Four questions, each a number with its source, or the honest state in words.</p>
        </header>

        {factsError && (
          <p role="alert" className="mb-4 font-mono text-[10px] text-rose-700" data-facts-error>Could not read your Books facts — {factsError}. The cards wait; nothing is assumed.</p>
        )}

        {/* The four, ANSWER_ROWS order. Cards stack on a phone, two-up from sm. Each card's state
            (offer · link a bank · set up your entity · read) is decided from the facts first. */}
        <section aria-label="The four answers" className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4" data-answers data-answers-locked={facts ? String(answersLocked(facts)) : undefined}>
          {ANSWER_ROWS.map(([question, math]) => {
            const read = ANSWER_READS[question];
            if (!read.computed) return <AnswerCard key={question} question={question} math={math} read={read}><p className="font-mono text-sm text-text-secondary">{read.honest}</p></AnswerCard>;
            const Card = CARD_BY_ENDPOINT[read.endpoint];
            if (!Card) throw new Error(`THE ANSWERS: no card renders ${read.endpoint} ("${question}")`);
            if (!facts) return <AnswerCard key={question} question={question} math={math} read={read}><p className="font-mono text-xs text-text-faint" data-read="reading">{factsError ? 'Waiting on your Books facts.' : 'Reading…'}</p></AnswerCard>;
            return <Card key={question} question={question} math={math} read={read} state={cardState(question, facts, offerAvailability)} />;
          })}
        </section>

        {/* Below the four: Net worth as a read. */}
        <section aria-label="Net worth" className="mt-5 sm:mt-6" data-net-worth>
          <AnswerCard question="Net worth" math={[['Assets', true], [' minus ', false], ['debt', true], ['; a read.', false]]} read={NET_WORTH_READ}>
            <FigureBlock read={netWorth} figure={netWorthFigure} />
          </AnswerCard>
        </section>

        {/* HOME-03 (Alex, 2026-10-27): THE DAY CARD ON THE HOME PAGE — after THE ANSWERS (the four cards and Net worth),
            before THE SHEET. The card is TIME'S component (toolRegistry.ts, the Time row; TIME-01, 2026-10-19), moved here
            from the cockpit's Runway panel (HOME-01, 2026-10-24) and unchanged inside: the deck, the stops, the work block,
            the journal cards, the reel kit and its downloads (day/DayCard.tsx). Every URL it writes is DAY_CARD_PATH
            ('/home', dayCard.ts) — ?date= and ?step= are this page's; a dated /runway, /tasks or /time link is sent here by
            next.config.ts. No entity provider: the card reads none. The boundary stays for useSearchParams — belt and
            braces on a force-dynamic route (home/page.tsx). The frame is this main's page gutter (px-4 lg:px-8 — the
            frame the card had on /time and on the panel), so the deck's lg bleed (WIDTH-01, stops/DayDeck.tsx) has the
            32 px it was measured for. /home is the shell's page, no tool's (SHELL_PAGES, scripts/assert-tool-registry.ts),
            so the tool law's rule 5 skips it; the two-lists law pins this mount — once, in its boundary, after Net worth
            and before the sheet. */}
        <div className="mt-5 sm:mt-6" data-home-day-card>
          <Suspense>
            <DayCard />
          </Suspense>
        </div>

        {/* HOME-LEDGER-01 (Alex, 2026-11-06, ruling E): HOME LEDGER · DAY — every account with activity on the day the
            card shows, by book, from REAL rows only (the books, the task ledger, the travel ledger, the bank rows not yet
            in the books), each row naming its source, every sum per currency, nothing calculated (home/HomeLedger.tsx,
            the leaf src/lib/home/homeLedger.ts, GET /api/home-ledger). It reads the SAME ?date= the card reads (ruling A —
            no second day picker, no second today), so the boundary stays for useSearchParams. The shell's own component,
            no registry row, as the card (SHELL_PAGES; scripts/assert-tool-registry.ts, the home ledger law pins this
            mount — once, in its boundary, after the card and before the sheet). */}
        <div className="mt-5 sm:mt-6" data-home-ledger-day-table>
          <Suspense>
            <HomeLedger />
          </Suspense>
        </div>

        {/* HOME-LEDGER-02a (Alex, 2026-11-07, ruling A): HOME LEDGER · MONTH — Budget's own report (budget/BudgetReport.tsx,
            the one component /budget renders) on the day card's year, the BANK row per currency and the #1886 gap line
            under its tables, then THE TRAVEL PLAN (the trip budget lines, one row each, never summed — home/TravelPlan.tsx,
            GET /api/home-travel-plan). The host (home/HomeMonth.tsx) takes the day by the card's own expression and hands
            BudgetReport { from: 'host', year } — no year step, no second picker; the boundary stays for useSearchParams.
            The month table is Budget's, the travel plan the shell's, as the DAY table is: no registry row. The home month
            law pins this mount — once, in its boundary, after the home ledger and before the sheet. */}
        <div className="mt-5 sm:mt-6" data-home-month-table>
          <Suspense>
            <HomeMonth />
          </Suspense>
        </div>

        {/* SHELL-01: below the answers, the whole sheet — every job, its step, its true status. */}
        <TheSheet />
      </main>
      </div>
    </div>
  );
}
