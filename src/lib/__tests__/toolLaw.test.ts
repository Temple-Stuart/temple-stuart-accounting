import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PIPE_PHASES } from '../pipePhases';
import { THE_SORT, navRows, navToolByName } from '../nav';
import { TOOL_GATE } from '../offer';
import { code, comments } from '../sourceText';

// TOOL-LAW-01 — one tool, one page, its own pipe.

/** Every .ts/.tsx file under a directory, as repo-relative paths (TIME-02: the content pipe is drawn nowhere). */
function tsFiles(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(join(process.cwd(), rel)).isDirectory()) return tsFiles(rel);
    return /\.(ts|tsx)$/.test(name) ? [rel] : [];
  });
}


test('THE WORK is three tools on three pages — the room is gone', () => {
  assert.equal(navToolByName('Calendar', TOOL_GATE).href, '/calendar');
  assert.equal(navToolByName('Tasks', TOOL_GATE).href, '/tasks');
  assert.equal(navToolByName('Time', TOOL_GATE).href, '/time');
  // No two of them share a page.
  const hrefs = ['Calendar', 'Tasks', 'Time'].map((n) => navToolByName(n, TOOL_GATE).href);
  assert.equal(new Set(hrefs).size, 3);
  for (const gone of ['src/lib/operationsPhases.ts', 'src/app/operations/OperationsRoom.tsx', 'src/app/operations/page.tsx']) {
    assert.ok(!existsSync(`${process.cwd()}/${gone}`), `${gone} is deleted`);
  }
  // And the opener line I wrote for the room went with it.
  for (const f of ['src/app/tasks/page.tsx', 'src/app/time/page.tsx', 'src/app/calendar/page.tsx']) {
    assert.ok(!code(f).includes('One day, top down'), `${f} carries no room prose`);
  }
});

