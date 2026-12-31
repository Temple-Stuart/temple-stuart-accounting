'use client';

/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — THE REQUESTS OF THE GUEST HOME PAGE, first on /crm, for the platform owner alone:
 * what each one is, how it stands, and what can be pressed. Drawn as design-refs/service-pay-02/Requests-Reference.html draws it, on the
 * app's own classes (src/lib/ds.ts).
 *
 * IT DECIDES NOTHING. What can be pressed is actsOf's, and the sum on a button is dueOf's (src/lib/orders/orders.ts); the server asks the
 * same two before it does anything, and a press carries the sum its button showed. Every word is src/lib/orders/orderWords.ts's.
 *
 * A PRESS THAT CHARGES OR EMAILS ASKS ONCE, and one card asks at a time. A double click only asks: the yes stands where the button stood that
 * asked, so an answer in the half second after its question is not taken. While a press is on its way nothing else can be pressed, and after
 * its answer the requests are read again. Where no answer came back at all nothing more can be pressed until the page is loaded again: what
 * became of the press is not known here.
 *
 * It reads GET /api/crm/orders, draws nothing until that has answered, and nothing for anyone but the owner. A read that failed is said.
 */

import { useEffect, useState } from 'react';
import { readJson } from '@/components/workbench/operations/workShared';
import { CONTROL, SURFACE } from '@/lib/ds';
import { CANNOT, REQUESTS_WORDS, askWords, buttonWords, lineWords, priceWords, stripePage, whatWords, type Line } from '@/lib/orders/orderWords';
import { actsOf, dueOf, priceOf, type Due, type OrderAct, type RequestShown } from '@/lib/orders/orders';

export const REQUESTS_API = '/api/crm/orders';

type RequestsRead =
  | { readonly kind: 'loading' }
  | { readonly kind: 'failed'; readonly words: string }
  | { readonly kind: 'loaded'; readonly ownerOnly: boolean; readonly requests: readonly RequestShown[]; readonly mail: boolean };

/** What is in the boxes of one card. */
interface Typed {
  readonly once: string;
  readonly month: string;
  readonly hours: string;
}
interface Asking {
  readonly id: string;
  readonly act: OrderAct;
  /** The instant it asked, in milliseconds. */
  readonly at: number;
}
interface Said {
  readonly id: string;
  readonly words: string;
}

const TONE: Readonly<Record<NonNullable<Line['tone']>, string>> = { good: 'font-medium text-green-700', bad: 'font-medium text-red-800' };
const FOOT_LINE = 'flex-[1_1_280px]';
const BUTTON = 'max-[640px]:min-h-11 max-[640px]:flex-[1_1_100%]';
const SOLID = `${CONTROL.primaryButton} ${BUTTON}`;
const GHOST = `${CONTROL.ghostButton} disabled:opacity-50 ${BUTTON}`;
const LINK = 'text-brand-purple underline';
/** How soon after a question an answer is still the second half of the double click that asked it. */
const DOUBLE_CLICK_MS = 500;

const wholeDollars = (cents: number | null): string => (cents === null ? '' : String(cents / 100));
/** What the boxes hold before anything is typed: a price the owner sent, while its link is out. */
const heldBy = (request: RequestShown): Typed =>
  request.state === 'linked' && request.priced_at !== null
    ? { once: wholeDollars(request.once_cents), month: wholeDollars(request.month_cents), hours: '' }
    : { once: '', month: '', hours: '' };

/** The sum a press would carry: what is due, or what the boxes come to. */
function dueFor(act: OrderAct, request: RequestShown, typed: Typed): Due | null {
  if (act === 'price') return priceOf(request.need, typed.once, typed.month)?.due ?? null;
  return act === 'hours' ? dueOf(request, typed.hours) : dueOf(request);
}

/** What one act is sent with, beside its name and the request's id. */
function sentWith(act: OrderAct, due: Due | null, { once, month, hours }: Typed): Record<string, unknown> {
  switch (act) {
    case 'charge':
    case 'link': return { cents: due?.cents };
    case 'hours': return { hours, cents: due?.cents };
    case 'price': return { once, month };
    default: return {};
  }
}

