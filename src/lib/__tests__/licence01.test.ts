/**
 * LICENCE-01 (2026-12-23) — LICENSE: ONE REQUIRED NOTICE LINE, AN EMPTY LINE, THEN THE POLYFORM NONCOMMERCIAL LICENSE 1.0.0,
 * BYTE FOR BYTE; README.md, package.json, ITS LOCK AND footerWords.ts NAME IT.
 *
 * LICENSE is the notice line, one empty line and the licence text, every byte of it and nothing after it: 4,563 bytes in
 * 73 lines, held by its sha256. README.md names the licence on line 5 and in its License section; package.json and the
 * lock's root entry carry its SPDX identifier; footerWords.ts names it in two comments.
 *   L1 LICENSE · L2 README.md · L3 package.json AND ITS LOCK · L4 footerWords.ts, ITS COMMENTS
 *
 * Every read is the house's (src/lib/sourceText.ts): a whole file is rejoin(code(f), comments(f)), every character, the way
 * services01.test.ts reads the README; footerWords.ts's prose is comments(). This file pins this step's own files and lines
 * only (PINS-01).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { code, comments, rejoin } from '../sourceText';

/** A whole file, every character: the two halves the house's readers return, put back together. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const timesIn = (text: string, words: string): number => text.split(words).length - 1;

const NOTICE = 'Required Notice: Copyright 2025-2026 Temple Stuart LLC (https://templestuart.com)';
const TITLE_LINE = '# PolyForm Noncommercial License 1.0.0';
const ADDRESS_LINE = '<https://polyformproject.org/licenses/noncommercial/1.0.0>';
const TEXT_BYTES = 4563;
const TEXT_LINES = 73;
const TEXT_SHA256 = 'c0ea4a896d2c8c394b29f9427589996db826cd501c512279ff0ed3ef48fabbe5';
const NAME = 'PolyForm Noncommercial License 1.0.0';
const SPDX = 'PolyForm-Noncommercial-1.0.0';

test('L1 LICENSE: the notice line, one empty line, then the licence text from its title and address lines — 4,563 bytes in 73 lines, its sha256; one line starts "Required Notice:"', () => {
  const lines = whole('LICENSE').split('\n');
  assert.equal(lines[0], NOTICE, 'line 1 is the notice line, exactly');
  assert.equal(lines[1], '', 'line 2 is empty');
  const text = lines.slice(2).join('\n');
  assert.ok(text.startsWith(`${TITLE_LINE}\n\n${ADDRESS_LINE}\n`), 'then the text, from its title line and its address line');
  assert.equal(Buffer.byteLength(text, 'utf8'), TEXT_BYTES, `the text is ${TEXT_BYTES} bytes`);
  assert.equal(text.split('\n').length - 1, TEXT_LINES, `in ${TEXT_LINES} lines`);
  assert.equal(sha256(text), TEXT_SHA256, 'every byte of the text, and nothing after it');
  assert.equal(lines.filter((line) => line.startsWith('Required Notice:')).length, 1, 'one line of the file starts with "Required Notice:"');
});

test('L2 README.md: its fifth line and the License section\'s line name the licence; "PolyForm Noncommercial" stands twice in the file, no more', () => {
  const readme = whole('README.md');
  const lines = readme.split('\n');
  assert.ok(lines[4].startsWith('Source-available (PolyForm Noncommercial 1.0.0) · '), 'its fifth line');
  const heading = lines.indexOf('## License');
  assert.ok(heading > -1 && lines.lastIndexOf('## License') === heading, 'one License section');
  const sectionLine = lines.slice(heading + 1).find((line) => line !== '');
  assert.ok(sectionLine !== undefined && sectionLine.startsWith('Source-available under the PolyForm Noncommercial License 1.0.0 — see [LICENSE](LICENSE). '), 'the License section\'s line');
  assert.equal(timesIn(readme, 'PolyForm Noncommercial'), 2, '"PolyForm Noncommercial" stands twice in the file, no more');
});

test('L3 package.json\'s "license" and the lock\'s root entry\'s "license": PolyForm-Noncommercial-1.0.0, both', () => {
  const pkg = JSON.parse(whole('package.json')) as { license?: unknown };
  assert.equal(pkg.license, SPDX, 'package.json\'s "license"');
  const lock = JSON.parse(whole('package-lock.json')) as { packages: { '': { license?: unknown } } };
  assert.equal(lock.packages[''].license, SPDX, 'the lock\'s root entry\'s "license"');
});

test('L4 src/lib/footerWords.ts: its comments name the PolyForm Noncommercial License 1.0.0 twice', () => {
  assert.equal(timesIn(comments('src/lib/footerWords.ts'), NAME), 2, 'THE RECORD note and LICENSE_URL\'s doc');
});
