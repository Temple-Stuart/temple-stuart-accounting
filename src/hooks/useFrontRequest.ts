'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE STATE OF THE GUEST HOME PAGE'S FOUR FORMS (src/components/front-page/FrontServices.tsx).
 *
 * One set of answers for each service, so a look at another row keeps them; one name, one email and one business for the four; the field
 * no visitor sees; the service whose request is on its way; the services whose request was sent; and the error, with the service it
 * belongs to.
 *
 * ONE REQUEST, on a press of a form's button and never before: one POST to the public route (PROPOSALS_API, src/hooks/useProposalForm.ts),
 * whose body is the one that route reads. The fee is not in it: the route takes no price from a visitor. A refusal is shown in the route's
 * own words, its issues after them, as the older form shows it.
 */

import { useState } from 'react';
import { PROPOSALS_API } from '@/hooks/useProposalForm';
import { firstAnswers, pressAnswer, type FrontAnswers } from '@/lib/frontServices';
import { FORM_WORDS, FRONT_NEEDS, type FrontNeed } from '@/lib/proposalNeeds';

/** Who asks, and the field no visitor sees or fills. */
export interface FrontWho {
  readonly name: string;
  readonly email: string;
  readonly business: string;
  readonly website: string;
}

/** What the forms draw from, and their three presses. */
export interface FrontRequest {
  readonly answers: Readonly<Record<FrontNeed, FrontAnswers>>;
  readonly who: FrontWho;
  readonly sending: FrontNeed | null;
  readonly sent: readonly FrontNeed[];
  readonly error: { readonly need: FrontNeed; readonly words: string } | null;
  readonly press: (need: FrontNeed, key: string, answer: string) => void;
  readonly write: (field: keyof FrontWho, text: string) => void;
  readonly send: (need: FrontNeed) => void;
  /** The form again, in the place of its Request sent. */
  readonly again: (need: FrontNeed) => void;
}

/** The body the route reads. */
export function frontRequestBody(need: FrontNeed, who: FrontWho, answers: FrontAnswers) {
  return { name: who.name.trim(), email: who.email.trim(), business: who.business.trim(), need, answers, website: who.website };
}

/** The forms as the page opens: every question on its first answer, and nothing typed. */
export const FRONT_REQUEST_START: Pick<FrontRequest, 'answers' | 'who' | 'sending' | 'sent' | 'error'> = {
  answers: Object.fromEntries(FRONT_NEEDS.map((need) => [need, firstAnswers(need)])) as Record<FrontNeed, FrontAnswers>,
  who: { name: '', email: '', business: '', website: '' },
  sending: null,
  sent: [],
  error: null,
};

export function useFrontRequest(): FrontRequest {
  const [answers, setAnswers] = useState(FRONT_REQUEST_START.answers);
  const [who, setWho] = useState(FRONT_REQUEST_START.who);
  const [sending, setSending] = useState(FRONT_REQUEST_START.sending);
  const [sent, setSent] = useState(FRONT_REQUEST_START.sent);
  const [error, setError] = useState(FRONT_REQUEST_START.error);

  const post = async (need: FrontNeed): Promise<void> => {
    setError(null);
    setSending(need);
    try {
      const res = await fetch(PROPOSALS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(frontRequestBody(need, who, answers[need])),
      });
      const data = await res.json();
      if (!res.ok) {
        const issues = Array.isArray(data?.issues) ? ` (${data.issues.join('; ')})` : '';
        setError({ need, words: `${data?.error ?? `${FORM_WORDS.failed} (${res.status})`}${issues}` });
        return;
      }
      setSent((before) => [...before, need]);
    } catch (err) {
      setError({ need, words: err instanceof Error ? err.message : FORM_WORDS.network });
    } finally {
      setSending(null);
    }
  };

  return {
    answers,
    who,
    sending,
    sent,
    error,
    press: (need, key, answer) => setAnswers((all) => ({ ...all, [need]: pressAnswer(need, all[need], key, answer) })),
    write: (field, text) => setWho((now) => ({ ...now, [field]: text })),
    send: (need) => { void post(need); },
    again: (need) => setSent((before) => before.filter((kept) => kept !== need)),
  };
}
