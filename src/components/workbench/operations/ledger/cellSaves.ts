/**
 * cellSaves — what a sheet cell's save writes (EDIT-01, Alex, 2026-11-28: "built like an excel table. Filterable, Editable, so I can clean my
 * data !!!").
 *
 * LedgerSection.tsx is the frame — the open cell, its keys, the line beneath it; this leaf is the one place a cell's text becomes a write. THE
 * RECORD'S CELLS (WENT, STARS, LOGGED MIN, ACTUAL, NOTES, and ITEMS on a row whose record is held) go through the record form's own rule and its
 * one writer, exactly as RecordForm.tsx does: the draft is ledger.ts's (recordCellDraft — rowDraftOf with the one box replaced), the rule
 * recordInput at the row's own address with its `recording` entry and the clock handed in, the write stops/stopWrites.ts setStopRecord; WENT
 * none on a held record is a clear, through the same writer (clearStopRecord), asked first by the frame. A refusal — the rule's, or the route's
 * in its own words — comes back as words for the line beneath; so does what the rule throws by name, and a request that never reached the route
 * (the writer throws then): said where the cell is, never left in the console. Nothing is retried, nothing rolled back, nothing stored.
 * This leaf names no route and sends no request of its own; every sentence is ledger.ts's, a rule file's or a route's.
 *
 * PART 3 (2026-11-28): THE PLAN'S CELLS AND THE VENDOR'S. A plan cell's text is read by ledger.ts planCellWrite — its write, or the rule's refusal
 * before any write — and the write goes through the writers that stand (ledgerWrites.ts patchRoutine, patchLine, setLineMinutes, setVendorTag,
 * setVendor). TYPE is two writes: the routine's name first — refused, nothing else is written — then the line's TYPE; refused there, the name is
 * put back by the same writer, so the row never holds two names (and a name that could not be put back is said with the refusal). VENDOR is the
 * blank row's typed box over the book's vendors, read once when a VENDOR cell opens (readCellVendors — ledgerWrites.ts readVendors): blank clears
 * the vendor at the row's address; else the paste's own rule (pasteRows.ts pastedVendorOf) decides one of the book's — set at the row's address
 * — or a new one — added to the book, then set. A name typed while the vendors are unread is refused, never guessed. saveCell sorts a cell to its
 * save by the rule's own test (ledger.ts isRecordCell) and the row's entries.
 *
 * PART 4 (2026-11-28): A ROW'S ✕, once the frame has asked: what it deletes is the rule's (ledger.ts rowDeleteOf) — the row's routine, through the
 * routines DELETE that stands (ledgerWrites.ts deleteRoutine), or a record with no plan, through the stops' one writer's clear (clearStopRecord). A
 * refusal — a posting linked in Books, said by name — comes back as the route's words, and nothing is changed.
 *
 * EDIT-02 (Alex, 2026-11-28): THE TRIP'S CELLS wrote the trip covering the row's day through the stays' one writer — until ROWPLACE-01 (Alex,
 * 2026-11-30): CITY · REGION · COUNTRY are plan cells, the row's own place, read by ledger.ts planCellWrite and written by patchRoutine as
 * every plan cell is (savePlanCell); this leaf names no stays writer. ITEMS with no record held, on a past row that takes one, writes its
 * FIRST record — the note typed — through the record form's rule and writer, as ACTUAL writes one (ledger.ts itemsWritesRecord decides it).
 */
