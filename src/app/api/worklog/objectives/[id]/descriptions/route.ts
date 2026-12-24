/**
 * /api/worklog/objectives/[id]/descriptions — OBJECTIVES-01a (Alex, 2026-12-24): MORE LINES FOR ONE OBJECTIVE.
 *
 * POST { descriptions } → 201 { added, from }: the lines typed, one per line, numbered after the objective's last; `from`
 * is the first new number. ONE transaction, whose FIRST statement writes the objective's own row (its updated_at = now) —
 * no row written answers the defensive 404 and nothing more is written; then the last number; then the lines. The first
 * write holds the objective's row until the transaction ends, so two requests for one objective are numbered one after the
 * other; the unique index work_log_descriptions_objective_id_no_key holds it in the database regardless. Then one audit
 * row: each line's number, length and sha256 — never a line.
 *
 * The gate as the work log's own routes: the cookie (401), the user (404), the body (over 1 MiB 413 before it is parsed; not
 * JSON 400), each field by name (400). An id of no shape, of no objective, or of another account's answers the same 404.
 * Every query names the caller. No paid call, no rate limit; no line is ever logged (faultOf).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { faultOf, fieldsOf, readBody, strayFieldOf } from '@/lib/worklog/worklog';
import { unknownFieldWords } from '@/lib/worklog/worklogWords';
import { descriptionsOf, fingerprintOf, isId } from '@/lib/worklog/objectives';
import { OBJECTIVE_NOT_FOUND_WORDS, descriptionsAddedWords } from '@/lib/worklog/objectivesWords';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = await readBody(request);
    if (!body.ok) return NextResponse.json({ error: body.words }, { status: body.status });
    const sent = fieldsOf(body.value);
    const stray = strayFieldOf(sent, ['descriptions']);
    if (stray !== null) return NextResponse.json({ error: unknownFieldWords(stray), field: stray }, { status: 400 });
    const descriptions = descriptionsOf(sent.descriptions);
    if (!descriptions.ok) return NextResponse.json({ error: descriptions.words, field: descriptions.field }, { status: 400 });

    const { id } = await params;
    if (!isId(id)) return NextResponse.json({ error: OBJECTIVE_NOT_FOUND_WORDS }, { status: 404 });

    const now = new Date();
    const lines = await prisma.$transaction(async (tx) => {
      const held = await tx.work_log_objectives.updateMany({ where: { id, user_id: user.id }, data: { updated_at: now } });
      if (held.count === 0) return null;
      const last = await tx.work_log_descriptions.aggregate({ where: { objective_id: id, user_id: user.id }, _max: { no: true } });
      const from = (last._max.no ?? 0) + 1;
      const numbered = descriptions.lines.map((text, i) => ({ no: from + i, text }));
      await tx.work_log_descriptions.createMany({ data: numbered.map((l) => ({ user_id: user.id, objective_id: id, no: l.no, text: l.text })) });
      return numbered;
    });
    if (lines === null) return NextResponse.json({ error: OBJECTIVE_NOT_FOUND_WORDS }, { status: 404 });

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: descriptionsAddedWords(lines.length) },
      target: { table: 'work_log_objectives', id },
      payload: { after: { descriptions: lines.map((l) => ({ no: l.no, ...fingerprintOf(l.text) })) } },
    });
    return NextResponse.json({ added: lines.length, from: lines[0].no }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Work log descriptions POST', 'Failed to add the descriptions', faultOf(error));
  }
}
