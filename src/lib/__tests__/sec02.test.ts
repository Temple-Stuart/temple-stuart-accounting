/**
 * SEC-02 (2026-09-27) — every route that changes data proves who you are and that
 * the row is yours. The ownership law's reader (src/lib/security/ownershipLaw.ts)
 * driven over fixtures — the house pattern passes, each broken shape fails — and
 * over the real routes the census named: the 48th DELETE/PATCH/PUT file a narrower
 * count missed, and the one FAIL, fixed.
 *
 * GUEST-02 (2026-09-30): the gated flow's three readers — the entry calls in a file, the
 * modules a file imports, the writes a gated flow may not make — driven over fixtures and
 * over the one cancel flow and its two gates.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, functionBody } from '../sourceText';
import { entryCalls, exportedMethods, flowWriteRefusals, handlerIdentity, importSpecifiers, inScope, judgeWrites, provenOwned, writeSites } from '../security/ownershipLaw';

function routes(dir = 'src/app/api'): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...routes(rel));
    else if (name === 'route.ts') out.push(rel);
  }
  return out;
}

const HOUSE = `
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; optionId: string }> }) {
  const { id, optionId } = await params;
  const userEmail = await getVerifiedEmail();
  if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  const trip = await prisma.trips.findFirst({ where: { id, userId: user.id } });
  if (!trip) return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  const option = await prisma.trip_lodging_options.findFirst({ where: { id: optionId, trip_id: id }, select: { id: true } });
  if (!option) return NextResponse.json({ error: 'Option not found' }, { status: 404 });
  await prisma.trip_lodging_options.delete({ where: { id: optionId } });
  return NextResponse.json({ success: true });
}
`;

test('every export form is read — the destructured PUT a `function|const` count misses', () => {
  const forms = exportedMethods(`export const { GET, POST, PUT } = serve({ client, functions });\nexport { handler as PATCH };\nexport const DELETE = wrap(x);\nexport async function POST() {}`);
  assert.deepEqual(forms.map((f) => `${f.method}:${f.form}`), ['GET:destructured', 'POST:destructured', 'PUT:destructured', 'PATCH:reexport', 'DELETE:const', 'POST:function']);
  const inngest = exportedMethods(code('src/app/api/inngest/route.ts'));
  assert.ok(inngest.some((m) => m.method === 'PUT' && m.form === 'destructured'), 'the inngest route serves PUT');
  const all = routes();
  const narrow = all.filter((f) => /export\s+(?:async\s+)?(?:function|const)\s+(?:DELETE|PATCH|PUT)\b/.test(code(f)));
  const wide = all.filter((f) => exportedMethods(code(f)).some((m) => m.method === 'DELETE' || m.method === 'PATCH' || m.method === 'PUT'));
  // VENDOR-01 (2026-09-29): + src/app/api/operations/plan-vendors/route.ts DELETE — an owned writer the
  // ownership law reads (the cart-plan gate first, every write scoped to user.id); the only change.
  assert.ok(narrow.includes('src/app/api/operations/plan-vendors/route.ts'));
  // TIMESHEET-04a (2026-11-27): + src/app/api/operations/vendor-directory/route.ts PATCH — a vendor's Instagram tag, a column of its own; an owned
  // writer the ownership law reads (the cart-plan gate first, its one update WHERE id and user_id = the caller's), so the count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/operations/vendor-directory/route.ts'), 'the vendor tag PATCH (TIMESHEET-04a)');
  // LEGACY-DEL-01 (2026-09-29): four of them were the legacy planner's — the scanner-results, destinations, commit and
  // participants routes, each exporting DELETE — deleted with it.
  // LEGACY-DEL-02 (2026-09-30): four more went with the dead travel code — the lodging, transfers, vehicles and
  // activities [optionId] routes, each exporting PATCH and DELETE.
  // WEEK-02 (2026-09-30): + src/app/api/operations/routines/[id]/completions/[completionId]/route.ts PATCH — a
  // done's note edited; an owned writer the ownership law reads (the cart-plan gate first, the completion read by
  // { id, routine_id, user_id } and refused on a miss, the update keyed on that owned row); the only change.
  // TASKS-ONE-02 (2026-10-14): that PATCH is DELETED with its route — the note's one caller (the week grid) went with
  // the grid (Alex's ruling), and a write route with no caller is attack surface. Moved, not loosened: it is gone.
  assert.ok(!narrow.includes('src/app/api/operations/routines/[id]/completions/[completionId]/route.ts'));
  assert.ok(!all.includes('src/app/api/operations/routines/[id]/completions/route.ts'), 'the completions POST went with it');
  // STAY-01 (2026-10-12): the stay's PATCH and DELETE, one route file — named, so the count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/operations/stays/[id]/route.ts'));
  // STOP-01 (2026-10-12): the stop record's DELETE, one route file — named, so the count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/operations/stops/[id]/route.ts'));
  // JOURNAL-01 (2026-10-13): the journal's PUT and its DELETE, two route files — named, so the count moves by exactly two.
  assert.ok(narrow.includes('src/app/api/operations/journal/route.ts'));
  assert.ok(narrow.includes('src/app/api/operations/journal/[id]/route.ts'));
  // TIME-02 (2026-10-19): the content pipeline is retired — four of its thirteen routes exported a writer (grid/piece/[pieceId]
  // PATCH; questions/[id] DELETE; scenes/[id] PATCH and DELETE; takes/[id] PATCH and DELETE) and are DELETED with it, so the
  // count moves by exactly four. Moved, not loosened: they are gone.
  for (const gone of ['grid/piece/[pieceId]', 'questions/[id]', 'scenes/[id]', 'takes/[id]']) {
    assert.ok(!all.includes(`src/app/api/operations/content/${gone}/route.ts`), `${gone} went with the pipeline (TIME-02)`);
  }
  assert.ok(!all.some((f) => f.startsWith('src/app/api/operations/content/')), 'no content route remains (TIME-02)');
  // BACKLOG-02 (Alex, 2026-10-20): the projects reorder PATCH, one route file — named, so the count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/operations/projects/reorder/route.ts'));
  // DEV-RETIRE-01 (2026-11-07): the developer console's prospects [id] route (PATCH and DELETE), one route file — DELETED with
  // the console, so the count moves by exactly one. Moved, not loosened: it is gone.
  assert.ok(!all.includes('src/app/api/developer/prospects/[id]/route.ts'), 'the prospects PATCH/DELETE went with the console (DEV-RETIRE-01)');
  // CRM-02 (2026-11-07): + src/app/api/crm/form/route.ts PUT — the account's own intake form, one route file; an owned writer the
  // ownership law reads (the cookie, then the user; every write WHERE user_id = the caller's), so the count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/crm/form/route.ts'), 'the intake form PUT (CRM-02)');
  // SUMMARY-01 (2026-12-06): + src/app/api/operations/stop-summary/route.ts PATCH — a live stop's summary published by its owner, one
  // route file; an owned writer the ownership law reads (the cookie, then the user, then the owner; every write WHERE user_id = the
  // caller's), so the count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/operations/stop-summary/route.ts'), 'the stop summary PATCH (SUMMARY-01)');
  // PLACES-01 (2026-12-07): + src/app/api/operations/stop-places/route.ts PATCH — a live stop's places published by its owner, one
  // route file; an owned writer the ownership law reads (the cookie, then the user, then the owner; every write WHERE user_id = the
  // caller's), so the count moves by exactly one.
  // DAYS-01 (2026-12-07): − that route, removed with PLACES-01, and + src/app/api/operations/stop-days/route.ts PATCH — a live stop's days published
  // by its owner, one route file and an owned writer the same way (the cookie, then the user, then the owner; every write WHERE user_id =
  // the caller's): one out and one in, so neither count moves; days01.test.ts holds that route gone. `narrow.includes('…/stop-places/route.ts')` until then.
  assert.ok(narrow.includes('src/app/api/operations/stop-days/route.ts'), 'the stop days PATCH (DAYS-01)');
  // HOST-02 (2026-12-18): + src/app/api/operations/hosted-events/route.ts DELETE (beside its POST) — a hosted event set and cleared by its host, one
  // route file; an owned writer the ownership law reads (the cookie, then the user; every query and every write WHERE user_id = the
  // caller's), so each count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/operations/hosted-events/route.ts'), 'the hosted events DELETE (HOST-02)');
  // BOOKNAME-01 (2026-12-20): + src/app/api/entities/route.ts PATCH (beside its GET and POST) — a book's name changed by its owner, one route
  // file; an owned writer the ownership law reads (the cookie, then the user, then tab:books; the book read and its name written WHERE
  // { id, userId } = the caller's), so each count moves by exactly one.
  assert.ok(narrow.includes('src/app/api/entities/route.ts'), 'the entities PATCH (BOOKNAME-01)');
  assert.equal(narrow.length, 46, 'the count the ruling verified on main 11445ca1 (47), + the vendor tag PATCH (TIMESHEET-04a), + the intake form PUT (CRM-02), + the plan-vendors DELETE (VENDOR-01), − the four legacy-planner routes (LEGACY-DEL-01), − the four option routes (LEGACY-DEL-02), + the completion note PATCH (WEEK-02), + the stay PATCH/DELETE (STAY-01), + the stop record DELETE (STOP-01), + the journal PUT and DELETE (JOURNAL-01), − the completion note PATCH (TASKS-ONE-02), − the four content [id] routes (TIME-02), + the projects reorder PATCH (BACKLOG-02), − the prospects PATCH/DELETE (DEV-RETIRE-01), + the stop summary PATCH (SUMMARY-01), + the stop places PATCH (PLACES-01), − the stop places PATCH and + the stop days PATCH (DAYS-01), + the hosted events DELETE (HOST-02), + the entities PATCH (BOOKNAME-01)'); // BOOKNAME-01 (2026-12-20): 46 — the entities route in (it exports PATCH); 45 until then. HOST-02 (2026-12-18): 45 — the hosted events route in (it exports DELETE); 44 until then. DAYS-01 (2026-12-07): 44 still — the stop places PATCH out with PLACES-01, the stop days PATCH in
  assert.equal(wide.length, 47, 'the census: 43 + the inngest route, + the vendor tag PATCH (TIMESHEET-04a), + the stop summary PATCH (SUMMARY-01), + the stop places PATCH (PLACES-01), − the stop places PATCH and + the stop days PATCH (DAYS-01), + the hosted events DELETE (HOST-02), + the entities PATCH (BOOKNAME-01) (46 before the entities PATCH came — BOOKNAME-01; 45 before the hosted events DELETE came — HOST-02; 44 before it came — PLACES-01; 43 before the stop summary PATCH came — SUMMARY-01; 42 before the vendor tag PATCH came — TIMESHEET-04a; 41 before the intake form PUT came — CRM-02; 42 before the prospects PATCH/DELETE left — DEV-RETIRE-01; 41 before the reorder PATCH came — BACKLOG-02; 49 before the four legacy-planner routes left — LEGACY-DEL-01; 45 before the four option routes left — LEGACY-DEL-02; 41 before the completion note PATCH — WEEK-02; 42 before the stay routes — STAY-01; 43 before the stop record DELETE — STOP-01; 44 before the journal routes — JOURNAL-01; 46 before the completion note PATCH left — TASKS-ONE-02; 45 before the four content routes left — TIME-02)'); // BOOKNAME-01 (2026-12-20): 47 — the entities route in (it exports PATCH); 46 until then. HOST-02 (2026-12-18): 46 — the hosted events route in (it exports DELETE); 45 until then. DAYS-01 (2026-12-07): 45 still — the stop places PATCH out with PLACES-01, the stop days PATCH in
  assert.deepEqual(wide.filter((f) => !narrow.includes(f)), ['src/app/api/inngest/route.ts']);
});

test('the house pattern passes: verified email → user → { id, userId } → 404 → the child by { id, parentId } → the scoped write', () => {
  const [verdict] = judgeWrites(HOUSE);
  assert.equal(verdict.ok, true);
  assert.equal(verdict.how, 'owned');
  const [id] = handlerIdentity(HOUSE);
  assert.ok(id.identityAt !== null && id.firstWriteAt !== null && id.identityAt < id.firstWriteAt, 'who is asking is proven before the write');
  assert.equal(inScope(HOUSE), true);
});

test('each broken shape fails: no parent check, no child check, a supplied userId, no identity', () => {
  const noParent = HOUSE.replace("  const trip = await prisma.trips.findFirst({ where: { id, userId: user.id } });\n  if (!trip) return NextResponse.json({ error: 'Trip not found' }, { status: 404 });\n", '');
  assert.equal(judgeWrites(noParent)[0].ok, false, 'the option is checked against a trip nobody proved the caller\'s');
  const noChild = HOUSE.replace("  const option = await prisma.trip_lodging_options.findFirst({ where: { id: optionId, trip_id: id }, select: { id: true } });\n  if (!option) return NextResponse.json({ error: 'Option not found' }, { status: 404 });\n", '');
  assert.equal(judgeWrites(noChild)[0].ok, false, 'the trip is owned; the option id is anyone\'s');
  const supplied = HOUSE.replace('{ id, userId: user.id }', '{ id, userId: body.userId }');
  assert.equal(judgeWrites(supplied)[0].ok, false, 'a userId the request supplied is not the caller');
  const anonymous = HOUSE.replace('await getVerifiedEmail()', "request.headers.get('x-email')");
  assert.equal(handlerIdentity(anonymous)[0].identityAt, null);
});

test('the census FAIL, fixed: a foreign mapping and a missing one get the same 404; the old 403 split fails the reader', () => {
  const route = code('src/app/api/account-tax-mappings/route.ts');
  const del = functionBody(route, 'DELETE') ?? '';
  assert.match(del, /where: \{ id, account: \{ userId: user\.id \} \},/);
  assert.doesNotMatch(del, /status: 403/);
  assert.doesNotMatch(del, /does not belong to this user/);
  assert.ok(judgeWrites(route).every((v) => v.ok), 'every write in the file is scoped');
  const old = `
export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = new URL(request.url).searchParams.get('id');
  const mapping = await prisma.account_tax_mappings.findFirst({ where: { id }, include: { account: { select: { userId: true } } } });
  if (!mapping) return NextResponse.json({ error: 'Mapping not found' }, { status: 404 });
  if (mapping.account.userId !== user.id) return NextResponse.json({ error: 'Mapping does not belong to this user' }, { status: 403 });
  await prisma.account_tax_mappings.delete({ where: { id } });
}`;
  assert.equal(judgeWrites(old)[0].ok, false, 'two answers — 404 missing, 403 foreign — confirm the row exists; the reader does not accept it');
  const chain = old.replace(/  if \(!mapping\) return[^\n]*\n  if \(mapping\.account\.userId !== user\.id\)/, '  if (!mapping || mapping.account.userId !== user.id)');
  assert.equal(judgeWrites(chain)[0].ok, true, 'one condition, one answer: the owner chain');
});

test('the batch: a caller-scoped findMany over the ids, then the count — else the list is not proven', () => {
  const batch = `
export async function POST(request: Request) {
  const userEmail = await getVerifiedEmail();
  const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
  const { transactionIds } = await request.json();
  const owned = await prisma.transactions.findMany({ where: { id: { in: transactionIds }, accounts: { userId: user.id } } });
  if (owned.length !== transactionIds.length) return NextResponse.json({ error: 'x' }, { status: 403 });
  for (const id of transactionIds) {
    await prisma.$executeRawUnsafe(\`UPDATE transactions SET "accountCode" = $1 WHERE id = $2\`, code, id);
  }
}`;
  const [raw] = writeSites(batch);
  assert.equal(raw.where, 'id = ${id}', 'a positional $2 is read as the argument it binds');
  assert.equal(judgeWrites(batch)[0].ok, true);
  assert.equal(judgeWrites(batch.replace(/  if \(owned\.length[^\n]*\n/, ''))[0].ok, false, 'without the count, some ids may be another user\'s');
});

test('a proof covers the name it proved, not a later declaration of the same name', () => {
  const region = `
  const participant = await prisma.trip_participants.create({ data: { tripId: trip.id } });
  const other = 1;
  const participant2 = 2;
  `;
  assert.ok(provenOwned(region).has('participant'), 'a row this request created is its own');
  const shadowed = `${region}
  const participant = await prisma.trip_participants.findUnique({ where: { inviteToken: token } });
  `;
  assert.equal(provenOwned(shadowed).has('participant'), false, 'the later read by a token is not the created row');
});

test('the real routes the ruling sampled read as the house pattern, write for write', () => {
  for (const f of [
    // LEGACY-DEL-01 (2026-09-29): the participants, destinations, commit and scanner-results routes were
    // deleted with the legacy trip planner and left this sample; the live routes keep every check.
    // LEGACY-DEL-02 (2026-09-30): the lodging, transfers, vehicles and activities [optionId] routes were deleted
    // with the dead travel code and left this sample; the two live trip writers keep every check.
    'src/app/api/trips/[id]/route.ts',
    'src/app/api/trips/[id]/budget-line/route.ts',
  ]) {
    const c = code(f);
    for (const v of judgeWrites(c)) assert.ok(v.ok, `${f}:${v.site.line} ${v.site.model}.${v.site.op}`);
    for (const h of handlerIdentity(c)) assert.ok(h.identityAt !== null && (h.firstWriteAt === null || h.identityAt < h.firstWriteAt), `${f} ${h.method}`);
  }
});

// ── GUEST-02 (2026-09-30): the gated flow's readers ──────────────────────────

const GATED = `
import { quoteCancellation, cancelReservation } from '@/lib/reservations/cancelFlow';
export async function quoteCancellation(owned: Row) { return null; }
async function gate(id: string) { return { ok: true, owned: { id } }; }
export async function GET(request: Request) {
  const g = await gate('x');
  if (!g.ok) return g.response;
  return await quoteCancellation(g.owned, caller);
}
export async function POST(request: Request) {
  return cancelReservation(body.row, caller);
}
`;

test('GUEST-02 entryCalls: every call of an entry — its function, the text before it there, its first argument; a definition is not a call', () => {
  const calls = entryCalls(GATED, ['quoteCancellation', 'cancelReservation']);
  assert.deepEqual(calls.map((c) => [c.entry, c.fn, c.firstArg]), [['quoteCancellation', 'GET', 'g.owned'], ['cancelReservation', 'POST', 'body.row']]);
  assert.match(calls[0].before, /const g = await gate\('x'\);\s*if \(!g\.ok\) return g\.response;\s*return await $/, 'the gate stands before the call in its function');
  assert.ok(!/gate\(/.test(calls[1].before), 'no gate before the ungated call');
  assert.deepEqual(entryCalls(GATED, []), []);
});

test('GUEST-02 importSpecifiers: import … from, export … from, a side-effect import, import() and require()', () => {
  const src = "import a from './a';\nimport type { B } from \"@/lib/b\";\nexport { c } from '../c';\nimport './d';\nconst e = await import('@/lib/e');\nconst f = require('f');\n";
  assert.deepEqual(importSpecifiers(src).sort(), ['./a', './d', '../c', '@/lib/b', '@/lib/e', 'f'].sort());
});

test('GUEST-02 flowWriteRefusals: an update names the owned row\'s id (as id or reservationId); a delete, an upsert and raw SQL are refused; a create is not judged', () => {
  const ok = `
async function f(owned: Row) {
  await tx.reservations.update({ where: { id: owned.id }, data: { status: 'cancelled' } });
  await tx.commission_ledger.updateMany({ where: { reservationId: owned.id, status: 'estimated' }, data: { status: 'cancelled' } });
  await tx.money_events.createMany({ data: rows });
}`;
  assert.deepEqual(flowWriteRefusals(ok, 'owned'), []);
  const bad = `
async function f(owned: Row, body: Body) {
  await tx.reservations.update({ where: { id: body.id }, data: {} });
  await prisma.reservations.updateMany({ where: { userId: owned.userId }, data: {} });
  await prisma.money_events.delete({ where: { id: owned.id } });
  await prisma.vouchers.upsert({ where: { id: owned.id }, create: {}, update: {} });
  await prisma.$executeRaw\`UPDATE reservations SET status = 'x' WHERE id = \${owned.id}\`;
  await prisma.$queryRaw\`SELECT 1\`;
}`;
  assert.deepEqual(flowWriteRefusals(bad, 'owned').map((r) => r.why), [
    'an update whose WHERE does not name owned.id',
    'an updateMany whose WHERE does not name owned.id',
    'a delete',
    'an upsert',
    'raw SQL',
    'raw SQL',
  ]);
});

test('GUEST-02 the one cancel flow and its two gates, read: no refused write in the flow; each gate calls both entries with its own row, behind its gate', () => {
  assert.deepEqual(flowWriteRefusals(code('src/lib/reservations/cancelFlow.ts'), 'owned'), []);
  const entries = ['quoteCancellation', 'cancelReservation'];
  for (const [file, gate, row] of [
    ['src/app/api/reservations/[id]/cancel/route.ts', /const g = await gate\(id\);\s*if \(!g\.ok\) return g\.response;/, 'g.owned'],
    ['src/app/api/guest/booking/cancel/route.ts', /const g = await guestGate\(request\);\s*if \(!g\.ok\) return g\.response;/, 'g.row'],
  ] as const) {
    const src = code(file);
    const calls = entryCalls(src, entries);
    assert.deepEqual(calls.map((c) => [c.entry, c.fn, c.firstArg]), [['quoteCancellation', 'GET', row], ['cancelReservation', 'POST', row]], file);
    for (const c of calls) assert.match(c.before, gate, `${file}: ${c.entry} behind its gate`);
    assert.ok(importSpecifiers(src).includes('@/lib/reservations/cancelFlow'), file);
    assert.equal(inScope(src), false, `${file}: its writes are the flow's — the law counts it as a writer by its entry calls`);
  }
});
