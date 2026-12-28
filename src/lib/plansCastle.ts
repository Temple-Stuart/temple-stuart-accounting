/**
 * PLANS-CASTLE-01 (Alex, screen grabs, 2026-12-28) — THE WORDS AND THE COUNTS OF THE HOME PAGE'S FINANCIAL SOFTWARE SECTION, which
 * stands under the castle hero. The section's short view (HowToShortView, src/components/landing/HowToSection.tsx) draws from
 * plansCastleView, below, and types no word of its own. The spec is design-refs/plans-castle-01/Section-Reference.html, with its
 * README beside it: the README's table of strings names each word's home, and every word it calls new is typed once, in this file.
 *
 * READ, NOT TYPED — through planMapView (src/lib/howTo.ts), so this view and the whole view on /financial-software cannot disagree:
 * the three names (the first part of the plans' names, and what each switch adds, without its plus); a plan's name in its parts;
 * the tag a plan wears while it is yours; a count with the sheet's total; the price slot's words and its button's; the first
 * toggle's words; the tools' heading; the six families with their tools; the two states a tool can be in. The pillar's name and
 * the label of the choices' group are read by the view from their own leaves.
 *
 * COUNTED, NEVER TYPED: a choice's count is the number of the sheet's tools under its module; a plan's, the number under the
 * modules it holds; the total, the sheet's. Each follows the sheet it is handed. In your plan every plan says its count with the
 * total, the plan that holds every tool too, where the whole view says the band's own words.
 *
 * REFUSED BY NAME, never passed through: a part of a plan's name that does not open with a plus has no name to give a choice;
 * choices that pick no one plan have no plan to draw; price slots that say different words cannot be the one line beside the
 * cards. Each throws a PlansCastleError that says which, and no value stands in for the one that is missing.
 *
 * PURE, NO DIRECTIVE: it imports the how-to's leaf, and types from the plans' leaf and the sheet's, and nothing else — no React,
 * no tool status, no price. A client component, a server component and a test read the same words.
 */

import { COMPARE_PLANS_TOGGLE_WORDS, PLAN_MARKS, YOUR_PLAN, allToolsWords, planMapView, toolCountWords, type HowToChoice, type MapSwitch, type NamePart, type PlanMapView } from './howTo';
import type { ModuleId, PlanId } from './offer/plans';
import type { ToolName } from './problemSheet';

// ── THE WORDS, each typed once ───────────────────────────────────────────────

/** The one line under the section's name. */
export const PLANS_CASTLE_LEDE = 'Every plan includes Personal. Add Business, Trading, or both.';
/** The heading over the four plans, while the first toggle is open. */
export const COMPARE_PLANS_HEADING = 'Compare plans';
/** A card's button, on every plan but yours. */
export const CHOOSE_PLAN = 'Choose plan';

/** Personal's pill: how many tools every plan holds. It takes no press. */
export function toolsIncludedWords(n: number): string {
  return `${n} tools included`;
}
/** An add's pill while its choice is out: what a press brings. */
export function addToolsWords(n: number): string {
  return `Add ${n} tools`;
}
/** An add's pill while its choice is in: what a press takes away. */
export function removeToolsWords(n: number): string {
  return `Remove ${n} tools`;
}
/** The second toggle's words, over the sheet's total. */
export function viewAllToolsWords(total: number): string {
  return `View all ${total} tools`;
}
/** A card's count: how many tools its plan holds. */
export function cardCountWords(n: number): string {
  return `${n} tools`;
}
/** The count beside the tools' heading: how many of them your plan holds. */
export function includedWords(n: number): string {
  return `${n} included`;
}

/** The one size the three drawings share, in their files: each is 432 by 260. */
export const PLANS_ART_SIZE = { width: 432, height: 260 } as const;

/** A choice's one line and its drawing's path under public, by the module it stands for. */
const CHOICE_WORDS: Readonly<Record<ModuleId, { line: string; art: string }>> = {
  personal: { line: 'Banking, budgets and travel', art: '/brand/plans-personal.webp' },
  business: { line: 'Invoices, payroll and contracts', art: '/brand/plans-business.webp' },
  trading: { line: 'Brokerage and trade log', art: '/brand/plans-trading.webp' },
};

/** The fixed id each add's name carries: its pill is described by it. Typed, never generated. */
const RUN_NAME_ID: Readonly<Record<MapSwitch['module'], string>> = {
  business: 'fs-run-business',
  trading: 'fs-run-trading',
};

