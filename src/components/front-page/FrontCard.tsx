'use client';

/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE CARD STEP of the guest home page's services: in the fee's place, once the request
 * is in, where its answers have a set price. Stripe saves the card. NOTHING IS CHARGED.
 *
 * STRIPE'S SCRIPT is loaded through next/script, from the address the two travel checkouts use (src/components/trips/CheckoutPanel.tsx,
 * LiteApiFlightCheckoutPanel.tsx), so the page holds one tag of it, whichever opens first. A second tag, from another address, is what
 * once left the hotel checkout waiting for ever: that file's note says how. Two things follow from next/script's own reading of a script
 * it has seen. It says nothing of one that is loaded, so this step starts from window.Stripe where it already stands. And after a script
 * has FAILED, it tells the next one to ask for it that it loaded. So each of its calls is checked against window.Stripe, and a card form
 * that will not come is said to be missing, never waited for.
 *
 * THE THREE BOXES are Stripe's, each in a frame of its own: a card number is never in this page. ZIP is the page's. Submit asks Stripe for
 * a payment method, which asks no bank, holds nothing and charges nothing. Its id, the card's brand and the last four digits are all that
 * leave this file.
 *
 * WITH NO KEY for Stripe on this site, or no script, the step says so, says that the request is in, which it is, and offers the way back.
 */

import { Fragment, useEffect, useRef, useState, type RefObject } from 'react';
import Script from 'next/script';
import type { Stripe, StripeCardNumberElement } from '@stripe/stripe-js';
import type { FrontRequest } from '@/hooks/useFrontRequest';
import { FRONT_CARD_WORDS, FRONT_SERVICE_WORDS } from '@/lib/frontPage';
import { chargeWords, frontFeeWords, type FrontAnswers, type FrontService } from '@/lib/frontServices';
import type { FrontNeed } from '@/lib/proposalNeeds';
import { SERVICE_TERMS_PATH } from '@/lib/serviceTerms';

/** The address of the two travel checkouts, letter for letter: src/lib/frontPageLaw.ts holds the three to be one. */
const STRIPE_JS_SRC = 'https://js.stripe.com/v3';

/** Stripe's three boxes, in their order. */
const BOXES = ['number', 'expiry', 'cvc'] as const;
type Box = (typeof BOXES)[number];
const eachBox = <T,>(of: T): Record<Box, T> => ({ number: of, expiry: of, cvc: of });

/** The look of what Stripe draws, which no stylesheet of the page can reach: the ZIP box's own, from front-page.css. */
const LOOK = {
  classes: { focus: 'fp-on', invalid: 'fp-off' },
  style: {
    base: { color: '#0a1e37', fontFamily: 'Inter, system-ui, sans-serif', fontSize: '15px', lineHeight: '44px', '::placeholder': { color: '#697786' } },
    invalid: { color: '#a3241c' },
  },
};

/** The sum of a fee, and what is charged beside it: over the form's button, and over the card. */
export function FrontSum({ need, answers }: { need: FrontNeed; answers: FrontAnswers }) {
  const { sum, per, plus } = frontFeeWords(need, answers);
  return (
    <div>
      <div className="fp-fee__sum">{sum} <small>{per}</small></div>
      {plus !== null && <div className="fp-fee__plus">{plus}</div>}
    </div>
  );
}

export interface FrontCardViewProps {
  service: FrontService;
  answers: FrontAnswers;
  /** The card form will not come: the step is its one line and the way back. */
  failed: boolean;
  /** Where Stripe draws its three boxes. */
  boxes: Readonly<Record<Box, RefObject<HTMLDivElement>>>;
  zip: string;
  onZip: (zip: string) => void;
  /** The two boxes to tick: the terms, and the charge. */
  agreed: readonly [terms: boolean, charge: boolean];
  onAgree: (agreed: [terms: boolean, charge: boolean]) => void;
  error: string | null;
  /** Everything is given, and nothing is on its way. */
  ready: boolean;
  sending: boolean;
  onSubmit: () => void;
  onBack: () => void;
}

/** The step as it is drawn, and nothing else. */
export function FrontCardView({ service: { need, terms }, answers, failed, boxes, zip, onZip, agreed: [toTerms, toCharge], onAgree, error, ready, sending, onSubmit, onBack }: FrontCardViewProps) {
  const words = FRONT_CARD_WORDS;
  const said = failed ? words.failed : error;
  return (
    <div className="fp-fee">
      <div className="fp-fee__row">
        <FrontSum need={need} answers={answers} />
        {!failed && <span className="fp-fee__by">{words.by}</span>}
      </div>
      {!failed && (
        <Fragment>
          <div className="fp-card3">
            {BOXES.map((box) => <div key={box} data-card={box} ref={boxes[box]} />)}
            <input type="text" name="zip" aria-label={words.zip} placeholder={words.zip} autoComplete="postal-code" maxLength={10} value={zip} onChange={(event) => onZip(event.target.value)} />
          </div>
          <label className="fp-tick">
            <input type="checkbox" checked={toTerms} onChange={() => onAgree([!toTerms, toCharge])} />
            <span />
            <em>{words.agree}{terms !== null && <a href={`${SERVICE_TERMS_PATH}#${terms}`} target="_blank" rel="noopener">{words.terms[terms]}</a>}.</em>
          </label>
          <label className="fp-tick">
            <input type="checkbox" checked={toCharge} onChange={() => onAgree([toTerms, !toCharge])} />
            <span />
            <em>{chargeWords(need, answers)}</em>
          </label>
          <p className="fp-fee__hold">{words.hold}</p>
        </Fragment>
      )}
      {said !== null && <p className="fp-fee__error" role="alert">{said}</p>}
      <div className="fp-acts">
        {!failed && <button className="fp-btn" type="button" disabled={!ready} onClick={onSubmit}>{sending ? FRONT_SERVICE_WORDS.sending : words.submit}</button>}
        <button className="fp-link" type="button" onClick={onBack}>{words.back}</button>
      </div>
    </div>
  );
}

