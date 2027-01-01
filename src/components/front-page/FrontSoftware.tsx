'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S SOFTWARE SECTION. FRONT-DASH-01 (Alex, design canvas,
 * 2027-01-02) sets it again: its name; a row with the three picks and the two buttons; and under it ONE WINDOW, as wide as the page,
 * which opens on the app's own Dashboard drawn for a sample account (FrontDash.tsx, over src/lib/sampleDashboard.ts). Until then it said
 * two sentences on the left, and a panel on the right opened on a small chart (src/lib/sampleAccount.ts, which is gone). Build your plan
 * and Compare plans change what the same window shows, and no box opens over the page. The tools, the names and the price line are
 * src/lib/frontPage.ts's, read from the registry and the plans' own leaf.
 *
 * ONE PLAN AND ONE BOOK IN VIEW, IN ONE STATE. Every press changes those and nothing else (design-refs/front-dash-01/README.md, What a
 * press does), so what is added in one place is added in all of them:
 *   · A PICK over the window, and a row of the plan's two lists: Personal comes into view; another book is added and comes into view, or
 *     is taken out, and then Personal is in view if that book was, and what is in view stays if it was not.
 *   · A PLACE of the picture that waits for a book, and the statement's three books: the book is added when it is not in, is never taken
 *     out, and comes into view.
 * WHICH OF ITS THREE VIEWS THE WINDOW SHOWS is the page's state (FrontPage.tsx), because the foot's Compare plans asks for one too. A
 * pick over the window goes back to the picture; a press inside the window leaves the window as it is.
 *
 * NO COUNT is drawn: no number of tools beside a name, in a button or in a heading.
 */

import { useState, type ReactNode, type Ref } from 'react';
import { FRONT_MODULES, FRONT_SOFTWARE, frontPlan, type FrontModule } from '@/lib/frontPage';
import type { HowToChoice } from '@/lib/howTo';
import { MODULES, type ModuleId } from '@/lib/offer/plans';
import { sampleDashboard } from '@/lib/sampleDashboard';
import { FrontBrand } from './FrontBar';
import FrontDash from './FrontDash';

/** What the window shows: the picture, or the plan in one of its two lists. */
export type FrontWindowView = 'dashboard' | 'build' | 'compare';
/** The plan's two lists: what is asked for from outside the window. */
export type FrontPlanView = Exclude<FrontWindowView, 'dashboard'>;

const TICK = 'm2 7 3 3 6-7';
const PLUS = 'M6.5 0v13M0 6.5h13';
const CROSS = 'm1.5 1.5 10 10m0-10-10 10';
const SIGN_BOX = '0 0 13 13';

/** A small round sign: a tick, or a plus. */
export function FrontSign({ ticked = true }: { ticked?: boolean }) {
  return <span className="fp-sign"><svg viewBox={SIGN_BOX} aria-hidden="true"><path d={ticked ? TICK : PLUS} /></svg></span>;
}

// ── THE ONE STATE ────────────────────────────────────────────────────────────

/** The book every plan holds, which is in view when another leaves. */
const ALWAYS: ModuleId = 'personal';

/** The books in the plan, in the plans' own order, and the one of them in view. */
interface Held {
  readonly plan: readonly ModuleId[];
  readonly book: ModuleId;
}
const FIRST: Held = { plan: [ALWAYS], book: ALWAYS };

/** A book put in the plan, at its place in the plans' order, and in view. */
const added = ({ plan }: Held, book: ModuleId): Held => ({ plan: MODULES.filter((held) => held === book || plan.includes(held)), book });

/** A PICK: Personal comes into view. Another book is added and comes into view; or, when it is in, it is taken out, and Personal is in view if it was. */
function picked(held: Held, book: ModuleId): Held {
  if (book === ALWAYS) return { ...held, book };
  if (!held.plan.includes(book)) return added(held, book);
  return { plan: held.plan.filter((other) => other !== book), book: held.book === book ? ALWAYS : held.book };
}

/** A PLACE that waits, or one of the statement's books: added when it is not in, never taken out, and in view. */
const shown = (held: Held, book: ModuleId): Held => (held.plan.includes(book) ? { ...held, book } : added(held, book));

// ── THE SECTION ──────────────────────────────────────────────────────────────

interface WindowProps {
  view: FrontWindowView;
  /** A tab or the cross inside the window, which never moves the page. */
  onView: (view: FrontWindowView) => void;
}
interface PlanProps {
  plan: readonly ModuleId[];
  /** A row of the plan's two lists. */
  onRow: (book: ModuleId) => void;
  onJoin: () => void;
}
export type FrontSoftwareViewProps = WindowProps & PlanProps & {
  /** The book in view, and the day the page was handed (YYYY-MM-DD), which gives the picture its year. */
  book: ModuleId;
  today: string;
  /** Build your plan and Compare plans: the page shows the plan, and brings the window into view. */
  onAsk: (view: FrontPlanView) => void;
  /** A pick over the window. */
  onPick: (book: ModuleId) => void;
  /** A place of the picture that waits for a book, and one of the statement's three books. */
  onShow: (book: ModuleId) => void;
  /** The window itself, which the page brings into view. */
  win?: Ref<HTMLDivElement>;
};

