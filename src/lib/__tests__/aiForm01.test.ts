/**
 * AIFORM-01 (2026-12-07) — THE DAY PARAGRAPHS AND THE STOP SUMMARIES COME BACK ON A FORM CLAUDE FILLS IN: each of the two paid calls asks
 * for one form, forced (src/lib/ai/answerForm.ts formCall), and its answer is the input filled in on that form, read by the form's name
 * (formAnswerOf) — never the reply's text, so nothing can be wrapped around the answer. A reply cut at its limit is a 502 before the form is
 * read; a reply that does not fill in its form once is a 502 in formAnswerOf's words; the parsers read the form's value, and a string handed
 * to either is refused, never parsed. The model, the limits, the caps, the usage row and the audit row stay as they were. Made-up words only.
 *
 *   F · THE FORM            formCall, formAnswerOf and REPLY_CUT_WORDS — answerForm.ts, pure.
 *   D · THE DAYS' FORM      DAYS_FORM, built from the parser's own keys; a form filled in on it is what parseDays reads.
 *   S · THE SUMMARY'S FORM  summaryFormOf(kind), built from the kind's own keys; a form filled in on it is what parseSummary reads.
 *   V · VALUES, NOT TEXT    a string handed to either parser is refused, never parsed; the 2026-12-07 case reaches no parser.
 *   A · THE ANSWER LINES    each prompt asks for its form by the form's own name, and for no JSON.
 *   G · THE ROUTES          the form in the one paid call; the cut check, then the form, then the parser; no text read; no JSON.parse; no ```.
 *   B · WHAT STAYS          each POST is main's but for the form; recordUsage, generateProjectTasks, the card, the panel, GET and PATCH: main's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { code, comments, rejoin } from '../sourceText';
import { REPLY_CUT_WORDS, formAnswerOf, formCall, type AnswerForm } from '../ai/answerForm';
import { DAYS_FORM, daysSystemPrompt, parseDays, type DaysAsk } from '../stopDays';
import { SUMMARY_KINDS, parseSummary, summaryFormOf, summarySystemPrompt, type SummaryKind } from '../stopSummary';

const ANSWER_FORM = 'src/lib/ai/answerForm.ts';
const DAYS_WORDS = 'src/lib/stopDays.ts';
const SUMMARY_WORDS = 'src/lib/stopSummary.ts';
const DAYS_ROUTE = 'src/app/api/operations/stop-days/route.ts';
const SUMMARY_ROUTE = 'src/app/api/operations/stop-summary/route.ts';
/** The four files: the two routes and the two parsers' own. */
const FOUR = [DAYS_ROUTE, SUMMARY_ROUTE, DAYS_WORDS, SUMMARY_WORDS] as const;

const count = (text: string, needle: string): number => text.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
/** Whitespace folded: a run of it — a comment's blanked place among it — reads as one space. */
const flat = (text: string): string => text.replace(/\s+/g, ' ').trim();
const filesUnder = (dir: string): string[] => readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
  const path = join(dir, name);
  return statSync(resolve(process.cwd(), path)).isDirectory() ? filesUnder(path) : [path];
});

/** One exported handler, from its keyword to the next handler (or the file's end) — as days02.test.ts reads one. */
const handlerOf = (source: string, name: 'GET' | 'POST' | 'PATCH'): string => {
  const start = source.indexOf(`export async function ${name}(`);
  assert.ok(start > -1, name);
  const next = source.indexOf('export async function ', start + 1);
  return source.slice(start, next === -1 ? source.length : next);
};

/** Each step found after the one before it. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = -1;
  for (const step of steps) {
    const next = body.indexOf(step, at + 1);
    assert.ok(next > at, `${what}: "${step}" after the step before it`);
    at = next;
  }
}

/** A handler's one recordUsage call, from `await recordUsage({` to its close. */
const callOf = (post: string): string => {
  const start = post.indexOf('await recordUsage({');
  assert.ok(start > -1, 'the call');
  return post.slice(start, post.indexOf('});', start) + 3);
};

/** A form's input_schema, as these tests read it. */
type Schema = { type: string; properties?: Record<string, Schema>; items?: Schema; required?: string[]; additionalProperties?: boolean };
const schemaOf = (form: AnswerForm): Schema => form.input_schema as unknown as Schema;
const propsOf = (schema: Schema | undefined): Record<string, Schema> => {
  assert.ok(schema?.properties, 'properties');
  return schema.properties;
};

