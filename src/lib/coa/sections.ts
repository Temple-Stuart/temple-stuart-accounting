import { FAMILIES, FAMILY_RULES, letterFor, type EntityLetter, type Family } from './scheme';

/**
 * ADD-01 (Alex, 2026-11-30 — "there should be Personal Expenses, Personal Travel, Business, Business Travel, Trading" · "I don't wanna have to
 * type out a # … the system should take care of that based on what section I choose") — THE CHART'S SECTIONS, in ONE place.
 *
 * A book's chart stands in sections. Every lettered book (scheme.ts letterFor) has the four family sections — Assets, Liabilities, Equity,
 * Revenue, each holding and drawing from its family's range (scheme.ts FAMILY_RULES) — and then its expense sections:
 *
 *   P  Personal Expenses — holds 5000–6999 and 8000–8999, new numbers from 8000–8999
 *      Personal Travel   — holds 7000–7999 and 9000–9999, new numbers from 9000–9999
 *   B  Business          — holds 5000–8999, new numbers from 6000–8999
 *      Business Travel   — holds 9000–9999, new numbers from 9000–9999
 *   T  Trading           — holds 5000–9999, new numbers from 6000–9999
 *
 * A book the scheme does not letter has the five families as its sections, Expenses holding and drawing from 5000–9999. Every code 1000–9999
 * of a book sits in exactly ONE of its sections (add01.test.ts proves it, code by code) — sectionOf reads where a code sits, and nothing else
 * does. An account added to a section takes the section's family and the number nextCode gives: the lowest ten above the highest number the
 * section holds in its "new numbers from" range — retired accounts count, nothing is reused, no gap is filled. EXPENSE_BLOCKS (scheme.ts) stays
 * as the seeds' evidence; it is no gate and no section.
 *
 * Client-safe: no prisma, no server-only import (the add forms read it).
 */

/** A run of four-digit codes, both ends held. */
export interface CodeRange {
  readonly from: number;
  readonly to: number;
}

/** One section of a book's chart. */
export interface Section {
  /** What the add route's body names (POST /api/chart-of-accounts { section }). */
  readonly key: string;
  readonly label: string;
  /** The family an account added to it takes. */
  readonly family: Family;
  /** Every code it holds, in order. */
  readonly holds: readonly CodeRange[];
  /** The range its new numbers are drawn from. */
  readonly newFrom: CodeRange;
}

const familyRange = (family: Family): CodeRange => ({ from: FAMILY_RULES[family].from, to: FAMILY_RULES[family].to });
const familySection = (family: Family): Section => ({ key: family, label: FAMILY_RULES[family].label, family, holds: [familyRange(family)], newFrom: familyRange(family) });

/** Each lettered book's expense sections, in order (Alex's words for their labels). */
const EXPENSE_SECTIONS: Readonly<Record<EntityLetter, readonly Section[]>> = {
  P: [
    { key: 'personal_expenses', label: 'Personal Expenses', family: 'expense', holds: [{ from: 5000, to: 6999 }, { from: 8000, to: 8999 }], newFrom: { from: 8000, to: 8999 } },
    { key: 'personal_travel', label: 'Personal Travel', family: 'expense', holds: [{ from: 7000, to: 7999 }, { from: 9000, to: 9999 }], newFrom: { from: 9000, to: 9999 } },
  ],
  B: [
    { key: 'business', label: 'Business', family: 'expense', holds: [{ from: 5000, to: 8999 }], newFrom: { from: 6000, to: 8999 } },
    { key: 'business_travel', label: 'Business Travel', family: 'expense', holds: [{ from: 9000, to: 9999 }], newFrom: { from: 9000, to: 9999 } },
  ],
  T: [
    { key: 'trading', label: 'Trading', family: 'expense', holds: [{ from: 5000, to: 9999 }], newFrom: { from: 6000, to: 9999 } },
  ],
};

/** The book's sections: the families first, in FAMILIES order, then its expense sections — a book the scheme does not letter has Expenses whole. */
export function sectionsFor(entityType: string | null | undefined): readonly Section[] {
  const letter = letterFor(entityType);
  const families = FAMILIES.filter((f) => f !== 'expense').map(familySection);
  return [...families, ...(letter === null ? [familySection('expense')] : EXPENSE_SECTIONS[letter])];
}

const FOUR_DIGITS = /^[1-9][0-9]{3}$/;

/** The ONE section of a book that holds a code — its four digits, read (reportInputs.ts readChartCode) before it is placed. */
export function sectionOf(entityType: string | null | undefined, digits: string): Section {
  if (!FOUR_DIGITS.test(digits)) throw new Error(`sections: ${JSON.stringify(digits)} is not four digits from 1000 to 9999 — a saved code is read before it is placed`);
  const n = Number(digits);
  const holding = sectionsFor(entityType).filter((s) => s.holds.some((r) => n >= r.from && n <= r.to));
  if (holding.length !== 1) throw new Error(`sections: ${digits} sits in ${holding.length} sections of a ${entityType ?? 'unknown'} book — every code sits in exactly one`);
  return holding[0];
}