/** A module's tools, unfolded or not. */
function Tools({ module, open }: { module: FrontModule; open: boolean }) {
  return (
    <div className={open ? 'fp-grow fp-open' : 'fp-grow'}>
      <div><ul className="fp-tools">{module.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul></div>
    </div>
  );
}

function BuildRow({ held, plan, onRow }: { held: FrontModule } & Pick<PlanProps, 'plan' | 'onRow'>) {
  const { module, name, line } = held;
  const isIn = plan.includes(module);
  const row: ReactNode = (
    <>
      <span><span className="fp-mod__name">{name}</span><span className="fp-mod__line">{line}</span></span>
      <FrontSign ticked={isIn} />
    </>
  );
  return (
    <div className={isIn ? 'fp-mod fp-in' : 'fp-mod'} data-module={module}>
      {module === ALWAYS
        ? <div className="fp-mod__row">{row}</div>
        : <button className="fp-mod__row" type="button" aria-pressed={isIn} onClick={() => onRow(module)}>{row}</button>}
      <Tools module={held} open={isIn} />
    </div>
  );
}

function CompareRow({ held, plan, onRow }: { held: FrontModule } & Pick<PlanProps, 'plan' | 'onRow'>) {
  const { module, name } = held;
  return (
    <div className="fp-mod" data-module={module}>
      <div className="fp-mod__row">
        <span className="fp-mod__name">{name}</span>
        {module === ALWAYS
          ? <span className="fp-mod__in">{FRONT_SOFTWARE.included}</span>
          : <button className="fp-mod__add" type="button" onClick={() => onRow(module)}>{plan.includes(module) ? FRONT_SOFTWARE.remove(name) : FRONT_SOFTWARE.add(name)}</button>}
      </div>
      <Tools module={held} open />
    </div>
  );
}

/** The plan, in the same window: its two lists, and under them what it is called, what it costs and its button. */
function PlanCard({ view, onView, plan, onRow, onJoin }: WindowProps & PlanProps) {
  const choice: HowToChoice = { business: plan.includes('business'), trade: plan.includes('trading') };
  const { name, price, button } = frontPlan(choice);
  const Row = view === 'compare' ? CompareRow : BuildRow;
  return (
    <div className="fp-plan">
      <div className="fp-plan__top">
        <FrontBrand />
        <button className="fp-shut" type="button" aria-label={FRONT_SOFTWARE.back} onClick={() => onView('dashboard')}>
          <svg viewBox={SIGN_BOX} aria-hidden="true"><path d={CROSS} /></svg>
        </button>
      </div>
      <div className="fp-tabs">
        <button type="button" aria-pressed={view === 'build'} onClick={() => onView('build')}>{FRONT_SOFTWARE.buildTab}</button>
        <button type="button" aria-pressed={view === 'compare'} onClick={() => onView('compare')}>{FRONT_SOFTWARE.compareTab}</button>
      </div>
      <div className="fp-plan__list">
        {FRONT_MODULES.map((held) => <Row key={held.module} held={held} plan={plan} onRow={onRow} />)}
      </div>
      <div className="fp-plan__foot">
        <div aria-live="polite"><strong>{name}</strong><span>{price}</span></div>
        <button className="fp-btn" type="button" onClick={onJoin}>{button}</button>
      </div>
    </div>
  );
}

export function FrontSoftwareView({ view, onView, plan, book, today, onAsk, onPick, onShow, onRow, onJoin, win }: FrontSoftwareViewProps) {
  return (
    <section id="modules" className="fp-soft" aria-label={FRONT_SOFTWARE.name}>
      <div className="fp-wrap fp-soft__in">
        <h2 className="fp-h2">{FRONT_SOFTWARE.name}</h2>
        <div className="fp-soft__bar">
          <div className="fp-picks" role="group" aria-label={FRONT_SOFTWARE.picks}>
            {FRONT_MODULES.map(({ module, name }) => (
              <button key={module} className="fp-pick" type="button" aria-pressed={plan.includes(module)} onClick={() => onPick(module)}>
                <svg viewBox={SIGN_BOX} aria-hidden="true"><path d={plan.includes(module) ? TICK : PLUS} /></svg>{name}
              </button>
            ))}
          </div>
          <div className="fp-acts">
            <button className="fp-btn" type="button" onClick={() => onAsk('build')}>{FRONT_SOFTWARE.build}</button>
            <button className="fp-link" type="button" onClick={() => onAsk('compare')}>{FRONT_SOFTWARE.compare}</button>
          </div>
        </div>
        <div className="fp-win" ref={win}>
          {view === 'dashboard'
            ? <FrontDash picture={sampleDashboard(plan, book, today)} onAdd={onShow} onBook={onShow} />
            : <PlanCard view={view} onView={onView} plan={plan} onRow={onRow} onJoin={onJoin} />}
        </div>
      </div>
    </section>
  );
}

export default function FrontSoftware({ view, onView, onAsk, win, today, onRequireAuth }: WindowProps & {
  onAsk: (view: FrontPlanView) => void;
  win?: Ref<HTMLDivElement>;
  today: string;
  onRequireAuth: () => void;
}) {
  const [held, setHeld] = useState<Held>(FIRST);
  return (
    <FrontSoftwareView
      view={view}
      onView={onView}
      plan={held.plan}
      book={held.book}
      today={today}
      win={win}
      onAsk={onAsk}
      onPick={(book) => { setHeld((was) => picked(was, book)); onView('dashboard'); }}
      onShow={(book) => setHeld((was) => shown(was, book))}
      onRow={(book) => setHeld((was) => picked(was, book))}
      onJoin={onRequireAuth}
    />
  );
}