// ── THE MADE-UP FIXTURES ─────────────────────────────────────────────────────

/** A made-up form, and a tool use as recordUsage hands one back (src/lib/ai/recordUsage.ts toolUses: id, name, input). */
const PAD: AnswerForm = {
  name: 'jot_pad',
  description: 'A made-up form.',
  input_schema: { type: 'object', properties: { line: { type: 'string' } }, required: ['line'], additionalProperties: false },
};
const use = (name: string, input: unknown, id = 'toolu_made_up_1'): { id: string; name: string; input: unknown } => ({ id, name, input });

/** A made-up day and week, asked for and written. */
const DAY = '2027-05-03';
const ASK: DaysAsk = { dates: [DAY], weeks: [1] };
const STORY = 'I walked the dunes at dawn, then drew the map page.';
const TITLE = 'Dunes and maps';
const DAYS_VALUE = { days: [{ date: DAY, story: STORY }], weeks: [{ n: 1, title: TITLE }] };
/** A made-up summary of each kind: focus and life a title and a text, a why its text alone. */
const SUMMARY_TITLE = 'Tide pools';
const SUMMARY_TEXT = 'I came for the tide pools and the long walks.';
const summaryValue = (kind: SummaryKind): Record<string, string> => (kind === 'why' ? { text: SUMMARY_TEXT } : { title: SUMMARY_TITLE, text: SUMMARY_TEXT });
/** The 2026-12-07 case, in made-up words: the asked object as text, inside ```json marks. */
const fenced = (value: unknown): string => ['```json', JSON.stringify(value), '```'].join('\n');

// ── F · THE FORM ─────────────────────────────────────────────────────────────

test('F1 formCall asks for the one form and forces it by name: the form itself as tools, and a toolChoice of type tool naming it — recordUsage’s own two fields', () => {
  const call = formCall(PAD);
  assert.deepEqual(call, { tools: [PAD], toolChoice: { type: 'tool', name: 'jot_pad' } });
  assert.equal(call.tools.length, 1, 'one form');
  assert.equal(call.tools[0], PAD, 'the form itself, as it was made');
  assert.deepEqual(Object.keys(call).sort(), ['toolChoice', 'tools'], 'recordUsage’s own names — a spread checks no name');
  assert.deepEqual(formCall(DAYS_FORM).toolChoice, { type: 'tool', name: 'write_days' });
  for (const kind of SUMMARY_KINDS) assert.deepEqual(formCall(summaryFormOf(kind)).toolChoice, { type: 'tool', name: 'write_summary' }, kind);
  const usage = code('src/lib/ai/recordUsage.ts');
  assert.match(usage, /\n {2}tools\?: Anthropic\.ToolUnion\[\];\n {2}toolChoice\?: Anthropic\.ToolChoice;\n\}/, 'recordUsage takes them (:63–:64)');
  assert.match(usage, /if \(input\.tools && input\.tools\.length > 0\) \{\n {4}createParams\.tools = input\.tools;\n {2}\}\n {2}if \(input\.toolChoice\) \{\n {4}createParams\.tool_choice = input\.toolChoice;\n {2}\}/, 'and sends them (:119–:124)');
});

test('F2 formAnswerOf hands back the one form’s input as it came — the very value, never copied, never repaired; the parser judges it', () => {
  const input = { line: '  a made-up line  ', more: ['kept', 'as', 'it', 'came'] };
  const answer = formAnswerOf([use('jot_pad', input)], PAD);
  assert.deepEqual(answer, { ok: true, value: input });
  assert.ok(answer.ok && answer.value === input, 'the very value');
  assert.deepEqual(formAnswerOf([use('write_days', DAYS_VALUE)], DAYS_FORM), { ok: true, value: DAYS_VALUE });
  assert.deepEqual(formAnswerOf([use('jot_pad', 'loose words')], PAD), { ok: true, value: 'loose words' }, 'whatever it holds — the parsers refuse what is not their shape (V1)');
});