import {
  VENDORS_LOADING_WORDS, headWordOf, hostCellWrite, isHostColumn, isRecordCell, itemsWritesRecord, planCellWrite, planNameTakenWords, recordCellDraft, recordInput, nameNotPutBackWords, vendorAddedNotSetWords, vendorCellRefusal, viaCellAt, viaCellRefusal,
  type LedgerEditing, type LedgerEditingPlan, type LedgerRecording, type LedgerRecordingTaken, type LedgerSheetRow, type PlanCellRead, type PlanCellWrite, type RecordDraft, type RowDelete, type TypedColumn,
} from '@/lib/operations/ledger';
import { pastedVendorOf, type PasteVendor } from '@/lib/operations/pasteRows';
import type { StopRecordRow } from '@/lib/operations/stopRecord';
import { clearStopRecord, setStopRecord, type StopBody } from '../stops/stopWrites';
import { addVendor, clearHostedEvent, clearVendor, deleteRoutine, makePlan, patchLine, patchRoutine, readVendors, removeDay, setHostedEvent, setLineMinutes, setVendor, setVendorTag, splitDay, type WriteAnswer } from './ledgerWrites';

/** A cell's save: accepted, or refused in words. */
export type CellSave = { readonly ok: true } | { readonly ok: false; readonly words: string };

const wordsOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
/** A writer's answer as a cell's save — its words when refused. */
const savedOf = (answer: WriteAnswer<unknown>): CellSave => (answer.ok ? { ok: true } : { ok: false, words: answer.words });