/**
 * A book's accounts as they stand in its sections, in the sections' order — each placed by sectionOf over its code's four digits (`digitsOf`:
 * the code read by the one reader, reportInputs.ts readChartCode, or null when it cannot be read). An account whose code was not read stands
 * apart, never in a section it does not sit in. Each section keeps the accounts' own order, and a section holding none is listed empty — the
 * Chart of accounts page's bands and the pick list's groups (CoaSelect.tsx) both read this, so a code's place is read in one place.
 */
export function standInSections<T>(entityType: string | null | undefined, accounts: readonly T[], digitsOf: (account: T) => string | null): { readonly sections: readonly { readonly section: Section; readonly accounts: readonly T[] }[]; readonly apart: readonly T[] } {
  const read = accounts.map((account) => ({ account, digits: digitsOf(account) }));
  const placed = read.flatMap((r) => (r.digits === null ? [] : [{ account: r.account, section: sectionOf(entityType, r.digits) }]));
  return {
    sections: sectionsFor(entityType).map((section) => ({ section, accounts: placed.filter((p) => p.section.key === section.key).map((p) => p.account) })),
    apart: read.filter((r) => r.digits === null).map((r) => r.account),
  };
}

/** A section the book holds no account in, as its band says it. */
export const NO_ACCOUNTS_WORDS = 'no accounts yet';
/** An expense account whose code reads into a section of another family (the add and the rename refuse one; an older row may hold one) — said on its row. */
export const notExpenseSectionWords = (saved: string, label: string): string => `code ${saved} sits in ${label}, not an expense section — fix it on the chart first`;

/** The section's numbers in words, its book's letter before each — the add forms' line and the chart's band: `Trading · T-5000–T-9999`. */
export function sectionLine(entityType: string | null | undefined, section: Section): string {
  const letter = letterFor(entityType);
  const prefix = letter === null ? '' : `${letter}-`;
  return `${section.label} · ${section.holds.map((r) => `${prefix}${r.from}–${prefix}${r.to}`).join(', ')}`;
}

/** No number left in the section's "new numbers from" range above its highest — the add refused, nothing reused, no gap filled. */
export const noNumberLeftWords = (label: string, highest: string): string => `${label} has no number left above ${highest} — renumber or retire one first`;

/**
 * The number an account added to `section` takes: the lowest multiple of ten above the highest code the book holds inside the section's
 * newFrom — or newFrom's first code when it holds none there. Past newFrom's end it is refused by name (noNumberLeftWords). `heldDigits` is
 * every code of the book, retired ones too, each read to its four digits; one that is not four digits is the caller's error, by name.
 */
export function nextCode(section: Section, heldDigits: readonly string[]): { readonly ok: true; readonly code: string } | { readonly ok: false; readonly words: string } {
  let highest: number | null = null;
  for (const digits of heldDigits) {
    if (!FOUR_DIGITS.test(digits)) throw new Error(`sections: the held code ${JSON.stringify(digits)} is not four digits — every saved code is read (reportInputs.ts readChartCode) before it is counted`);
    const n = Number(digits);
    if (n >= section.newFrom.from && n <= section.newFrom.to && (highest === null || n > highest)) highest = n;
  }
  if (highest === null) return { ok: true, code: String(section.newFrom.from) };
  const next = (Math.floor(highest / 10) + 1) * 10;
  if (next > section.newFrom.to) return { ok: false, words: noNumberLeftWords(section.label, String(highest)) };
  return { ok: true, code: String(next) };
}

// ── THE ADD ROUTE'S WORDS (POST /api/chart-of-accounts) ─────────────────────

/** A body naming code, family or accountType. */
export const FROM_SECTION_WORDS = 'the number and the family come from the section — send section and name';
/** A body that is not JSON. */
export const NOT_JSON_WORDS = 'the body is not JSON';
/** A section the book does not have — the book's own, by key. */
export const notSectionWords = (sent: string, sections: readonly Section[]): string => `${sent} is not a section of this book — its sections: ${sections.map((s) => s.key).join(', ')}`;
/** A saved code of the book the one reader cannot read. */
export const unreadableCodeWords = (saved: string): string => `code ${saved} in this book cannot be read — fix it on the chart first`;
/** The insert collided on the chart's unique key — another add took the number between the read and the write. */
export const justTakenWords = (rendered: string): string => `${rendered} was just taken — add again`;
/** The add's answer, said on the form that sent it. */
export const addedWords = (rendered: string, name: string, label: string): string => `${rendered} ${name} added to ${label}`;