test('F3 formAnswerOf refuses by name, and repairs nothing: no tool use at all, none, the form filled in more than once, a form of another name — before or after its own', () => {
  const none = { ok: false, why: 'the reply did not fill in the form jot_pad' };
  assert.deepEqual(formAnswerOf(undefined, PAD), none, 'recordUsage hands no tool use as undefined (:217)');
  assert.deepEqual(formAnswerOf([], PAD), none, 'an empty list');
  assert.deepEqual(formAnswerOf([use('jot_pad', { line: 'one' }), use('jot_pad', { line: 'two' }, 'toolu_made_up_2')], PAD), { ok: false, why: 'the reply filled in the form jot_pad 2 times' });
  assert.deepEqual(formAnswerOf([1, 2, 3].map((n) => use('jot_pad', { line: `line ${n}` }, `toolu_made_up_${n}`)), PAD), { ok: false, why: 'the reply filled in the form jot_pad 3 times' });
  const other = { ok: false, why: 'the reply filled in sketch_pad, not the form jot_pad' };
  assert.deepEqual(formAnswerOf([use('sketch_pad', { line: 'one' })], PAD), other, 'alone');
  assert.deepEqual(formAnswerOf([use('jot_pad', { line: 'one' }), use('sketch_pad', { line: 'two' }, 'toolu_made_up_2')], PAD), other, 'after its own');
  assert.deepEqual(formAnswerOf([use('sketch_pad', { line: 'one' }), use('jot_pad', { line: 'two' }, 'toolu_made_up_2')], PAD), other, 'before its own');
  assert.deepEqual(formAnswerOf([use('write_summary', summaryValue('why'))], DAYS_FORM), { ok: false, why: 'the reply filled in write_summary, not the form write_days' });
  assert.deepEqual(formAnswerOf(undefined, summaryFormOf('focus')), { ok: false, why: 'the reply did not fill in the form write_summary' });
});

test('F4 REPLY_CUT_WORDS: the days route’s words for a reply cut at its limit, typed once — in answerForm.ts; neither route types them', () => {
  assert.equal(REPLY_CUT_WORDS, 'the reply was cut at its limit (max_tokens) — nothing is kept');
  assert.equal(count(code(ANSWER_FORM), `'${REPLY_CUT_WORDS}'`), 1);
  for (const route of [DAYS_ROUTE, SUMMARY_ROUTE]) assert.ok(!code(route).includes('cut at its limit'), route);
});

