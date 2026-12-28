'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S SOFTWARE SECTION: what it is on the left, one panel on the
 * right. The panel opens on a sample account (src/lib/sampleAccount.ts); Build your plan and Compare plans change what the same panel
 * shows, and no box opens over the page. The tools, the names and the price line are src/lib/frontPage.ts's, read from the registry and
 * the plans' own leaf.
 *
 * WHICH OF THE THREE THE PANEL SHOWS is the page's state (FrontPage.tsx), because the foot's Compare plans sets it too. What is added,
 * whose sample is drawn, over which range and where the pointer stands are this section's own, so Build a plan and Compare share one
 * state, and going back to the sample loses nothing.
 *
 * NO COUNT is drawn: no number of tools beside a name, in a button or in a heading.
 */

import { useState, type PointerEvent, type ReactNode, type Ref } from 'react';
import { FRONT_MODULES, FRONT_SOFTWARE, frontPlan, type FrontModule } from '@/lib/frontPage';
import type { HowToChoice } from '@/lib/howTo';
import type { ModuleId } from '@/lib/offer/plans';
import { SAMPLE_CHART, SAMPLE_RANGES, samplePointAt, sampleView, type SampleRange } from '@/lib/sampleAccount';
import { FrontBrand } from './FrontBar';

/** What the panel shows. */
export type FrontPanelView = 'sample' | 'build' | 'compare';

const TICK = 'm2 7 3 3 6-7';
const PLUS = 'M6.5 0v13M0 6.5h13';
const CROSS = 'm1.5 1.5 10 10m0-10-10 10';
const GRID = 'M0 8H464M0 45H464M0 82H464M0 119H464';
const FADE = 'fp-fade';
const GREEN = 'var(--fp-green)';

/** A small round sign: a tick, or a plus. */
export function FrontSign({ ticked = true }: { ticked?: boolean }) {
  return <span className="fp-sign"><svg viewBox="0 0 13 13" aria-hidden="true"><path d={ticked ? TICK : PLUS} /></svg></span>;
}

/** The choice a press on Business or Trading changes: Personal is always in. */
const ADDS: Readonly<Record<Exclude<ModuleId, 'personal'>, keyof HowToChoice>> = { business: 'business', trading: 'trade' };
const isIn = (module: ModuleId, choice: HowToChoice): boolean => module === 'personal' || choice[ADDS[module]];

interface PanelProps {
  view: FrontPanelView;
  onView: (view: FrontPanelView) => void;
}
interface SampleProps {
  module: ModuleId;
  range: SampleRange;
  /** The point under the pointer; none, the last. */
  point: number | null;
  today: string;
  onRange: (range: SampleRange) => void;
  onPoint: (point: number | null) => void;
}
interface PlanProps {
  choice: HowToChoice;
  onAdd: (add: keyof HowToChoice) => void;
  onJoin: () => void;
}
export type FrontSoftwareViewProps = PanelProps & SampleProps & PlanProps & {
  onModule: (module: ModuleId) => void;
  /** The panel itself, which the page brings into view. */
  panel?: Ref<HTMLDivElement>;
};

function SampleCard({ module, range, point, today, onRange, onPoint }: SampleProps) {
  const { figure, amount, change, chart, line, area, dot, marks, foot } = sampleView(module, range, today, point);
  const read = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onPoint(samplePointAt(range, (event.clientX - box.left) / box.width));
  };
  return (
    <div>
      <div className="fp-card__top">
        <FrontBrand />
        <span className="fp-card__tag">{FRONT_SOFTWARE.tag}</span>
      </div>
      <div className="fp-sample">
        <div className="fp-sample__row">
          <span className="fp-sample__what">{figure}</span>
          <div className="fp-range" role="group" aria-label={FRONT_SOFTWARE.ranges}>
            {SAMPLE_RANGES.map((held) => <button key={held} type="button" aria-pressed={held === range} onClick={() => onRange(held)}>{held}</button>)}
          </div>
        </div>
        <div className="fp-sample__sum"><strong>{amount}</strong><span>{change}</span></div>
        <svg className="fp-chart" viewBox={`0 0 ${SAMPLE_CHART.width} ${SAMPLE_CHART.height}`} preserveAspectRatio="none" role="img" aria-label={chart} onPointerMove={read} onPointerLeave={() => onPoint(null)}>
          <defs>
            <linearGradient id={FADE} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={GREEN} stopOpacity=".19" />
              <stop offset="1" stopColor={GREEN} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={GRID} stroke="#e6e9ed" vectorEffect="non-scaling-stroke" />
          <path d={area} fill={`url(#${FADE})`} />
          <path d={line} fill="none" stroke={GREEN} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {/* The dot is two round-capped strokes of no length: the chart stretches with its box, and a circle would turn oval on a phone. */}
          <path d={dot} stroke={GREEN} strokeOpacity=".16" strokeWidth="18" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={dot} stroke={GREEN} strokeWidth="10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="fp-months">{marks.map((mark, i) => <span key={i}>{mark}</span>)}</div>
        <div className="fp-sample__foot"><span>{foot.words}</span><strong>{foot.amount}</strong></div>
      </div>
    </div>
  );
}