/** A record's cell: the record form's draft with the cell's text in its box, read by the record form's rule, written by the one writer. */
export async function saveRecordCell(row: LedgerSheetRow, entry: LedgerRecordingTaken, column: TypedColumn, text: string, now: Date): Promise<CellSave> {
  let read: ReturnType<typeof recordInput>;
  try {
    read = recordInput(recordCellDraft(row, entry.held, column, text), row.address, entry, now);
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
  if (!read.ok) return { ok: false, words: read.message };
  try {
    const answer = await setStopRecord(read.body);
    return answer.ok ? { ok: true } : { ok: false, words: answer.message };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** WENT none on a held record — the record cleared through the one writer, once the frame has asked. */
export async function clearRecordCell(held: StopRecordRow): Promise<CellSave> {
  try {
    const answer = await clearStopRecord(held.id);
    return answer.ok ? { ok: true } : { ok: false, words: answer.message };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** A plan cell's write, through its writer. TYPE: the name, then the line's TYPE — refused there, the name put back. */
async function writePlan(write: PlanCellWrite): Promise<CellSave> {
  switch (write.to) {
    case 'routine': return savedOf(await patchRoutine(write.routineId, write.body));
    case 'minutes': return savedOf(await setLineMinutes(write.lineId, write.minutes));
    case 'line': return savedOf(await patchLine(write.lineId, write.body));
    case 'type': {
      const named = await patchRoutine(write.routineId, { name: write.name });
      if (!named.ok) return { ok: false, words: named.words };
      const typed = await patchLine(write.lineId, { activity: write.activity });
      if (typed.ok) return { ok: true };
      const back = await patchRoutine(write.routineId, { name: write.nameBack });
      return { ok: false, words: back.ok ? typed.words : `${typed.words} — ${nameNotPutBackWords(write.nameBack, back.words)}` };
    }
    case 'tag': return savedOf(await setVendorTag(write.vendorId, write.tag));
    case 'items': return savedOf(await setVendor({ ...write.address, vendorId: write.vendorId, items: write.items }));
    case 'why': return savedOf(await setVendor({ ...write.address, vendorId: write.vendorId, why: write.why })); // PLANWHY-01 (2026-12-04): the row's why, on its vendor row — the vendor unchanged; a text sets it, null clears it
    case 'plan': { const made = await makePlan(write.routineId, write.body); return made.ok ? { ok: true } : { ok: false, words: made.nameTaken ? planNameTakenWords(write.name) : made.words }; } // SHEET-02 (2026-11-29) (PART 3): a one-off made a plan — a taken name said by the name sent · PLANNAME-02 (2026-12-02): `write.type`, the row's TYPE, until then
    case 'split': return savedOf(await splitDay(write.routineId, { day: write.day, reach: write.reach, change: write.change })); // ROW-02 (2026-11-30) (PART 2): a day of a repeating plan split off — the routines PATCH's split
    default: { const none: never = write; throw new Error(`cellSaves: no writer for ${JSON.stringify(none)}`); }
  }
}

/** ROW-02 (2026-11-30) (PART 2): an answer to a day's question — the write it names (the split; on the plan's first day, every day after, the cell's own write to the whole plan) through its writer. A refusal is the route's words, nothing changed then; a request that never reached the route, its words too. */
export async function saveDayCell(write: PlanCellWrite): Promise<CellSave> {
  try {
    return await writePlan(write);
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** A plan cell — START, END, LOCATION, CATEGORY, TYPE, BUDGET on a one-off; INSTAGRAM TAG and ITEMS with the row's vendor: read by the rule, written by its writer. */
export async function savePlanCell(row: LedgerSheetRow, editing: LedgerEditingPlan, column: TypedColumn, text: string): Promise<CellSave> {
  try {
    const read = planCellWrite(row, editing, column, text);
    if (!read.ok) return { ok: false, words: read.words };
    return await writePlan(read.write);
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** The book's vendors for an open VENDOR cell: still reading, read, or not readable — said in the read's words, never taken as none. */
export type CellVendors = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly vendors: readonly PasteVendor[] } | { readonly kind: 'failed'; readonly words: string };

/** The vendors, read once when a VENDOR cell opens — the directory's list by the paste's own rule. */
export async function readCellVendors(): Promise<CellVendors> {
  try {
    const read = await readVendors();
    return read.ok ? { kind: 'read', vendors: read.value } : { kind: 'failed', words: read.words };
  } catch (error) {
    return { kind: 'failed', words: wordsOf(error) };
  }
}

/** VENDOR, this row: blank → the vendor at the row's address cleared; one of the book's → set at the row's address; a new one → added to the book, then set. */
export async function saveVendorCell(row: LedgerSheetRow, editing: LedgerEditingPlan, text: string, vendors: CellVendors): Promise<CellSave> {
  const at = { kind: row.address.kind, id: row.address.id, instant: row.address.instant };
  const name = text.trim().replace(/\s+/g, ' ');
  try {
    if (name === '') return savedOf(await clearVendor(at));
    if (vendors.kind === 'reading') return { ok: false, words: VENDORS_LOADING_WORDS };
    if (vendors.kind === 'failed') return { ok: false, words: vendors.words };
    const picked = pastedVendorOf(name, { id: editing.entityId }, vendors.vendors);
    if (picked.kind === 'own') { const isVia = vendorCellRefusal(editing, picked.id); if (isVia !== null) return { ok: false, words: isVia }; return savedOf(await setVendor({ ...at, vendorId: picked.id })); } // VIA-01 (2026-11-30): never the row's own booked via — refused by name, nothing sent
    if (picked.kind !== 'new') throw new Error(`cellSaves: a typed vendor is the book's own or new — the rule answered ${picked.kind}`);
    const added = await addVendor(editing.entityId, picked.name);
    if (!added.ok) return { ok: false, words: added.words };
    const set = await setVendor({ ...at, vendorId: added.value.vendorId });
    return set.ok ? { ok: true } : { ok: false, words: vendorAddedNotSetWords(picked.name, set.words) };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/**
 * VIA-01 (Alex, 2026-11-30): BOOKED VIA, this row's vendor row — as VENDOR is typed: blank → its booked via cleared; one of the book's → set beside the
 * row's vendor; a new one → added to the book, then set. Where it is written is the rule's (ledger.ts viaCellAt — the vendor row at its grain, the row's
 * vendor unchanged); with no vendor, or the row's own vendor picked, refused in its words before any write.
 */
export async function saveViaCell(row: LedgerSheetRow, editing: LedgerEditingPlan, text: string, vendors: CellVendors): Promise<CellSave> {
  const name = text.trim().replace(/\s+/g, ' ');
  try {
    const at = viaCellAt(row, editing);
    if (!at.ok) return { ok: false, words: at.words };
    if (name === '') return savedOf(await setVendor({ ...at.address, vendorId: at.vendorId, bookedViaId: null }));
    if (vendors.kind === 'reading') return { ok: false, words: VENDORS_LOADING_WORDS };
    if (vendors.kind === 'failed') return { ok: false, words: vendors.words };
    const picked = pastedVendorOf(name, { id: editing.entityId }, vendors.vendors);
    if (picked.kind === 'own') {
      const isVendor = viaCellRefusal(editing, picked.id);
      if (isVendor !== null) return { ok: false, words: isVendor };
      return savedOf(await setVendor({ ...at.address, vendorId: at.vendorId, bookedViaId: picked.id }));
    }
    if (picked.kind !== 'new') throw new Error(`cellSaves: a typed booked via is the book's own or new — the rule answered ${picked.kind}`);
    const added = await addVendor(editing.entityId, picked.name);
    if (!added.ok) return { ok: false, words: added.words };
    const set = await setVendor({ ...at.address, vendorId: at.vendorId, bookedViaId: added.value.vendorId });
    return set.ok ? { ok: true } : { ok: false, words: vendorAddedNotSetWords(picked.name, set.words) };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

// ROWPLACE-01 (2026-11-30): saveTripCell stood here — a trip cell, written by the stays' one writer; CITY · REGION · COUNTRY are plan cells now (savePlanCell).

/** A cell's save, by its column and its row's entries — the record's cells, and ITEMS's first record, by the record's rule; VENDOR by its box; the rest by the plan's rule, CITY · REGION · COUNTRY among them (ROWPLACE-01, 2026-11-30 — the trip's cells by the trip's rule until then). A cell saved on a row that cannot take it is the frame's error, thrown by name. */
export function saveCell(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing, column: TypedColumn, text: string, vendors: CellVendors, now: Date): Promise<CellSave> {
  if (isRecordCell(column, recording) || (column === 'description' && itemsWritesRecord(row, recording))) {
    if (!recording.takes) throw new Error(`cellSaves: ${column} of ${row.key} is the record's, and the row takes no record`);
    return saveRecordCell(row, recording, column, text, now);
  }
  if (!editing.plan) throw new Error(`cellSaves: ${column} of ${row.key} is the plan's, and the row has none to change`);
  if (isHostColumn(column)) return saveHostCell(row, editing, text, now); // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE — one box, the row's hosted event saved whole
  return column === 'vendor' ? saveVendorCell(row, editing, text, vendors) : column === 'bookedVia' ? saveViaCell(row, editing, text, vendors) : savePlanCell(row, editing, column, text); // VIA-01 (2026-11-30): BOOKED VIA by its box, as VENDOR
}

/** A row's ✕, asked and answered: its routine deleted, or its record cleared. A refusal is the route's words; nothing is changed then. ROW-01 (2026-11-29): or a day of a repeating plan removed — `after`, every day after it too — through the routines PATCH's remove (removeDay); `after` on a row with no days after is the frame's error, thrown by name (PART 1 answered the day's ✕ with its refusal, nothing sent, until PART 3). */
export async function deleteRow(target: RowDelete, after: boolean): Promise<CellSave> {
  try {
    if (target.kind === 'day') return savedOf(await removeDay(target.routineId, target.day, after));
    if (after) throw new Error(`cellSaves: every day after is a repeating plan's — a ${target.kind}'s ✕ has no day after`);
    if (target.kind === 'routine') return savedOf(await deleteRoutine(target.routineId));
    const answer = await clearStopRecord(target.held.id);
    return answer.ok ? { ok: true } : { ok: false, words: answer.message };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

// ── CAL-EDIT (2026-12-07): A TIME ROW'S BOX ON THE CALENDAR ─────────────────
//
// The panel of a Time tile on the calendar (src/components/hub/TimeRowBox.tsx) writes the row's record and its WHY — the two writes the sheet
// makes for those cells, by the same rules and through the same writers: the record by the record form's rule (ledger.ts recordInput, at the
// row's own address with its `recording` entry and the clock handed in) and its one writer (setStopRecord); WHY by the plan's rule
// (ledger.ts planCellWrite) and its writer (writePlan's 'why' — setVendor, at the row's vendor grain). BOTH RULES READ FIRST: a refusal of
// either, or what either throws by name, is said in its words and nothing is sent. Then the record, then WHY: a route's refusal, or a request
// that never reached it, stops there in its words, `restSaved` saying whether anything was already written. Nothing is retried, nothing
// rolled back, nothing stored. A record handed for a row that takes none, or WHY for a row with no plan, is the caller's error, thrown by name.
// EVENTRSVP-01 (2026-12-24): AND THE ROW'S HOSTED EVENT, THIRD. The box may hand the row's hosted event too (TimeBoxHost — a clear, or the text
// of the sheet's own box to set it by), and it is written as the sheet writes it: its rule (ledger.ts hostCellWrite, with the clock handed in)
// is read with the other two, before anything is sent — a clear reads none — and after the record and WHY the event goes through the sheet's
// own two saves, below (saveHostCell, clearHostCell). An event handed for a row with no plan is the caller's error, thrown by name; a call that
// hands none reads and writes nothing of one. `recordSaved` — whether the record was already written — stood where `restSaved` stands until then.

/** What a Time row's box hands to be written (src/lib/hub/timeBox.ts timeBoxWrites): the record's draft and WHY's text — each null when unchanged. */
export interface TimeBoxWrite {
  readonly record: RecordDraft | null;
  readonly why: string | null;
}
/** EVENTRSVP-01 (2026-12-24): what a Time row's box hands of the row's hosted event (src/lib/hub/timeBox.ts timeHostWrite) — a clear, or the sheet's own box's ONE text as typed, to set it by. */
export type TimeBoxHost = { readonly clear: true } | { readonly clear: false; readonly text: string };
/** The box's save: accepted, or refused in words — and whether anything (the record, WHY or both) was written before the refusal. EVENTRSVP-01 (2026-12-24): `restSaved`; until then `recordSaved`, whether the record was. */
export type TimeBoxSave = { readonly ok: true } | { readonly ok: false; readonly words: string; readonly restSaved: boolean };

/** The record by the record form's rule, before anything is sent: its body, or its refusal — the rule's, or what it throws by name — in words. */
function timeRecordRead(row: LedgerSheetRow, recording: LedgerRecording, draft: RecordDraft, now: Date): { readonly ok: true; readonly body: StopBody } | { readonly ok: false; readonly words: string } {
  if (!recording.takes) throw new Error(`cellSaves: a record is handed for ${row.key}, and the row takes no record`);
  try {
    const read = recordInput(draft, row.address, recording, now);
    return read.ok ? { ok: true, body: read.body } : { ok: false, words: read.message };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** WHY by the plan's rule, before anything is sent: its write, or its refusal — the rule's, or what it throws by name — in words. */
function timeWhyRead(row: LedgerSheetRow, editing: LedgerEditing, typed: string): PlanCellRead {
  if (!editing.plan) throw new Error(`cellSaves: ${headWordOf('why')} is handed for ${row.key}, and the row has no plan to change`);
  try {
    return planCellWrite(row, editing, 'why', typed);
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** The hosted event, read before anything is sent: the row's plan entry and the text to set it by (null for a clear), or the refusal in words. */
type TimeHostRead = { readonly ok: true; readonly editing: LedgerEditingPlan; readonly text: string | null } | { readonly ok: false; readonly words: string };
/** EVENTRSVP-01 (2026-12-24): the hosted event by the sheet's own rule (ledger.ts hostCellWrite, the clock handed in), before anything is sent — its refusal, or what it throws by name, in words. A clear reads no rule. */
function timeHostRead(row: LedgerSheetRow, editing: LedgerEditing, host: TimeBoxHost, now: Date): TimeHostRead {
  if (!editing.plan) throw new Error(`cellSaves: a hosted event is handed for ${row.key}, and the row has no plan to host one`);
  if (host.clear) return { ok: true, editing, text: null };
  try {
    const read = hostCellWrite(row, editing, host.text, now);
    return read.ok ? { ok: true, editing, text: host.text } : { ok: false, words: read.words };
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** A Time row's box, saved: the rules first — the record's, WHY's and the hosted event's — then the record through its one writer, then WHY through its writer, then the event through the sheet's own save or clear. EVENTRSVP-01 (2026-12-24): the event, sixth and null unless handed; until then two rules and two writes. */
export async function saveTimeBox(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing, writes: TimeBoxWrite, now: Date, host: TimeBoxHost | null = null): Promise<TimeBoxSave> {
  const record = writes.record === null ? null : timeRecordRead(row, recording, writes.record, now);
  const why = writes.why === null ? null : timeWhyRead(row, editing, writes.why);
  const event = host === null ? null : timeHostRead(row, editing, host, now);
  if (record !== null && !record.ok) return { ok: false, words: record.words, restSaved: false };
  if (why !== null && !why.ok) return { ok: false, words: why.words, restSaved: false };
  if (event !== null && !event.ok) return { ok: false, words: event.words, restSaved: false };
  if (record !== null) {
    try {
      const answer = await setStopRecord(record.body);
      if (!answer.ok) return { ok: false, words: answer.message, restSaved: false };
    } catch (error) {
      return { ok: false, words: wordsOf(error), restSaved: false };
    }
  }
  if (why !== null) {
    try {
      const saved = await writePlan(why.write);
      if (!saved.ok) return { ok: false, words: saved.words, restSaved: record !== null };
    } catch (error) {
      return { ok: false, words: wordsOf(error), restSaved: record !== null };
    }
  }
  if (event !== null) {
    const saved = event.text === null ? await clearHostCell(row) : await saveHostCell(row, event.editing, event.text, now);
    if (!saved.ok) return { ok: false, words: saved.words, restSaved: record !== null || why !== null };
  }
  return { ok: true };
}

// ── HOST-03 (Alex, 2026-12-18): A ROW'S HOSTED EVENT, SET AND CLEARED FROM ITS ROW ──────────────────────────
//
// HOST · SPOTS · RSVP BY · INVITE open ONE box that holds the row's event whole (HostBox.tsx). Its text is read by the sheet's rule (ledger.ts
// hostCellWrite — the body, or the rule's refusal before anything is sent: an event's one rule reads it there, with the clock handed in), and
// the body goes through its writer (ledgerWrites.ts setHostedEvent). A pick of no mode on a row that holds an event is a clear, asked
// first by the frame: the event at the row's own address, through clearHostedEvent. A refusal, what a rule throws by name, and a request that
// never reached the route all come back as words for the line beneath. Nothing is retried, nothing rolled back, nothing stored.

/** The four cells of a row's hosted event: the box's text read by the rule, then the event set whole through its writer. */
export async function saveHostCell(row: LedgerSheetRow, editing: LedgerEditingPlan, text: string, now: Date): Promise<CellSave> {
  try {
    const read = hostCellWrite(row, editing, text, now);
    if (!read.ok) return { ok: false, words: read.words };
    return savedOf(await setHostedEvent(read.body));
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}

/** A clear — the event at the row's own address cleared through its writer, once the frame has asked. */
export async function clearHostCell(row: LedgerSheetRow): Promise<CellSave> {
  try {
    return savedOf(await clearHostedEvent(row.address));
  } catch (error) {
    return { ok: false, words: wordsOf(error) };
  }
}
