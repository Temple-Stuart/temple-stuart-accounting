/**
 * PINS-01 (2026-12-20): EACH TEST PINS ONLY ITS OWN STEP. Older tests held snapshots of main — every other file under a folder by
 * its count and one hash, the migrations list whole or by its places counted back from the newest, another test file's bytes — so
 * one new file or migration anywhere tripped them all, and every step re-pointed the same lines. Those snapshots are gone, each
 * with a dated note where it stood; a test keeps its own files, its own lines and its own migration, read by name.
 *   P1 NO SNAPSHOTS · P2 THE RULE IS WRITTEN.
 * P1 reads every other file of this folder — its code and its comments — for each form the snapshots were written in. P2 reads
 * CLAUDE.md for the rule, word for word, where it stands. No database, no browser, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments } from '../sourceText';

const TESTS = 'src/lib/__tests__';
const THIS = `${TESTS}/pins01.test.ts`;

/** Each form the snapshots were written in, and what it held. */
const FORMS: readonly (readonly [form: string, held: string])[] = [
  ['folderHash(', 'a folder as one hash of its files'],
  ['MAIN_MIGRATIONS', 'the migrations list as main held it'],
  ['MAIN_SRC', 'every other file under src as main held it'],
  ['MAIN_TESTS', 'the tests folder as main held it'],
  ['dirs[dirs.length -', 'a migration by its place counted back from the newest'],
  ['dirs.slice(-', 'the newest migrations by their places'],
  ['MAIN_FOLDERS', 'folders, each by its count and one hash'],
  ['MAIN_ROUTES', 'every route file under src/app'],
  ['MAIN_AUTH_ROUTES', 'every route under src/app/api/auth'],
  ['MAIN_LIB_AUTH', 'src/lib/auth by its file list'],
  ['LATEST_MIGRATION', 'the newest migration, named as main held it'],
  ['dated[dated.length -', 'the newest dated migration by its place'],
];

/** The rule as CLAUDE.md holds it, word for word. */
const RULE = [
  '## Tests pin their own step (PINS-01)',
  '- A test pins only what its own step made or changed: its files, its lines, its own migration by name. Never a snapshot of a folder, of the migrations list, or of another test file — those made every step re-point every old test, so two runs could never go at once.',
].join('\n');

test('P1 NO SNAPSHOTS: no other file of the tests folder holds a form the snapshots were written in', () => {
  const files = readdirSync(resolve(process.cwd(), TESTS), { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => `${TESTS}/${entry.name}`).sort();
  assert.ok(files.includes(THIS), 'the census reads this folder');
  const own = code(THIS);
  for (const [form] of FORMS) assert.ok(own.includes(form), `${form}: read from this file's own code as it is written`);
  const held = files.filter((file) => file !== THIS).flatMap((file) => {
    const [src, notes] = [code(file), comments(file)];
    return FORMS.filter(([form]) => src.includes(form) || notes.includes(form)).map(([form, what]) => `${file} holds ${form} — ${what}`);
  });
  assert.deepEqual(held, [], 'every snapshot is gone: each test pins only its own step');
});

test('P2 THE RULE IS WRITTEN: CLAUDE.md holds the section word for word, the next one after “Audit before action”', () => {
  const doc = code('CLAUDE.md');
  assert.equal(doc.split(`\n${RULE}\n`).length - 1, 1, 'the section, word for word, once');
  const audit = doc.indexOf('\n## Audit before action\n');
  assert.ok(audit >= 0, '“Audit before action” stands');
  assert.equal(doc.indexOf('\n## ', audit + 1), doc.indexOf(`\n${RULE}\n`), 'the section right after its bullets');
});