/** Two lines that two plans share: each typed once, here, and read by both. */
const TRACE_LINE = 'Trace each entry to its source';
const IN_SYNC_LINE = 'Keep your books and trade log in sync';

/** A plan's three lines in your plan, its one sentence on its card, and the fixed id its card's name carries. */
const PLAN_WORDS: Readonly<Record<PlanId, { points: readonly [string, string, string]; sentence: string; cardId: string }>> = {
  personal: {
    points: ['See all your accounts together', 'Plan your days and what they cost', 'Keep bookings and receipts together'],
    sentence: 'Track spending, build a budget and plan your trips.',
    cardId: 'fs-card-personal',
  },
  business: {
    points: ['Track personal and business spending', 'Send invoices and manage payroll', 'Match payments to your books'],
    sentence: 'Add invoicing, contracts and payroll to your personal tools.',
    cardId: 'fs-card-business',
  },
  trading: {
    points: ['See cash and positions together', TRACE_LINE, IN_SYNC_LINE],
    sentence: 'Add brokerage accounts and a trade log to your personal tools.',
    cardId: 'fs-card-trading',
  },
  everything: {
    points: ['See cash, invoices and positions together', TRACE_LINE, IN_SYNC_LINE],
    sentence: 'Manage personal finances, business books and trades together.',
    cardId: 'fs-card-everything',
  },
};

/** The one tool this section spells out, and its label here. The sheet's name stays in the data and on every other page. */
const SPELLED_OUT: ToolName = 'Ent Filings';
const SPELLED_OUT_LABEL = 'Entity Filings';
/** A tool's label in this section: the sheet's own name, but for the one it spells out. */
function toolLabel(name: ToolName): string {
  return name === SPELLED_OUT ? SPELLED_OUT_LABEL : name;
}

// ── THE REFUSALS ─────────────────────────────────────────────────────────────

/** What this leaf throws when it is handed something it will not draw. */
export class PlansCastleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlansCastleError';
  }
}

/** How each later part of a plan's name opens: a plus, then a space. */
const PLUS = '+ ';
/** The name a switch gives its choice: the part it adds, without its plus. A part that opens with no plus is refused. */
function addedName(adds: MapSwitch): string {
  if (!adds.words.startsWith(PLUS)) {
    throw new PlansCastleError(`plansCastle: the part '${adds.words}', which ${adds.module} adds to a plan's name, does not open with a plus — a choice's name is that part without its plus, and nothing stands in for it`);
  }
  return adds.words.slice(PLUS.length);
}

// ── THE VIEW ─────────────────────────────────────────────────────────────────

/** A drawing: its path under public, and its size in its file. */
export interface CastleArt {
  src: string;
  width: number;
  height: number;
}
/** One of the three you can run: its module, name, line, drawing and count, whether it is in, and what its pill says now. */
export interface CastleChoice {
  module: ModuleId;
  name: string;
  line: string;
  art: CastleArt;
  /** How many of the sheet's tools stand under its module. */
  count: number;
  /** Is it in your plan? Personal always is. */
  on: boolean;
  pill: string;
}
/** One of the two you can add: a choice with a switch, and the fixed id its name carries. */
export interface CastleAdd extends CastleChoice {
  module: MapSwitch['module'];
  nameId: string;
}
/** A plan, as your plan and its card draw it. */
export interface CastlePlan {
  id: PlanId;
  /** Its name whole, as its card says it; and in its parts, as your plan draws it, one span a part. */
  name: string;
  parts: readonly NamePart[];
  /** Which switches pick it: Business on or off, Trading on or off. */
  run: HowToChoice;
  /** Its count three ways: on its card, in your plan, beside the tools' heading. */
  cardCount: string;
  yoursCount: string;
  toolsCount: string;
  /** Its three lines in your plan, and its one sentence on its card. */
  points: readonly string[];
  sentence: string;
  /** Its price slot's words and its button's, as planMapView hands them. */
  price: string;
  cta: string;
  /** Is it the plan the switches pick? */
  picked: boolean;
  /** The fixed id its card's name carries. */
  cardId: string;
}
/** A tool: the sheet's name, this section's label, its module, whether your plan holds it, and that state in words. */
export interface CastleTool {
  name: ToolName;
  label: string;
  module: ModuleId;
  held: boolean;
  state: string;
}
export interface CastleFamily {
  name: string;
  tools: readonly CastleTool[];
}
/** Everything the short view draws, and nothing else. */
export interface PlansCastleView {
  /** The one line under the section's name. */
  lede: string;
  /** Personal, which every plan holds; then Business and Trading, in that order. */
  personal: CastleChoice;
  adds: readonly CastleAdd[];
  /** The four plans, in the plans' own order; and the one that is yours. */
  plans: readonly CastlePlan[];
  yours: CastlePlan;
  /** The six families, each tool in or out of your plan. */
  families: readonly CastleFamily[];
  /** The two toggles' words, and the heading of the part each opens. */
  toggles: { plans: string; tools: string };
  headings: { plans: string; tools: string };
  /** The tag over your plan's name and at the foot of its card; and every other card's button. */
  yourPlan: string;
  choosePlan: string;
  /** The one line beside the cards' heading: the price slot's words, which every plan shares. */
  priceLine: string;
}