/** One box. */
function Box({ words, value, disabled, onType }: { readonly words: string; readonly value: string; readonly disabled: boolean; readonly onType: (value: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-text-secondary max-[640px]:flex-[1_1_100%] max-[640px]:justify-between">
      {words}
      <input type="text" inputMode="decimal" className={`${CONTROL.input} w-24`} value={value} disabled={disabled} maxLength={20} onChange={(e) => onType(e.target.value)} />
    </label>
  );
}

/** ONE REQUEST. Its foot is how it stands and what can be pressed, or the question a press asks first. */
export function RequestCard({ request, typed, asking, askedAt, busy, said, onType, onAsk, onSend, onNotYet }: {
  readonly request: RequestShown;
  readonly typed: Typed;
  /** The press that asks its question now, if one of this card's does; and since when. */
  readonly asking: OrderAct | null;
  readonly askedAt: number | null;
  readonly busy: boolean;
  readonly said: string | null;
  readonly onType: (typed: Typed) => void;
  readonly onAsk: (act: OrderAct) => void;
  readonly onSend: (act: OrderAct) => void;
  readonly onNotYet: () => void;
}) {
  const { name, business, email, phone, web, answers, state } = request;
  const acts = actsOf(request);
  const price = priceWords(request);
  const line = lineWords(request);
  const question = asking === null ? null : askWords(asking, request, dueFor(asking, request, typed));
  const paidFor = request.paid !== null && request.stripe_customer !== null ? stripePage(request.stripe_customer) : null;
  /** Nothing is typed in the boxes this press reads. */
  const empty = (act: OrderAct): boolean => (act === 'price' && typed.once.trim() === '' && typed.month.trim() === '') || (act === 'hours' && dueFor(act, request, typed) === null);
  /** An answer to the question, unless it comes with the press that asked it. */
  const answered = (take: () => void) => (): void => { if (askedAt !== null && Date.now() - askedAt >= DOUBLE_CLICK_MS) take(); };
  return (
    <article className={SURFACE.card} data-request={state}>
      <div className="flex justify-between gap-6 px-5 pt-4 max-[640px]:flex-col max-[640px]:gap-2">
        <div className="text-text-secondary [overflow-wrap:anywhere]">
          <h3 className="text-base font-semibold text-text-primary">{name}</h3>
          {business !== null && <p>{business}</p>}
          <p><a className={LINK} href={`mailto:${email}`}>{email}</a>{[phone, web].map((way) => (way === null ? '' : ` · ${way}`)).join('')}</p>
        </div>
        <div className="flex-none text-right tabular-nums text-text-secondary max-[640px]:text-left">
          <b className="text-base font-semibold text-text-primary">{price.sum}</b>
          {price.more !== null && <p>{price.more}</p>}
        </div>
      </div>
      <p className="px-5 pt-2 text-text-muted">{whatWords(request)}</p>
      {answers.length > 0 && (
        <details className="px-5 pt-2" open={state === 'open' || state === 'ready'}>
          <summary className="w-max cursor-pointer font-medium text-brand-purple">{REQUESTS_WORDS.answers}</summary>
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-6 gap-y-3 pt-2.5">
            {answers.map(({ key, question: asked, answer }) => (
              <div key={key}>
                <dt className="text-xs text-text-muted">{asked}</dt>
                <dd className="whitespace-pre-line font-medium [overflow-wrap:anywhere]">{answer}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-border-light px-5 py-3">
        {asking !== null && question !== null ? (
          <>
            <p className={FOOT_LINE}>{question.question}</p>
            <button type="button" className={SOLID} disabled={busy} onClick={answered(() => onSend(asking))}>{question.yes}</button>
            <button type="button" className={GHOST} disabled={busy} onClick={answered(onNotYet)}>{REQUESTS_WORDS.notYet}</button>
          </>
        ) : (
          <>
            <p className={line.tone === null ? FOOT_LINE : `${FOOT_LINE} ${TONE[line.tone]}`}>{line.words}</p>
            {acts.includes('price') && <Box words={REQUESTS_WORDS.onceBox} value={typed.once} disabled={busy} onType={(once) => onType({ ...typed, once })} />}
            {acts.includes('price') && <Box words={REQUESTS_WORDS.monthBox} value={typed.month} disabled={busy} onType={(month) => onType({ ...typed, month })} />}
            {acts.includes('hours') && <Box words={REQUESTS_WORDS.hoursBox} value={typed.hours} disabled={busy} onType={(hours) => onType({ ...typed, hours })} />}
            {paidFor !== null && <a className={LINK} href={paidFor} target="_blank" rel="noopener noreferrer">{REQUESTS_WORDS.openStripe}</a>}
            {request.link_url !== null && <a className={LINK} href={request.link_url} target="_blank" rel="noopener noreferrer">{REQUESTS_WORDS.openLink}</a>}
            {acts.map((act, i) => (
              <button key={act} type="button" className={i === 0 && act !== 'close' ? SOLID : GHOST} disabled={busy || empty(act)} onClick={() => onAsk(act)} data-act={act}>
                {buttonWords(act, request, dueFor(act, request, typed))}
              </button>
            ))}
          </>
        )}
      </div>
      {said !== null && <p role="alert" className="px-5 pb-3.5 text-red-800">{said}</p>}
    </article>
  );
}

/** What the route answered a press with; null where nothing that can be read came back. */
async function sendPress(body: Record<string, unknown>): Promise<{ readonly ok: boolean; readonly said: string | null } | null> {
  try {
    const answer = (await (await fetch(REQUESTS_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json()) as { ok?: boolean; said?: string | null; error?: string; message?: string };
    // What a press came to holds said, null where there is nothing to say. Anything else is a refusal or a failure, by its own words.
    return answer.said === undefined ? { ok: false, said: String(answer.message ?? answer.error) } : { ok: answer.ok === true, said: answer.said };
  } catch {
    return null;
  }
}

export default function CrmRequests() {
  const [read, setRead] = useState<RequestsRead>({ kind: 'loading' });
  const [asking, setAsking] = useState<Asking | null>(null);
  const [typed, setTyped] = useState<Readonly<Record<string, Typed>>>({});
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);

  const readAll = async () => {
    try {
      const body = await readJson(REQUESTS_API, 'The requests');
      setRead({ kind: 'loaded', ownerOnly: body.ownerOnly === true, requests: (body.requests ?? []) as readonly RequestShown[], mail: body.mail === true });
    } catch (e) {
      setRead({ kind: 'failed', words: e instanceof Error ? e.message : String(e) });
    }
  };
  useEffect(() => { void readAll(); }, []);

  if (read.kind === 'loading') return null;
  if (read.kind === 'failed') return <p role="alert" className="text-sm text-red-800" data-requests-failed>{[...(said === null ? [] : [said.words]), REQUESTS_WORDS.failed(read.words)].join(' ')}</p>;
  if (read.ownerOnly) return null;

  const typedOn = (request: RequestShown): Typed => typed[request.id] ?? heldBy(request);
  const send = async (request: RequestShown, act: OrderAct) => {
    const { id } = request;
    const boxes = typedOn(request);
    setBusy(true);
    setSaid(null);
    const answer = await sendPress({ act, id, ...sentWith(act, dueFor(act, request, boxes), boxes) });
    setAsking(null);
    // What became of it is not known, so nothing more is pressed on this page.
    if (answer === null) { setSaid({ id, words: REQUESTS_WORDS.noAnswer }); return; }
    if (answer.said !== null) setSaid({ id, words: answer.said });
    // What was typed stays only where the press was not carried through, to be tried again.
    if (answer.ok) setTyped((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
    await readAll();
    setBusy(false);
  };
  /** A press that charges or emails asks first; a price that is none is said, and asks nothing. */
  const ask = (request: RequestShown, act: OrderAct) => {
    const due = dueFor(act, request, typedOn(request));
    if (act === 'price' && due === null) { setAsking(null); setSaid({ id: request.id, words: CANNOT.notAPrice }); return; }
    if (askWords(act, request, due) === null) { void send(request, act); return; }
    setSaid(null);
    setAsking({ id: request.id, act, at: Date.now() });
  };

  const { requests, mail } = read;
  return (
    <section className="space-y-3 text-sm text-text-primary" data-requests>
      <h2 className="text-sm font-semibold">{REQUESTS_WORDS.title}</h2>
      {!mail && <p role="alert" className="text-red-800">{REQUESTS_WORDS.mailOff}</p>}
      {said !== null && !requests.some(({ id }) => id === said.id) && <p role="alert" className="text-red-800">{said.words}</p>}
      {requests.length === 0 && <p className="text-text-muted">{REQUESTS_WORDS.none}</p>}
      {requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          typed={typedOn(request)}
          asking={asking?.id === request.id ? asking.act : null}
          askedAt={asking?.id === request.id ? asking.at : null}
          busy={busy}
          said={said?.id === request.id ? said.words : null}
          onType={(boxes) => setTyped((all) => ({ ...all, [request.id]: boxes }))}
          onAsk={(act) => ask(request, act)}
          onSend={(act) => void send(request, act)}
          onNotYet={() => setAsking(null)}
        />
      ))}
    </section>
  );
}