/** A module's tools, unfolded or not. */
function Tools({ module, open }: { module: FrontModule; open: boolean }) {
  return (
    <div className={open ? 'fp-grow fp-open' : 'fp-grow'}>
      <div><ul className="fp-tools">{module.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul></div>
    </div>
  );
}

function BuildRow({ held, choice, onAdd }: { held: FrontModule } & Pick<PlanProps, 'choice' | 'onAdd'>) {
  const { module, name, line } = held;
  const added = isIn(module, choice);
  const row: ReactNode = (
    <>
      <span><span className="fp-mod__name">{name}</span><span className="fp-mod__line">{line}</span></span>
      <FrontSign ticked={added} />
    </>
  );
  return (
    <div className={added ? 'fp-mod fp-in' : 'fp-mod'} data-module={module}>
      {module === 'personal'
        ? <div className="fp-mod__row">{row}</div>
        : <button className="fp-mod__row" type="button" aria-pressed={added} onClick={() => onAdd(ADDS[module])}>{row}</button>}
      <Tools module={held} open={added} />
    </div>
  );
}

function CompareRow({ held, choice, onAdd }: { held: FrontModule } & Pick<PlanProps, 'choice' | 'onAdd'>) {
  const { module, name } = held;
  return (
    <div className="fp-mod" data-module={module}>
      <div className="fp-mod__row">
        <span className="fp-mod__name">{name}</span>
        {module === 'personal'
          ? <span className="fp-mod__in">{FRONT_SOFTWARE.included}</span>
          : <button className="fp-mod__add" type="button" onClick={() => onAdd(ADDS[module])}>{isIn(module, choice) ? FRONT_SOFTWARE.remove(name) : FRONT_SOFTWARE.add(name)}</button>}
      </div>
      <Tools module={held} open />
    </div>
  );
}

function PlanCard({ view, onView, choice, onAdd, onJoin }: PanelProps & PlanProps) {
  const { name, price, button } = frontPlan(choice);
  const Row = view === 'compare' ? CompareRow : BuildRow;
  return (
    <div className="fp-plan">
      <div className="fp-card__top">
        <FrontBrand />
        <button className="fp-shut" type="button" aria-label={FRONT_SOFTWARE.back} onClick={() => onView('sample')}>
          <svg viewBox="0 0 13 13" aria-hidden="true"><path d={CROSS} /></svg>
        </button>
      </div>
      <div className="fp-tabs">
        <button type="button" aria-pressed={view === 'build'} onClick={() => onView('build')}>{FRONT_SOFTWARE.buildTab}</button>
        <button type="button" aria-pressed={view === 'compare'} onClick={() => onView('compare')}>{FRONT_SOFTWARE.compareTab}</button>
      </div>
      <div className="fp-plan__list">
        {FRONT_MODULES.map((held) => <Row key={held.module} held={held} choice={choice} onAdd={onAdd} />)}
      </div>
      <div className="fp-plan__foot">
        <div aria-live="polite"><strong>{name}</strong><span>{price}</span></div>
        <button className="fp-btn" type="button" onClick={onJoin}>{button}</button>
      </div>
    </div>
  );
}

export function FrontSoftwareView({ view, onView, module, onModule, panel, choice, onAdd, onJoin, ...sample }: FrontSoftwareViewProps) {
  return (
    <section id="modules" className="fp-soft" aria-label={FRONT_SOFTWARE.name}>
      <div className="fp-wrap fp-soft__in">
        <div className="fp-soft__say">
          <h2 className="fp-h2">{FRONT_SOFTWARE.name}</h2>
          <p className="fp-lede">{FRONT_SOFTWARE.lede}</p>
          <div className="fp-tabs" role="group" aria-label={FRONT_SOFTWARE.samples}>
            {FRONT_MODULES.map((held) => <button key={held.module} type="button" aria-pressed={held.module === module} onClick={() => onModule(held.module)}>{held.name}</button>)}
          </div>
          <p className="fp-soft__what">{FRONT_SOFTWARE.what}</p>
          <div className="fp-acts">
            <button className="fp-btn" type="button" onClick={() => onView('build')}>{FRONT_SOFTWARE.build}</button>
            <button className="fp-link" type="button" onClick={() => onView('compare')}>{FRONT_SOFTWARE.compare}</button>
          </div>
        </div>
        <div className="fp-panel" ref={panel}>
          <div className="fp-card">
            {view === 'sample' ? <SampleCard module={module} {...sample} /> : <PlanCard view={view} onView={onView} choice={choice} onAdd={onAdd} onJoin={onJoin} />}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function FrontSoftware({ view, onView, panel, today, onRequireAuth }: PanelProps & { panel?: Ref<HTMLDivElement>; today: string; onRequireAuth: () => void }) {
  const [module, setModule] = useState<ModuleId>('personal');
  const [range, setRange] = useState<SampleRange>('6M');
  const [point, setPoint] = useState<number | null>(null);
  const [choice, setChoice] = useState<HowToChoice>({ business: false, trade: false });
  return (
    <FrontSoftwareView
      view={view}
      onView={onView}
      panel={panel}
      module={module}
      onModule={(picked) => { setModule(picked); onView('sample'); }}
      range={range}
      onRange={(picked) => { setRange(picked); setPoint(null); }}
      point={point}
      onPoint={setPoint}
      today={today}
      choice={choice}
      onAdd={(add) => setChoice((was) => ({ ...was, [add]: !was[add] }))}
      onJoin={onRequireAuth}
    />
  );
}