/**
 * The castle view over a map view: everything above, from what planMapView hands. The three refusals stand here and in addedName.
 * It is exported beside plansCastleView so that each refusal can be met by a test: planMapView itself hands every plan the same
 * price slot and always one picked plan, so two of the three cannot be reached through its arguments.
 */
export function plansCastleOver(map: PlanMapView): PlansCastleView {
  const tools = map.families.flatMap((family) => family.tools);
  const total = tools.length;
  const under = (modules: readonly ModuleId[]): number => tools.filter((tool) => modules.includes(tool.module)).length;

  const plans = [...map.cards, map.band].map((plan): CastlePlan => {
    const modules = plan.parts.map((part) => part.module);
    const count = under(modules);
    const words = PLAN_WORDS[plan.id];
    return {
      id: plan.id,
      name: plan.parts.map((part) => part.words).join(' '),
      parts: plan.parts,
      run: { business: modules.includes('business'), trade: modules.includes('trading') },
      cardCount: cardCountWords(count),
      yoursCount: toolCountWords(count, total),
      toolsCount: includedWords(count),
      points: words.points,
      sentence: words.sentence,
      price: plan.price,
      cta: plan.cta,
      picked: plan.picked,
      cardId: words.cardId,
    };
  });

  const picked = plans.filter((plan) => plan.picked);
  const yours = picked[0];
  if (picked.length !== 1 || yours === undefined) {
    throw new PlansCastleError(`plansCastle: what you run picks ${picked.length} of the ${plans.length} plans [${picked.map((plan) => plan.id).join(', ')}] — exactly one of them is your plan, and nothing stands in for it`);
  }
  if (plans.some((plan) => plan.price !== yours.price)) {
    throw new PlansCastleError(`plansCastle: the plans' price slots say different words (${plans.map((plan) => `${plan.id}: ${plan.price}`).join('; ')}) — the line beside the cards is one line, and no one of them stands in for the rest`);
  }

  const choice = (module: ModuleId, name: string, on: boolean): CastleChoice => {
    const count = under([module]);
    const words = CHOICE_WORDS[module];
    return { module, name, line: words.line, art: { src: words.art, ...PLANS_ART_SIZE }, count, on, pill: toolsIncludedWords(count) };
  };

  return {
    lede: PLANS_CASTLE_LEDE,
    personal: choice(map.base.module, map.base.words, true),
    adds: map.switches.map((adds): CastleAdd => {
      const base = choice(adds.module, addedName(adds), adds.pressed);
      return { ...base, module: adds.module, pill: adds.pressed ? removeToolsWords(base.count) : addToolsWords(base.count), nameId: RUN_NAME_ID[adds.module] };
    }),
    plans,
    yours,
    families: map.families.map((family) => ({
      name: family.name,
      tools: family.tools.map((tool): CastleTool => ({
        name: tool.name,
        label: toolLabel(tool.name),
        module: tool.module,
        held: tool.lit,
        state: tool.lit ? PLAN_MARKS.inPlan.label : PLAN_MARKS.notInPlan.label,
      })),
    })),
    toggles: { plans: COMPARE_PLANS_TOGGLE_WORDS, tools: viewAllToolsWords(total) },
    headings: { plans: COMPARE_PLANS_HEADING, tools: allToolsWords(total) },
    yourPlan: YOUR_PLAN,
    choosePlan: CHOOSE_PLAN,
    priceLine: yours.price,
  };
}

/**
 * Everything the home page's Financial Software section draws for what you run. It takes planMapView's two arguments as they are
 * and hands the second on untouched, so a test can count a shorter sheet through it.
 */
export function plansCastleView(choice: HowToChoice, opts?: Parameters<typeof planMapView>[1]): PlansCastleView {
  return plansCastleOver(planMapView(choice, opts));
}