test('each page renders its own pipe, in the pipe\'s own order', () => {
  // TASKS-01 (2026-09-18): Tasks draws NO pipe. The per-project strip
  // (TruthMachineView) and the page-level routines strip (SectionE_Routines)
  // are gone; the pipeline is a plain control behind the row's "pipeline"
  // button, still behind pipelineMode. tasks01.test.ts pins the absence.
  assert.doesNotMatch(code('src/components/workbench/operations/projects/TruthMachineView.tsx'), /PIPE_PHASES|<StageStrip/);
  assert.doesNotMatch(code('src/components/workbench/operations/SectionE_Work.tsx'), /PIPE_PHASES|<StageStrip/); // WORK-01 (2026-10-24): SectionE_Work
  assert.doesNotMatch(code('src/components/workbench/operations/SectionF_RoutineExpenses.tsx'), /PIPE_PHASES|<StageStrip/); // WORK-01d (2026-10-25): the routines' table
  assert.match(comments('src/components/workbench/operations/projects/TruthMachineView.tsx'), /the per-project StageStrip and the ProofStrip receipts are GONE/);
  assert.match(code('src/components/workbench/operations/projects/ProjectRow.tsx'), /pipelineMode/);
  // Time → content: until TIME-02 a PAGE-LEVEL strip inside ContentPipeline.tsx. TIME-02 (2026-10-19): the content
  // pipeline is retired — no file under src holds PIPE_PHASES.content; /time draws no strip (time02.test.ts).
  for (const f of tsFiles('src').filter((p) => !p.startsWith('src/lib/__tests__/'))) assert.doesNotMatch(code(f), /PIPE_PHASES\.content\b/, `${f} draws the content pipe — retired by TIME-02`);
  assert.doesNotMatch(code('src/app/time/page.tsx'), /PIPE_PHASES|<StageStrip|ContentPipeline/);
  // The order is the pipe's, never retyped (the two Tasks pipes stay DEFINED
  // until PIPES-01 retires them).
  assert.deepEqual(PIPE_PHASES.projects.map((p) => p.num), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(PIPE_PHASES.content.map((p) => p.num), ['01', '02', '03', '04']);
  assert.deepEqual(PIPE_PHASES.routines.map((p) => p.num), ['01', '02', '03', '04']);
});

test('the phases each page renders belong to that page\'s tool', () => {
  const owners = (pipe: string) => [...new Set(THE_SORT.filter((a) => a.pipe === pipe).map((a) => a.owner))];
  assert.deepEqual(owners('projects'), ['Tasks']);
  assert.deepEqual(owners('content'), ['Time']);
  // PLAN-01: Tasks owns BOTH planning pipes now.
  assert.deepEqual(owners('routines'), ['Tasks']);
});

test('every redirect resolves to the tool that owns the work', () => {
  const want: Record<string, string> = {
    'src/app/projects/page.tsx': '/tasks',
    'src/app/routines/page.tsx': '/tasks',
    'src/app/content/page.tsx': '/time',
    'src/app/operations/projects/page.tsx': '/tasks',
    'src/app/operations/routines/page.tsx': '/tasks',
    'src/app/operations/content/page.tsx': '/time',
  };
  for (const [f, target] of Object.entries(want)) {
    const body = code(f);
    assert.ok(body.split('\n').filter((l) => l.trim()).length <= 10, `${f} is a redirect, not a page`);
    assert.ok(body.includes(`redirect('${target}')`), `${f} → ${target}`);
  }
});

test('/tasks and /time each render exactly one opener, /calendar none, and only /calendar holds the merged grid', () => {
  for (const f of ['src/app/tasks/page.tsx', 'src/app/time/page.tsx']) {
    assert.equal((code(f).match(/<ToolOpener/g) ?? []).length, 1, `${f} has one opener`);
  }
  // CAL-OPEN-01: the calendar explains nothing — no opener above the grid. The
  // enforced opener law never required one (calOpen01.test.ts pins that).
  assert.equal((code('src/app/calendar/page.tsx').match(/<ToolOpener/g) ?? []).length, 0, 'the calendar has no opener');
  // The merged grid: HubCalendar, on /calendar and nowhere else among the three.
  assert.match(code('src/app/calendar/page.tsx'), /<HubCalendar fillRoom \/>/); // MYWORDS-01 (2026-12-08): the grid alone again, its one display prop — the day card left, and the two callbacks with it — `onPickDay=\{setPicked\} onTimeSaved=\{bumpReads\} \/>` until then // CAL-EDIT (2026-12-07): and onTimeSaved — a callback too: the grid tells the page a Time row was written — `onPickDay=\{setPicked\} \/>` until then // DAYS-02 (2026-12-07): the page hands the grid onPickDay — a callback, not data: the grid tells the page the day it picks, for the day card — `<HubCalendar fillRoom \/>` until then // CAL-FILL (2026-12-04): the grid fills the room — <HubCalendar \/> until then
  for (const f of ['src/app/tasks/page.tsx', 'src/app/time/page.tsx']) {
    assert.ok(!code(f).includes('HubCalendar'), `${f} does not mount the merged grid`);
  }
  // PLAN-01: the routine builder moved to Tasks. The calendar authors NOTHING
  // now — no routine surface, no strip — and Tasks holds it instead.
  assert.equal(code('src/app/calendar/page.tsx').includes('SectionE_Routines'), false);
  // WORKLOG-01b (2026-12-22): removed — THE WORK’s mount on /tasks, WORK-01b’s line (page :131 on main), never WORK-01’s; /tasks is the work log alone (PINS-01).
  // ONEOFF-01: EVENT-01's add-event form is GONE — the calendar authors
  // nothing, a one-off is a routine planned in Tasks. The grid mounts only
  // the correction of a row entered by hand before the ruling.
  assert.match(code('src/app/calendar/page.tsx'), /<HubCalendar fillRoom \/>/); // MYWORDS-01 (2026-12-08): the grid alone again, its one display prop — the day card left, and the two callbacks with it — `onPickDay=\{setPicked\} onTimeSaved=\{bumpReads\} \/>` until then // CAL-EDIT (2026-12-07): and onTimeSaved — a callback too: the grid tells the page a Time row was written — `onPickDay=\{setPicked\} \/>` until then // DAYS-02 (2026-12-07): the page hands the grid onPickDay — a callback, not data: the grid tells the page the day it picks, for the day card — `<HubCalendar fillRoom \/>` until then // CAL-FILL (2026-12-04): the grid fills the room — <HubCalendar \/> until then
  assert.doesNotMatch(code('src/components/hub/HubCalendar.tsx'), /AddEventForm/);
  assert.match(code('src/components/hub/HubCalendar.tsx'), /<CorrectEventForm/);
});

test('the grandfather lists are closed, dated and shrink-only — and CLAUDE.md says so', () => {
  const assertSrc = code('scripts/assert-tool-registry.ts');
  assert.match(assertSrc, /MULTI_TOOL_ALLOWED/);
  assert.match(assertSrc, /FOREIGN_PHASE_ALLOWED/);
  assert.match(assertSrc, /THE ALLOWLIST MAY ONLY SHRINK/);
  // TRADE-SPLIT: the multi-tool list is EMPTY; the foreign-phase list keeps its one dated entry.
  assert.equal((assertSrc.match(/since: '2026-09-10 \(NAV-25\)'/g) ?? []).length, 1);
  assert.match(code('CLAUDE.md'), /The allowlist may only shrink/);
  assert.match(code('CLAUDE.md'), /One tool, one page \(TOOL-LAW-01\)/);
  // TRADE-SPLIT: NO page serves two tools — /trading was the last and it split
  // into /brokerage (trade 01-03) and /trade-log (04-06).
  const byHref = new Map<string, string[]>();
  for (const t of navRows(TOOL_GATE)) if (t.href) byHref.set(t.href, [...(byHref.get(t.href) ?? []), t.name]);
  const multi = [...byHref.entries()].filter(([, v]) => v.length > 1).map(([k]) => k);
  assert.deepEqual(multi, []);
});
