'use client';

/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE STATE OF THE GUEST HOME PAGE'S FIVE FORMS (src/components/front-page/FrontServices.tsx,
 * and FrontCard.tsx for the card step). Until then it was FRONT-PAGE-01's: four forms, of one step each.
 *
 * FOR EACH SERVICE: its answers, so a look at another row keeps them; its step, which is the form, the card, or sent; whether its button
 * was pressed with something missing; the request it has in, by its key, its seal and the exact body it was sent with; and what was picked
 * under How did you find me. One name, email, business, site and phone for the five, with the field no visitor sees.
 *
 * THE BUTTON FIRST ASKS WHAT IS MISSING. With anything missing nothing is sent, and the keys go back to the form, which puts the focus on
 * the first.
 *
 * THE REQUEST GOES BEFORE ANY CARD IS ASKED FOR. What was not asked and what was left empty are not in it, and no price is. One that is
 * word for word the one already kept is not sent again: the form goes on to its next step. A changed one names the one before it, by its
 * key and its seal, so that the server can shut that one's order.
 *
 * A FORM AT ITS CARD goes back to its questions when what it would send is no longer what it sent.
 *
 * TWO ADDRESSES AND ONE FETCH. The request goes to PROPOSALS_API (src/hooks/useProposalForm.ts); a card's stand-in, and how the visitor
 * found the site, to FRONT_ADD_API. A refusal is shown in the route's own words, under the form it belongs to, its issues after them.
 */

import { useState } from 'react';
import { PROPOSALS_API } from '@/hooks/useProposalForm';
import { chargeWords, firstAnswers, frontMissing, frontWho, pressAnswer, sentAnswers, typeAnswer, type FrontAnswers, type FrontWho } from '@/lib/frontServices';
import { FORM_WORDS, FRONT_NEEDS, type FrontNeed } from '@/lib/proposalNeeds';
import { SERVICE_TERMS_DAY } from '@/lib/serviceTerms';

/** Where something is added to a request that is in. */
export const FRONT_ADD_API = `${PROPOSALS_API}/add`;

export class FrontRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontRequestError';
  }
}

/** Who asks, and the field no visitor sees or fills. */
export type FrontTyped = FrontWho & { readonly website: string };

export type FrontStep = 'form' | 'card' | 'sent';

/** One service's form. */
export interface FrontForm {
  readonly answers: FrontAnswers;
  readonly step: FrontStep;
  /** Its button was pressed with something missing: each question left says so, until it is answered. */
  readonly pressed: boolean;
  /** The request it has in, and the body that was sent for it, word for word. */
  readonly kept: { readonly id: string; readonly seal: string; readonly body: string } | null;
  readonly found: string | null;
}

/** All that leaves the card step: Stripe's name for the card, its brand and its last four digits. */
export interface FrontCardSaved {
  readonly paymentMethod: string;
  readonly brand: string;
  readonly last4: string;
}

interface FrontRequestState {
  readonly forms: Readonly<Record<FrontNeed, FrontForm>>;
  readonly who: FrontTyped;
  /** The form that has something on its way. */
  readonly sending: FrontNeed | null;
  readonly error: { readonly need: FrontNeed; readonly words: string } | null;
}

/** What the forms draw from, and what they can do. */
export interface FrontRequest extends FrontRequestState {
  readonly press: (need: FrontNeed, key: string, answer: string) => void;
  readonly type: (need: FrontNeed, key: string, text: string) => void;
  readonly write: (field: keyof FrontTyped, text: string) => void;
  /** The form's button: what is missing, by key, in order; or nothing, and the request is on its way. */
  readonly send: (need: FrontNeed) => readonly string[];
  /** From the card to the questions. */
  readonly back: (need: FrontNeed) => void;
  readonly card: (need: FrontNeed, saved: FrontCardSaved) => Promise<void>;
  readonly find: (need: FrontNeed, found: string) => Promise<void>;
  /** From sent to the form, as it was left. */
  readonly again: (need: FrontNeed) => void;
}

/** The body the route reads: who asks, as this service asks it, and the answers it leads to. No price is in it. */
export function frontRequestBody(need: FrontNeed, who: FrontTyped, answers: FrontAnswers): Readonly<Record<string, unknown>> {
  const asks = frontWho(need, answers).map(({ field }) => [field, who[field].trim()] as const).filter(([, text]) => text !== '');
  return { ...Object.fromEntries(asks), need, answers: sentAnswers(need, answers), website: who.website };
}

/** The forms as the page opens: what is marked, and nothing typed. */
export function frontRequestStart(today: string): FrontRequestState {
  const form = (need: FrontNeed): FrontForm => ({ answers: firstAnswers(need, today), step: 'form', pressed: false, kept: null, found: null });
  return {
    forms: Object.fromEntries(FRONT_NEEDS.map((need) => [need, form(need)])) as Record<FrontNeed, FrontForm>,
    who: { name: '', email: '', business: '', web: '', phone: '', website: '' },
    sending: null,
    error: null,
  };
}