test('F5 answerForm.ts is pure: the SDK imported for its types alone — no client, no request, nothing awaited; its four exports and its type', () => {
  const source = code(ANSWER_FORM);
  assert.deepEqual([...source.matchAll(/^import .*$/gm)].map((m) => m[0]), ["import type Anthropic from '@anthropic-ai/sdk';"]);
  assert.doesNotMatch(source, /new Anthropic|messages\.create|\bfetch\(|recordUsage|\bawait\b|\basync\b/);
  assert.deepEqual([...source.matchAll(/^export (?:interface|function|type|const) (\w+)/gm)].map((m) => m[1]), ['AnswerForm', 'formCall', 'FormAnswer', 'formAnswerOf', 'REPLY_CUT_WORDS']);
});

// ── D · THE DAYS' FORM ───────────────────────────────────────────────────────

/** A list of keys parseDays holds the value to: `const NAME = ['a', 'b'] as const;` in src/lib/stopDays.ts. */
const parserKeys = (name: string): string[] => {
  const found = code(DAYS_WORDS).match(new RegExp(`\\nconst ${name} = \\[([^\\]]*)\\] as const;\\n`));
  assert.ok(found, name);
  return [...found[1].matchAll(/'([^']*)'/g)].map((m) => m[1]);
};

test('D1 DAYS_FORM is write_days, its schema the parser’s own keys — "days", a list of { date, story }, and "weeks", a list of { n, title }; every key required, no other allowed', () => {
  const [reply, day, week] = [parserKeys('REPLY_KEYS'), parserKeys('DAY_KEYS'), parserKeys('WEEK_KEYS')];
  assert.deepEqual([reply, day, week], [['days', 'weeks'], ['date', 'story'], ['n', 'title']], 'the parser’s keys');
  assert.equal(DAYS_FORM.name, 'write_days');
  assert.ok(DAYS_FORM.description.length > 0, 'a description');
  const form = schemaOf(DAYS_FORM);
  assert.deepEqual([form.type, Object.keys(propsOf(form)), form.required, form.additionalProperties], ['object', reply, reply, false], 'the reply');
  const days = propsOf(form)[reply[0]];
  const weeks = propsOf(form)[reply[1]];
  assert.deepEqual([days.type, weeks.type], ['array', 'array'], 'two lists');
  assert.deepEqual([days.items?.type, Object.keys(propsOf(days.items)), days.items?.required, days.items?.additionalProperties], ['object', day, day, false], 'a day');
  assert.deepEqual([weeks.items?.type, Object.keys(propsOf(weeks.items)), weeks.items?.required, weeks.items?.additionalProperties], ['object', week, week, false], 'a week');
  assert.deepEqual(Object.values(propsOf(days.items)), [{ type: 'string' }, { type: 'string' }], 'a date and a story are words');
  assert.deepEqual(Object.values(propsOf(weeks.items)), [{ type: 'integer' }, { type: 'string' }], 'an n is a whole number, a title words');
});

test('D2 DAYS_FORM reads the parser’s keys and types none again; its name is typed there once, after the keys', () => {
  const words = code(DAYS_WORDS);
  const start = words.indexOf('\nexport const DAYS_FORM: AnswerForm = {\n');
  assert.ok(start > -1, 'DAYS_FORM');
  const block = words.slice(start, words.indexOf('\n};\n', start) + 3);
  for (const read of ['[REPLY_KEYS[0]]:', '[REPLY_KEYS[1]]:', '[DAY_KEYS[0]]:', '[DAY_KEYS[1]]:', '[WEEK_KEYS[0]]:', '[WEEK_KEYS[1]]:', 'required: [...DAY_KEYS]', 'required: [...WEEK_KEYS]', 'required: [...REPLY_KEYS]']) assert.equal(count(block, read), 1, read);
  assert.doesNotMatch(block, /'(days|weeks|date|story|n|title)'/, 'no key typed again');
  assert.ok(words.indexOf('\nconst WEEK_KEYS = ') < start, 'the keys are read before the form');
  assert.equal(count(words, "name: 'write_days',"), 1, 'its name, in the form');
});

test('D3 a form filled in on DAYS_FORM’s own keys, handed back by formAnswerOf, is what parseDays reads — the asked day’s paragraph and the asked week’s title, as written', () => {
  const form = schemaOf(DAYS_FORM);
  const [daysKey, weeksKey] = Object.keys(propsOf(form));
  const [dateKey, storyKey] = Object.keys(propsOf(propsOf(form)[daysKey].items));
  const [nKey, titleKey] = Object.keys(propsOf(propsOf(form)[weeksKey].items));
  const filled = { [daysKey]: [{ [dateKey]: DAY, [storyKey]: STORY }], [weeksKey]: [{ [nKey]: 1, [titleKey]: TITLE }] };
  const answer = formAnswerOf([use(DAYS_FORM.name, filled)], DAYS_FORM);
  assert.ok(answer.ok, 'the form');
  assert.deepEqual(parseDays(answer.value, ASK), { ok: true, days: [{ date: DAY, story: STORY }], weeks: [{ n: 1, title: TITLE }] });
});

// ── S · THE SUMMARY'S FORM ───────────────────────────────────────────────────

/** The keys ANSWER holds a kind to, in src/lib/stopSummary.ts: `  focus: { keys: ['text', 'title'], shape: …`. */
const answerKeys = (kind: SummaryKind): string[] => {
  const found = code(SUMMARY_WORDS).match(new RegExp(`\\n {2}${kind}: \\{ keys: \\[([^\\]]*)\\], shape: `));
  assert.ok(found, kind);
  return [...found[1].matchAll(/'([^']*)'/g)].map((m) => m[1]);
};

test('S1 summaryFormOf(kind) is write_summary, its schema the kind’s own keys — title and text for focus and life, text alone for a why; each words, every one required, no other allowed', () => {
  assert.deepEqual(SUMMARY_KINDS.map(answerKeys), [['text', 'title'], ['text', 'title'], ['text']], 'ANSWER’s keys');
  for (const kind of SUMMARY_KINDS) {
    const keys = answerKeys(kind);
    const form = summaryFormOf(kind);
    assert.equal(form.name, 'write_summary', kind);
    assert.ok(form.description.length > 0, `${kind}: a description`);
    const schema = schemaOf(form);
    assert.deepEqual([schema.type, Object.keys(propsOf(schema)), schema.required, schema.additionalProperties], ['object', keys, keys, false], kind);
    assert.deepEqual(Object.values(propsOf(schema)), keys.map(() => ({ type: 'string' })), `${kind}: each words`);
  }
});

test('S2 summaryFormOf reads ANSWER’s keys and types none again; the form’s name is typed once, and summaryFormOf and the answer line read it', () => {
  const words = code(SUMMARY_WORDS);
  const start = words.indexOf('\nexport function summaryFormOf(kind: SummaryKind): AnswerForm {\n');
  assert.ok(start > -1, 'summaryFormOf');
  const body = words.slice(start, words.indexOf('\n}\n', start));
  assert.match(body, /\n {2}const \{ keys \} = ANSWER\[kind\];\n/, 'it reads ANSWER');
  assert.match(body, /properties: Object\.fromEntries\(keys\.map\(\(key\) => \[key, \{ type: 'string' \}\]\)\), required: \[\.\.\.keys\], additionalProperties: false/, 'each key words, every one required, no other');
  assert.doesNotMatch(body, /'(title|text)'/, 'no key typed again');
  assert.match(body, /\n {4}name: SUMMARY_FORM_NAME,\n/);
  assert.equal(count(words, "const SUMMARY_FORM_NAME = 'write_summary';"), 1, 'its name, typed once');
  assert.equal(count(words, 'SUMMARY_FORM_NAME'), 3, 'typed, then read by summaryFormOf and by the answer line');
});

test('S3 a form filled in on summaryFormOf(kind)’s own keys, handed back by formAnswerOf, is what parseSummary reads — each kind', () => {
  for (const kind of SUMMARY_KINDS) {
    const form = summaryFormOf(kind);
    const filled = Object.fromEntries(Object.keys(propsOf(schemaOf(form))).map((key) => [key, summaryValue(kind)[key]]));
    const answer = formAnswerOf([use(form.name, filled)], form);
    assert.ok(answer.ok, kind);
    assert.deepEqual(parseSummary(answer.value, kind), { ok: true, title: kind === 'why' ? null : SUMMARY_TITLE, text: SUMMARY_TEXT }, kind);
  }
});

// ── V · VALUES, NOT TEXT ─────────────────────────────────────────────────────

test('V1 the parsers take the form’s value: handed a string — even the asked object written out as JSON — each refuses it as not a JSON object, and parses nothing', () => {
  assert.deepEqual(parseDays(DAYS_VALUE, ASK), { ok: true, days: DAYS_VALUE.days, weeks: DAYS_VALUE.weeks }, 'the value');
  assert.deepEqual(parseDays(JSON.stringify(DAYS_VALUE), ASK), { ok: false, why: 'the reply is not a JSON object' }, 'its text');
  assert.deepEqual(parseDays(STORY, ASK), { ok: false, why: 'the reply is not a JSON object' }, 'bare words');
  for (const kind of SUMMARY_KINDS) {
    assert.equal(parseSummary(summaryValue(kind), kind).ok, true, `${kind}: the value`);
    assert.deepEqual(parseSummary(JSON.stringify(summaryValue(kind)), kind), { ok: false, why: 'the reply is not a JSON object' }, `${kind}: its text`);
    assert.deepEqual(parseSummary(SUMMARY_TEXT, kind), { ok: false, why: 'the reply is not a JSON object' }, `${kind}: bare words`);
  }
  assert.match(code(DAYS_WORDS), /\nexport function parseDays\(value: unknown, ask: DaysAsk\): DaysWords \{\n {2}if \(!isRecord\(value\)\) return \{ ok: false, why: 'the reply is not a JSON object' \};\n/, 'parseDays’ first step');
  assert.match(code(SUMMARY_WORDS), /\nexport function parseSummary\(value: unknown, kind: SummaryKind\): SummaryWords \{\n {2}const \{ keys: asked, shape \} = ANSWER\[kind\];\n {2}if \(typeof value !== 'object' \|\| value === null \|\| Array\.isArray\(value\)\) return \{ ok: false, why: 'the reply is not a JSON object' \};\n/, 'parseSummary’s first step');
});

test('V2 the 2026-12-07 case — the asked object as text, inside ```json marks — reaches no parser: a reply with no form is refused by formAnswerOf, and its text is read by no one', () => {
  // A reply in text, as recordUsage hands one back: its text, no tool use (undefined, :217), not cut.
  const reply = { text: fenced(DAYS_VALUE), toolUses: undefined, stopReason: 'end_turn' };
  assert.notEqual(reply.stopReason, 'max_tokens');
  assert.deepEqual(formAnswerOf(reply.toolUses, DAYS_FORM), { ok: false, why: 'the reply did not fill in the form write_days' });
  for (const kind of SUMMARY_KINDS) assert.deepEqual(formAnswerOf(reply.toolUses, summaryFormOf(kind)), { ok: false, why: 'the reply did not fill in the form write_summary' }, kind);
  // Were its text ever handed on, it is a string: refused as not a JSON object — never parsed, never unwrapped.
  assert.deepEqual(parseDays(reply.text, ASK), { ok: false, why: 'the reply is not a JSON object' });
  assert.deepEqual(parseSummary(fenced(summaryValue('why')), 'why'), { ok: false, why: 'the reply is not a JSON object' });
  // And the routes hand their parsers the form's value alone.
  assert.equal(count(code(DAYS_ROUTE), 'parseDays('), 1);
  assert.match(handlerOf(code(DAYS_ROUTE), 'POST'), /\n {4}const parsed = parseDays\(form\.value, ask\);\n/);
  assert.equal(count(code(SUMMARY_ROUTE), 'parseSummary('), 1);
  assert.match(handlerOf(code(SUMMARY_ROUTE), 'POST'), /\n {4}const parsed = parseSummary\(form\.value, kind\);\n/);
});

// ── A · THE ANSWER LINES ─────────────────────────────────────────────────────

const DAYS_ANSWER_LINE = 'Answer by filling in the form write_days: one item in "days" for each day asked for and one in "weeks" for each week asked for, in the order asked.';
const SUMMARY_ANSWER_LINE = 'Answer by filling in the form write_summary.';

test('A1 the two answer lines ask for the form by its own name — write_days, one item for each day and week asked for, in order; write_summary, for every kind — and neither prompt asks for JSON', () => {
  const days = daysSystemPrompt().split('\n');
  assert.equal(days[days.length - 1], DAYS_ANSWER_LINE);
  assert.ok(DAYS_ANSWER_LINE.startsWith(`Answer by filling in the form ${DAYS_FORM.name}: `), 'the form’s own name');
  assert.doesNotMatch(daysSystemPrompt(), /JSON|```/);
  for (const kind of SUMMARY_KINDS) {
    const lines = summarySystemPrompt(kind).split('\n');
    assert.equal(lines.length, 8, kind);
    assert.equal(lines[7], SUMMARY_ANSWER_LINE, kind);
    assert.equal(lines[7], `Answer by filling in the form ${summaryFormOf(kind).name}.`, `${kind}: the form’s own name`);
    assert.doesNotMatch(summarySystemPrompt(kind), /JSON|```/, kind);
  }
  assert.match(code(DAYS_WORDS), /\nconst DAYS_ANSWER = `Answer by filling in the form \$\{DAYS_FORM\.name\}: one item in "days"/, 'the days’ line reads the form’s name');
  assert.match(code(SUMMARY_WORDS), /\n {4}`Answer by filling in the form \$\{SUMMARY_FORM_NAME\}\.`,\n/, 'the summaries’ line reads the name summaryFormOf gives');
});

test('A2 outside the tests, each form’s name is in one file’s code — write_days in stopDays.ts, write_summary in stopSummary.ts; no route and no page types either', () => {
  const files = filesUnder('src').filter((file) => /\.(ts|tsx)$/.test(file) && !file.startsWith('src/lib/__tests__/'));
  assert.ok(files.length > 100, `the files were read (${files.length})`);
  assert.deepEqual(files.filter((file) => code(file).includes('write_days')), [DAYS_WORDS]);
  assert.deepEqual(files.filter((file) => code(file).includes('write_summary')), [SUMMARY_WORDS]);
});

// ── G · THE ROUTES ───────────────────────────────────────────────────────────

const ROUTES = [
  { route: DAYS_ROUTE, form: 'DAYS_FORM', parse: 'parseDays(form.value, ask)', write: 'const written = await prisma.trip_stop_days.update({' },
  { route: SUMMARY_ROUTE, form: 'summaryForm', parse: 'parseSummary(form.value, kind)', write: 'const written = await prisma.trip_stop_summaries.update({' },
] as const;

test('G1 each route asks for its form in its one paid call: the form spread into recordUsage’s input by formCall, and nowhere else — no tools or toolChoice of its own, no SDK named', () => {
  for (const { route, form } of ROUTES) {
    const source = code(route);
    assert.equal(count(source, 'recordUsage('), 1, `${route}: one paid call`);
    assert.equal(count(callOf(handlerOf(source, 'POST')), `\n      ...formCall(${form}),\n`), 1, `${route}: the form, in the call`);
    assert.equal(count(source, 'formCall('), 1, `${route}: formCall in the call alone`);
    assert.doesNotMatch(source, /\btools\s*:|\btoolChoice\s*:|tool_choice/, `${route}: no form of its own`);
    assert.doesNotMatch(source, /anthropic|messages\.create/i, `${route}: no SDK — the call goes through recordUsage`);
    assert.match(source, /^import \{ REPLY_CUT_WORDS, formAnswerOf, formCall \} from '@\/lib\/ai\/answerForm';$/m, route);
  }
  assert.match(handlerOf(code(SUMMARY_ROUTE), 'POST'), /\n {4}const summaryForm = summaryFormOf\(kind\);\n {4}const result = await recordUsage\(\{\n/, 'the kind’s form, made right before the call');
});

test('G2 then, in each route: a reply cut at its limit is a 502 in REPLY_CUT_WORDS, before the form is read; one that does not fill in its form once, a 502 in formAnswerOf’s words; only then the parser, handed the form’s value — one after another, then the draft', () => {
  for (const { route, form, parse, write } of ROUTES) {
    const post = handlerOf(code(route), 'POST');
    const steps = [
      "if (result.stopReason === 'max_tokens') return NextResponse.json({ error: 'Bad Gateway', message: REPLY_CUT_WORDS }, { status: 502 });",
      `const form = formAnswerOf(result.toolUses, ${form});`,
      "if (!form.ok) return NextResponse.json({ error: 'Bad Gateway', message: form.why }, { status: 502 });",
      `const parsed = ${parse};`,
      "if (!parsed.ok) return NextResponse.json({ error: 'Bad Gateway', message: parsed.why }, { status: 502 });",
    ];
    assert.equal(count(post, steps.join('\n    ')), 1, `${route}: the five lines, one after another`);
    inOrder(post, ['const result = await recordUsage({', `...formCall(${form}),`, '});', steps[0], steps[4], write], route);
    assert.deepEqual([count(post, 'stopReason'), count(post, 'formAnswerOf('), count(post, parse.slice(0, parse.indexOf('(') + 1))], [1, 1, 1], `${route}: one cut check, one form read, one parse`);
  }
});

test('G3 nothing reads either reply’s text: each POST reads its result for stopReason, toolUses and usageId alone — never its text, never the whole', () => {
  for (const { route } of ROUTES) {
    const source = code(route);
    const reads = handlerOf(source, 'POST').replace('const result = await recordUsage({', '');
    assert.deepEqual([...reads.matchAll(/\bresult\b(?:\.(\w+))?/g)].map((m) => m[1] ?? '(the whole)'), ['stopReason', 'toolUses', 'usageId'], route);
    assert.ok(!source.includes('result.text'), route);
  }
});

test('G4 no text path anywhere: no JSON.parse in either route or either parser, and no handling of ``` in the four files — nor in answerForm.ts', () => {
  for (const file of [...FOUR, ANSWER_FORM]) {
    const source = code(file);
    assert.ok(!source.includes('JSON.parse'), `${file}: no JSON.parse`);
    assert.ok(!source.includes('```'), `${file}: no three backticks`);
    assert.ok(!source.includes('\\`\\`\\`'), `${file}: no three backticks, escaped`);
    assert.doesNotMatch(source, /`\{3\}|\\x60|\\u0060|\\u\{60\}|fromCharCode\(96\)/, `${file}: no backtick by count or by code`);
  }
});

// ── B · WHAT STAYS ───────────────────────────────────────────────────────────

/** Each POST's AIFORM-01 lines, and what main (008a72f0) held in their place. */
const TAKEN_BACK: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  [DAYS_ROUTE]: [
    ['...formCall(DAYS_FORM),', ''],
    ['message: REPLY_CUT_WORDS }', "message: 'the reply was cut at its limit (max_tokens) — nothing is kept' }"],
    ['const form = formAnswerOf(result.toolUses, DAYS_FORM);', ''],
    ["if (!form.ok) return NextResponse.json({ error: 'Bad Gateway', message: form.why }, { status: 502 });", ''],
    ['parseDays(form.value, ask)', 'parseDays(result.text, ask)'],
  ],
  [SUMMARY_ROUTE]: [
    ['const summaryForm = summaryFormOf(kind);', ''],
    ['...formCall(summaryForm),', ''],
    ["if (result.stopReason === 'max_tokens') return NextResponse.json({ error: 'Bad Gateway', message: REPLY_CUT_WORDS }, { status: 502 });", ''],
    ['const form = formAnswerOf(result.toolUses, summaryForm);', ''],
    ["if (!form.ok) return NextResponse.json({ error: 'Bad Gateway', message: form.why }, { status: 502 });", ''],
    ['parseSummary(form.value, kind)', 'parseSummary(result.text, kind)'],
  ],
};
/** Main's (008a72f0) POST of each route, its code with whitespace folded: its length and its sha256. */
const MAIN_POST: Readonly<Record<string, readonly [number, string]>> = {
  [DAYS_ROUTE]: [2605, 'e4387729d05cc731e6e7828e80525dc70c81a7667f1b91fa3821e6109291a171'],
  [SUMMARY_ROUTE]: [2343, '5f28714e64b670320395501d626f51d4b972e6b8f35b6612376722a03544cc32'],
};

test('B1 each POST is main’s (008a72f0) but for the form: with AIFORM-01’s lines taken back, its code is main’s, whitespace folded — the gate, the caps, the row, the model, the limits, the usage and audit words, the draft, as they were', () => {
  for (const route of [DAYS_ROUTE, SUMMARY_ROUTE]) {
    const back = TAKEN_BACK[route].reduce((post, [now, then]) => {
      assert.equal(count(post, now), 1, `${route}: ${now}`);
      return post.replace(now, then);
    }, handlerOf(code(route), 'POST'));
    assert.deepEqual([flat(back).length, sha256(flat(back))], [...MAIN_POST[route]], route);
  }
});

test('B2 recordUsage.ts, generateProjectTasks.ts, the day card and both routes’ GET and PATCH are main’s (008a72f0), byte for byte — BLOGHOME-01 (2026-12-22): the summary panel’s whole-file pin, held here until then, is removed', () => {
  const MAIN: Readonly<Record<string, readonly [number, string]>> = {
    'src/lib/ai/recordUsage.ts': [7813, 'bee6f8b3e97d29cffd27314d4ececd8a2237a73b5ff42dc426781db54e32d607'],
    'src/lib/ai/generateProjectTasks.ts': [13190, '5a9ab8c1857ae01690db6488bd02bc5a4dbc74b8fd0e8af700ea97036cb67138'],
    'src/components/hub/CalendarDayStory.tsx': [22204, 'e583664a754acb928d062ce684122089b94ea73e43d53393a2df7f0b5e24d50b'],
    // BLOGHOME-01 (2026-12-22): 'src/components/trip/StopSummaryPanel.tsx': [17775, '92581914d38167c499e92c5312f3125e97af2cbe9e9d54e5d0004f04cf086a44'] — the summary panel's whole length and hash — removed (PINS-01: BLOGHOME-01 re-said panelOf and the file's docs, lines AIFORM-01 never wrote; summary02.test.ts and blogHome01.test.ts hold the panel)
  };
  for (const [file, pin] of Object.entries(MAIN)) assert.deepEqual([whole(file).length, sha256(whole(file))], [...pin], file);
  const HANDLERS: readonly (readonly [string, 'GET' | 'PATCH', string])[] = [
    [DAYS_ROUTE, 'GET', 'a7aa2a89c985e1c1c472c63015025534123ad09d9e297e97d48918bc7f681f09'],
    [DAYS_ROUTE, 'PATCH', 'b04044588f99dbf57ba539614d916d407f313fdfcdb2c437c6d6999b1c1c6657'],
    [SUMMARY_ROUTE, 'GET', '74592a8f20428ba42b62cfa4261e815f9f32ebfe881e1c8608e8febef1a04ec3'],
    [SUMMARY_ROUTE, 'PATCH', 'f283e677dd2a29013d46bb6cc369cc0d91ecabe0da9ee2839bca40c005c97784'],
  ];
  for (const [route, method, sha] of HANDLERS) assert.equal(sha256(handlerOf(code(route), method)), sha, `${route} ${method}`);
});