export default function FrontCard({ service, request }: { service: FrontService; request: FrontRequest }) {
  const { need } = service;
  const { answers } = request.forms[need];
  const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const [script, setScript] = useState<'waiting' | 'here' | 'failed'>(() => (typeof window !== 'undefined' && typeof window.Stripe === 'function' ? 'here' : 'waiting'));
  const [complete, setComplete] = useState(() => eachBox(false));
  const [faults, setFaults] = useState(() => eachBox<string | null>(null));
  const [zip, setZip] = useState('');
  const [agreed, setAgreed] = useState<[boolean, boolean]>([false, false]);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const number = useRef<HTMLDivElement>(null);
  const expiry = useRef<HTMLDivElement>(null);
  const cvc = useRef<HTMLDivElement>(null);
  const card = useRef<{ stripe: Stripe; number: StripeCardNumberElement } | null>(null);
  const failed = !key || script === 'failed';

  useEffect(() => {
    if (!key || script !== 'here') return undefined;
    const made: { destroy: () => void }[] = [];
    const changed = (box: Box) => (event: { complete: boolean; error: { message: string } | undefined }): void => {
      setComplete((before) => ({ ...before, [box]: event.complete }));
      setFaults((before) => ({ ...before, [box]: event.error?.message ?? null }));
      setRefusal(null);
    };
    const lost = (): void => setScript('failed');
    try {
      if (typeof window.Stripe !== 'function' || number.current === null || expiry.current === null || cvc.current === null) throw new Error('FrontCard: Stripe, or a box for it to draw in, is not on the page');
      const stripe = window.Stripe(key);
      const elements = stripe.elements();
      const [first, second, third] = [
        elements.create('cardNumber', { ...LOOK, placeholder: FRONT_CARD_WORDS.boxes.number }),
        elements.create('cardExpiry', { ...LOOK, placeholder: FRONT_CARD_WORDS.boxes.expiry }),
        elements.create('cardCvc', { ...LOOK, placeholder: FRONT_CARD_WORDS.boxes.cvc }),
      ];
      made.push(first, second, third);
      first.on('change', changed('number'));
      second.on('change', changed('expiry'));
      third.on('change', changed('cvc'));
      first.on('loaderror', lost);
      first.mount(number.current);
      second.mount(expiry.current);
      third.mount(cvc.current);
      card.current = { stripe, number: first };
    } catch (error) {
      // a key Stripe will not take: named in the console, and the step says the card form did not load
      console.error('FrontCard: Stripe did not draw its boxes:', error);
      lost();
    }
    return () => {
      card.current = null;
      made.forEach((box) => box.destroy());
    };
  }, [key, script]);

  const whole = BOXES.every((box) => complete[box]) && zip.trim() !== '' && agreed.every(Boolean);
  const sending = asking || request.sending === need;

  const submit = async (): Promise<void> => {
    const held = card.current;
    if (held === null) throw new Error('FrontCard: the card is submitted before Stripe drew its boxes');
    setRefusal(null);
    setAsking(true);
    try {
      const { paymentMethod, error } = await held.stripe.createPaymentMethod({
        type: 'card',
        card: held.number,
        billing_details: { name: request.who.name.trim(), email: request.who.email.trim(), address: { postal_code: zip.trim() } },
      });
      if (error !== undefined) setRefusal(error.message ?? error.type);
      else if (!paymentMethod.card) throw new Error('Stripe’s answer names no card');
      else await request.card(need, { paymentMethod: paymentMethod.id, brand: paymentMethod.card.brand, last4: paymentMethod.card.last4 });
    } catch (error) {
      setRefusal(error instanceof Error ? error.message : String(error));
    } finally {
      setAsking(false);
    }
  };

  const arrived = (): void => setScript(typeof window.Stripe === 'function' ? 'here' : 'failed');
  const refused = request.error?.need === need ? request.error.words : null;
  return (
    <Fragment>
      {key && script === 'waiting' && <Script src={STRIPE_JS_SRC} strategy="afterInteractive" onLoad={arrived} onReady={arrived} onError={() => setScript('failed')} />}
      <FrontCardView
        service={service}
        answers={answers}
        failed={failed}
        boxes={{ number, expiry, cvc }}
        zip={zip}
        onZip={setZip}
        agreed={agreed}
        onAgree={setAgreed}
        error={BOXES.map((box) => faults[box]).find((fault) => fault !== null) ?? refusal ?? refused}
        ready={whole && !sending && request.sending === null}
        sending={sending}
        onSubmit={() => { void submit(); }}
        onBack={() => request.back(need)}
      />
    </Fragment>
  );
}
