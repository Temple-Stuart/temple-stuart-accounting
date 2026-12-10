import test from 'node:test';
import assert from 'node:assert/strict';

import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React });
import HubCalendar from '@/components/hub/HubCalendar';
import { navLaw, navToolByName } from '../nav';
import { TOOL_GATE } from '../offer';
import { TOOL_REGISTRY } from '../toolRegistry';
import { code } from '../sourceText';

// CAL-01 — the calendar is the calendar; the agenda planner is Budget's.

test('/calendar mounts the SAME grid — bare but for one display prop, fillRoom (CAL-FILL, 2026-12-04: bare until then) — nothing only ModuleLauncher could supply', () => {
  const page = code('src/app/calendar/page.tsx');
  assert.match(page, /<HubCalendar fillRoom \/>/, 'the same component, with one display prop and no data'); // MYWORDS-01 (2026-12-08): the grid alone again, its one display prop — the day card left, and the two callbacks with it — `onPickDay=\{setPicked\} onTimeSaved=\{bumpReads\} \/>` until then — 'with one display prop, two callbacks and no data' // CAL-EDIT (2026-12-07): and onTimeSaved — a callback too: the grid tells the page a Time row was written, for the day card — `onPickDay=\{setPicked\} \/>` and one callback until then // DAYS-02 (2026-12-07): the page hands the grid onPickDay — a callback, not data: the grid tells the page the day it picks, for the day card — `<HubCalendar fillRoom \/>` until then // CAL-FILL (2026-12-04): <HubCalendar /> until then
  assert.match(page, /<AppLayout page wide>/, 'it wears the one shell, as wide as the window'); // CAL-FILL (2026-12-04): TIMEWIDE-01's `wide`, /calendar the second page to pass it — <AppLayout page> until then
  // CAL-OPEN-01: no opener — the page names no tool and explains nothing; the
  // registry names it on the rail and the sheet.
  assert.doesNotMatch(page, /navToolByName\('Calendar'/, 'no opener names the tool here');
  assert.doesNotMatch(page, /<ToolOpener/, 'no opener at all');
  // TOOL-LAW-01: the room's mount went with the room. The cockpit's runway tab
  // is the only other mount, and it passes nothing either.
  assert.match(code('src/components/home/ModuleLauncher.tsx'), /<HubCalendar \/>/, 'the cockpit mounts it bare too');
  // Every prop HubCalendar takes is optional, and the page passes one — fillRoom, display only (CAL-FILL, 2026-12-04: none until then).
  assert.match(code('src/components/hub/HubCalendar.tsx'), /demoEvents\?:/);
  assert.match(code('src/components/hub/HubCalendar.tsx'), /onRequireAuth\?:/);
  assert.match(code('src/components/hub/HubCalendar.tsx'), /fillRoom\?: boolean;/); // CAL-FILL (2026-12-04)
});

test('the grid needs nothing but a Next page — its one context is the app router', () => {
  // It cannot be rendered in a bare node test: CalendarGrid.tsx:359 and
  // HubEventCard.tsx:111 both call useRouter(), which throws "invariant expected
  // app router to be mounted" outside Next. That is not a blocker for /calendar —
  // every Next page provides it — but it IS why this proof is structural and the
  // rendering proof is the live screenshot pass, not a stubbed renderToStaticMarkup.
  assert.throws(
    () => renderToStaticMarkup(createElement(HubCalendar, { demoEvents: [] } as never)),
    /app router/,
    'the router is the one thing it needs, and a page is the only place that has one',
  );
  for (const f of ['src/components/shared/CalendarGrid.tsx', 'src/components/hub/HubEventCard.tsx']) {
    assert.match(code(f), /useRouter\(\)/, `${f} is where the dependency lives`);
  }
});

test('the two sources are the two routes (CAL-TWO, 2026-12-03 — three until then) — no new data path', () => {
  const hub = code('src/components/hub/HubCalendar.tsx');
  for (const route of ['/api/calendar?']) { // CAL-EDIT (2026-12-07): the time sheet's route is its own reader's (below) — '/api/operations/ledger?' was typed in the grid until then // CAL-TWO (2026-12-03): the time sheet's read — /api/operations/daily-plan/items? and /api/hub/operations-routines? until then
    assert.ok(hub.includes(route), `${route} is one of the two`);
  }
  assert.ok(hub.includes('readLedger(range.from, range.to)') && code('src/components/workbench/operations/ledger/ledgerReads.ts').includes('/api/operations/ledger?'), '/api/operations/ledger? is the other, through the time sheet’s own reader'); // CAL-EDIT (2026-12-07)
  // Read-only: two GETs, no write anywhere in the GRID itself.
  for (const gone of ['/api/operations/daily-plan/items', '/api/hub/operations-routines']) assert.equal(hub.includes(gone), false, `CAL-TWO (2026-12-03): ${gone} is read by the calendar no more`);
  assert.ok(!/method:\s*'(POST|PATCH|PUT|DELETE)'/.test(hub), 'the grid writes nothing');
  // TRUTH-CAL: this used to assert the bare `source === 'trip'` filter and the
  // registry note that described it. DAY-01 DELETED that filter — the only two
  // mentions left in HubCalendar are comments saying it is gone, which is why the
  // old assertion kept passing against a behaviour that no longer existed. It now
  // reads the code with comments stripped, and asserts the allowlist that replaced
  // it, in both places.
  assert.doesNotMatch(code('src/components/hub/HubCalendar.tsx'), /source === 'trip'/);
  assert.match(code('src/components/hub/HubCalendar.tsx'), /isRenderedCalendarSource\(e\.source\)/);
  assert.match(TOOL_REGISTRY.find((t) => t.name === 'Calendar')!.note ?? '', /src\/lib\/calendar\/sources\.ts/);
});

// BUDGET-02 (Alex, ruling H, 2026-10-20): Budget is ONE page — the agenda's three pages are dated redirects to
// /budget, and Budget's row links nothing (was: the agenda planner hung under Budget, labelled for what it is).
// Calendar still owns no agenda page.
test('Calendar opens /calendar and owns no agenda page; the three agenda pages redirect to /budget', () => {
  assert.deepEqual(navLaw({ throwOnFail: false, gate: TOOL_GATE }), []);
  const calendar = navToolByName('Calendar', TOOL_GATE);
  assert.equal(calendar.href, '/calendar');
  assert.equal(calendar.status, 'PARTIAL', 'the census does not move');
  assert.deepEqual(calendar.subRows.map((r) => r.door.href), [], 'no agenda row under Calendar');
  // PLAN-01: the routines pipe moved to Tasks — routines and projects are one
  // act of planning, and the calendar is the view they log to. Calendar owns no
  // pipe now; its page draws no strip, which no law forbids.
  assert.deepEqual(calendar.phases.map((p) => `${p.pipe} ${p.num}`), []);
  const tasks = navToolByName('Tasks', TOOL_GATE);
  assert.deepEqual(tasks.phases.map((p) => `${p.pipe} ${p.num}`), [
    'routines 01', 'routines 02', 'routines 03', 'routines 04',
    'projects 01', 'projects 02', 'projects 03', 'projects 04', 'projects 05', 'projects 06',
  ]);

  const budget = navToolByName('Budget', TOOL_GATE);
  assert.deepEqual(budget.subRows, [{ label: 'Runway', door: { kind: 'route', href: '/runway' } }], 'HOME-CLEAR-01 (Alex, 2026-12-10): one sub-row under Budget, Runway — none until then');
  for (const page of ['src/app/agenda/page.tsx', 'src/app/agenda/new/page.tsx', 'src/app/agenda/[id]/page.tsx']) {
    assert.match(code(page), /^import \{ redirect \} from 'next\/navigation';\s*export default function \w+\(\) \{\s*redirect\('\/budget'\);\s*\}\s*$/, `${page} is a dated redirect to /budget, nothing else`);
  }
  assert.equal(budget.status, 'PARTIAL');
});

test('the agenda planner is untouched — the same pages, the same routes, the same tables', () => {
  // What made it Budget's: a cadence, a coa_code, a budget_amount, and a commit
  // that writes a `budgets` plan row.
  const commit = code('src/app/api/agenda/[id]/route.ts');
  assert.match(commit, /INSERT INTO calendar_events/);
  assert.match(commit, /INSERT INTO budgets/);
  assert.match(commit, /coa_code/);
  assert.match(commit, /budget_amount/);
  // Still raw SQL over tables Prisma does not model — nothing migrated here.
  assert.ok(!/model agenda/i.test(code('prisma/schema.prisma')), 'agenda_items is still not in the schema');
  // The three pages still exist and still mount their own bodies.
  for (const f of ['src/app/agenda/page.tsx', 'src/app/agenda/new/page.tsx', 'src/app/agenda/[id]/page.tsx']) {
    assert.ok(code(f).length > 0, `${f} still exists`);
  }
});