const withForm = (state: FrontRequestState, need: FrontNeed, over: Partial<FrontForm>): FrontRequestState => ({ ...state, forms: { ...state.forms, [need]: { ...state.forms[need], ...over } } });
/** One form at another step, and the refusal it stood under gone with the step. */
const atStep = (state: FrontRequestState, need: FrontNeed, step: FrontStep): FrontRequestState => ({ ...withForm(state, need, { step }), error: state.error?.need === need ? null : state.error });
/** What a form would send now, word for word. */
const bodyNow = ({ forms, who }: FrontRequestState, need: FrontNeed): string => JSON.stringify(frontRequestBody(need, who, forms[need].answers));
/** After a change: every form at its card whose words are no longer the ones it sent is back at its questions. */
const settled = (state: FrontRequestState): FrontRequestState => FRONT_NEEDS.reduce((all, need) => (all.forms[need].step === 'card' && all.forms[need].kept?.body !== bodyNow(all, need) ? atStep(all, need, 'form') : all), state);

/** The forms' state, for the day the page was handed (YYYY-MM-DD). */
export function useFrontRequest(today: string): FrontRequest {
  const [state, setState] = useState<FrontRequestState>(() => frontRequestStart(today));
  const { forms, who, sending } = state;

  /** EVERY SEND: what the route answered, or null when it refused and its refusal stands under this form. */
  const post = async (need: FrontNeed, address: string, body: object): Promise<Readonly<Record<string, unknown>> | null> => {
    setState((now) => ({ ...now, sending: need, error: null }));
    let answer: Readonly<Record<string, unknown>> | null = null;
    let refusal = '';
    try {
      const res = await fetch(address, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.ok && data !== null) answer = data;
      else refusal = `${data?.error ?? `${FORM_WORDS.failed} (${res.status})`}${Array.isArray(data?.issues) ? ` (${data.issues.join('; ')})` : ''}`;
    } catch (err) {
      refusal = err instanceof Error ? err.message : FORM_WORDS.network;
    }
    setState((now) => ({ ...now, sending: null, error: answer === null ? { need, words: refusal } : null }));
    return answer;
  };

  /** The request this form has in, which a card or an answer is added to. */
  const keptOf = (need: FrontNeed): NonNullable<FrontForm['kept']> => {
    const { kept } = forms[need];
    if (kept === null) throw new FrontRequestError(`useFrontRequest: ${need} has no request in, so there is nothing to add to`);
    return kept;
  };

  const request = async (need: FrontNeed): Promise<void> => {
    const { answers, kept } = forms[need];
    const body = frontRequestBody(need, who, answers);
    const words = JSON.stringify(body);
    const next: FrontStep = chargeWords(need, answers) === null ? 'sent' : 'card';
    if (kept !== null && kept.body === words) {
      setState((now) => atStep(withForm(now, need, { pressed: false }), need, next));
      return;
    }
    const answer = await post(need, PROPOSALS_API, kept === null ? body : { ...body, replaces: { id: kept.id, seal: kept.seal } });
    if (answer === null) return;
    const { id, seal } = answer;
    setState((now) => {
      // an answer that hands back no key: there is nothing to add a card to
      if (typeof id !== 'string' || typeof seal !== 'string') return withForm(now, need, { step: 'sent', pressed: false });
      // what was changed while it was on its way is not in it, so the form stays, to be sent again
      const step = bodyNow(now, need) === words ? next : 'form';
      return withForm(now, need, { step, pressed: false, kept: { id, seal, body: words }, found: null });
    });
  };

  return {
    ...state,
    press: (need, key, answer) => setState((now) => settled(withForm(now, need, { answers: pressAnswer(need, now.forms[need].answers, key, answer, today) }))),
    type: (need, key, text) => setState((now) => settled(withForm(now, need, { answers: typeAnswer(need, now.forms[need].answers, key, text) }))),
    write: (field, text) => setState((now) => settled({ ...now, who: { ...now.who, [field]: text } })),
    send: (need) => {
      const missing = frontMissing(need, forms[need].answers, who);
      if (missing.length > 0) setState((now) => withForm(now, need, { pressed: true }));
      else if (sending === null) void request(need);
      return missing;
    },
    back: (need) => setState((now) => atStep(now, need, 'form')),
    card: async (need, saved) => {
      const { id, seal } = keptOf(need);
      const answer = await post(need, FRONT_ADD_API, { id, seal, card: saved, charge: chargeWords(need, forms[need].answers), terms: SERVICE_TERMS_DAY });
      // a form that went back to its questions meanwhile stays there
      if (answer !== null) setState((now) => (now.forms[need].step === 'card' ? atStep(now, need, 'sent') : now));
    },
    find: async (need, found) => {
      // one at a time: an answer is marked once it is kept, so a press while another is on its way marks nothing
      if (sending !== null) return;
      const { id, seal } = keptOf(need);
      const answer = await post(need, FRONT_ADD_API, { id, seal, found });
      if (answer !== null) setState((now) => withForm(now, need, { found }));
    },
    again: (need) => setState((now) => atStep(now, need, 'form')),
  };
}
