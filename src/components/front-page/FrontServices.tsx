'use client';

/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE GUEST HOME PAGE'S FIVE SERVICES, one row each: its name and the plus. Pressing a
 * row opens its form under it, where its price is, and shuts the one before; all five stand in the page, shut. Until then they were
 * FRONT-PAGE-01's four, with a price in each row. The words, the questions and the fees are src/lib/frontServices.ts's; what is typed,
 * picked, on its way, sent and refused is src/hooks/useFrontRequest.ts's; the card step is FrontCard.tsx's.
 *
 * A QUESTION IS DRAWN ONLY WHILE THE ANSWERS LEAD TO IT, and so is who asks. The form is noValidate: its button does the asking, not the
 * browser. Pressed with something missing it sends nothing: each one left says so, the fee says how many, and the first of them takes the
 * focus.
 *
 * THREE STEPS. The form, with its fee and its button. The card, in the fee's place, with the questions still over it: a submit does nothing
 * there. Sent, in the form's place: what happens next, how the visitor found the site, and Change my request, which opens the form as it
 * was left.
 */

import { useState, type FormEvent } from 'react';
import { useFrontRequest, type FrontRequest } from '@/hooks/useFrontRequest';
import { FRONT_IDS, FRONT_SERVICE_WORDS } from '@/lib/frontPage';
import {
  FRONT_FOUND, FRONT_SERVICES, LONGEST, WHO_LONGEST, chargeWords, frontFeeWords, frontHint, frontMissing, frontQuestions, frontWho, monthYears, monthsWords, pickedOf, typedIn,
  type FrontField, type FrontQuestion, type FrontService,
} from '@/lib/frontServices';
import type { FrontNeed } from '@/lib/proposalNeeds';
import FrontCard, { FrontSum } from './FrontCard';
import { FrontSign } from './FrontSoftware';

/** The kind of box each of who asks is, and what a browser may fill it with. */
const WHO_BOX: Readonly<Record<FrontField, { readonly type: string; readonly fill: string }>> = {
  name: { type: 'text', fill: 'name' },
  email: { type: 'email', fill: 'email' },
  business: { type: 'text', fill: 'organization' },
  web: { type: 'text', fill: 'url' },
  phone: { type: 'tel', fill: 'tel' },
};

type FormProps = { service: FrontService; request: FrontRequest };

/** Beside what the button found missing. */
const Miss = () => <em className="fp-miss">{FRONT_SERVICE_WORDS.miss}</em>;

/** What this form is missing, once its button was pressed. */
const missedIn = ({ service: { need }, request: { forms, who } }: FormProps): readonly string[] => (forms[need].pressed ? frontMissing(need, forms[need].answers, who) : []);

/** One question: its answers, its months, or the box it is typed in. */
function Question({ service: { need }, request, today, question, missed }: FormProps & { today: string; question: FrontQuestion; missed: boolean }) {
  const { key, words, kind } = question;
  const { answers } = request.forms[need];
  const name = `${need}-${key}`;
  const picked = pickedOf(question, answers);
  const hint = frontHint(question, answers);
  const type = (event: { target: { value: string } }): void => request.type(need, key, event.target.value);
  const press = (answer: string) => ({ name, checked: picked.includes(answer), onChange: () => request.press(need, key, answer) });
  return (
    <fieldset>
      <legend>{words}{missed && <Miss />}</legend>
      {hint !== null && <p className="fp-hint">{hint}</p>}
      {(kind === 'one' || kind === 'many') && (
        <div className="fp-pills">
          {question.answers.map((answer) => <label key={answer} className="fp-pill"><input type={kind === 'one' ? 'radio' : 'checkbox'} {...press(answer)} /><span>{answer}</span></label>)}
        </div>
      )}
      {kind === 'months' && monthYears(today).map(({ year, months }) => (
        <div key={year} className="fp-years">
          <b>{year}</b>
          <div className="fp-pills">
            {months.map(({ month, name: short }) => <label key={month} className="fp-pill fp-pill--month"><input type="checkbox" aria-label={monthsWords([month])} {...press(month)} /><span>{short}</span></label>)}
          </div>
        </div>
      ))}
      {kind === 'line' && <input type="text" maxLength={LONGEST.line} className="fp-box" name={name} aria-label={words} placeholder={question.sample} value={typedIn(question, answers)} onChange={type} />}
      {kind === 'text' && <textarea rows={3} maxLength={LONGEST.text} className="fp-box" name={name} aria-label={words} placeholder={question.sample} value={typedIn(question, answers)} onChange={type} />}
    </fieldset>
  );
}

/** The fee, its button and its note; and under them how many are left, or the refusal. */
export function FrontFee({ service, request }: FormProps) {
  const { need } = service;
  const { answers } = request.forms[need];
  const { note, send } = frontFeeWords(need, answers);
  const left = missedIn({ service, request }).length;
  const refused = request.error?.need === need ? request.error.words : null;
  const said = left > 0 ? FRONT_SERVICE_WORDS.left(left) : refused;
  return (
    <div className="fp-fee">
      <div className="fp-fee__row">
        <FrontSum need={need} answers={answers} />
        <button className="fp-btn" type="submit" disabled={request.sending !== null}>{request.sending === need ? FRONT_SERVICE_WORDS.sending : send}</button>
      </div>
      <p>{note}</p>
      {said !== null && <p className="fp-fee__error" role="alert">{said}</p>}
    </div>
  );
}

/** In the form's place, once it is sent. How the visitor found the site is asked where there is a request to keep it on. */
export function FrontSent({ service: { need }, request }: FormProps) {
  const { answers, kept, found } = request.forms[need];
  const { sent, optional, found: asked, again } = FRONT_SERVICE_WORDS;
  const { name, line } = need === 'ask' ? sent.ask : chargeWords(need, answers) === null ? sent.quote : sent.card;
  return (
    <div className="fp-fee">
      <div className="fp-sent" role="status">
        <FrontSign />
        <strong>{name}</strong>
        <p>{line}</p>
        {kept !== null && (
          <fieldset>
            <legend>{asked} <small>{optional}</small></legend>
            <div className="fp-pills">
              {FRONT_FOUND.map((answer) => <label key={answer} className="fp-pill"><input type="radio" name={`${need}-found`} checked={found === answer} onChange={() => { void request.find(need, answer); }} /><span>{answer}</span></label>)}
            </div>
          </fieldset>
        )}
        {request.error?.need === need && <p className="fp-fee__error" role="alert">{request.error.words}</p>}
        <div className="fp-acts"><button className="fp-link" type="button" onClick={() => request.again(need)}>{again}</button></div>
      </div>
    </div>
  );
}

function Form({ service, request, today }: FormProps & { today: string }) {
  const { need, scope } = service;
  const { answers, step } = request.forms[need];
  const { who, optional, trap } = FRONT_SERVICE_WORDS;
  const missed = missedIn({ service, request });
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (step === 'card') return;
    const [first] = request.send(need);
    // a question's box is named by its service and its key, and who asks by the field alone
    if (first !== undefined) event.currentTarget.querySelector<HTMLElement>(`[name="${need}-${first}"], [name="${first}"]`)?.focus();
  };
  return (
    <form noValidate onSubmit={submit}>
      {frontQuestions(need, answers).map((question) => <Question key={question.key} service={service} request={request} today={today} question={question} missed={missed.includes(question.key)} />)}
      <div className="fp-who">
        {frontWho(need, answers).map(({ field, needed }) => (
          <label key={field}>
            {who[field]}{!needed && <>{' '}<small>{optional}</small></>}{missed.includes(field) && <Miss />}
            <input type={WHO_BOX[field].type} name={field} autoComplete={WHO_BOX[field].fill} maxLength={WHO_LONGEST[field]} value={request.who[field]} onChange={(event) => request.write(field, event.target.value)} />
          </label>
        ))}
      </div>
      <div className="fp-trap" aria-hidden="true">
        <label>
          {trap}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={request.who.website} onChange={(event) => request.write('website', event.target.value)} />
        </label>
      </div>
      {step === 'card' ? <FrontCard service={service} request={request} /> : <FrontFee service={service} request={request} />}
      <p className="fp-scope">{scope}</p>
    </form>
  );
}

function Row({ service, request, today, open, onOpen }: FormProps & { today: string; open: boolean; onOpen: () => void }) {
  const { need, name, line } = service;
  const id = `fp-service-${need}`;
  return (
    <div className="fp-row" data-service={need}>
      <button className="fp-row__head" type="button" aria-expanded={open} aria-controls={id} onClick={onOpen}>
        <span className="fp-row__name">{name}</span>
        <span className="fp-row__sign" />
      </button>
      <div className={open ? 'fp-grow fp-open' : 'fp-grow'} id={id}>
        <div>
          <div className="fp-form">
            <p>{line}</p>
            {request.forms[need].step === 'sent' ? <FrontSent service={service} request={request} /> : <Form service={service} request={request} today={today} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FrontServicesView({ open, onOpen, request, today }: { open: FrontNeed | null; onOpen: (need: FrontNeed) => void; request: FrontRequest; today: string }) {
  const { name, picture } = FRONT_SERVICE_WORDS;
  return (
    <section className="fp-serv" id={FRONT_IDS.services} aria-label={name}>
      <div className="fp-wrap fp-serv__in">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fp-serv__pic" src={picture.src} alt={picture.alt} loading="lazy" />
        <div>
          <h2 className="fp-h2">{name}</h2>
          <div className="fp-rows">
            {FRONT_SERVICES.map((service) => <Row key={service.need} service={service} request={request} today={today} open={open === service.need} onOpen={() => onOpen(service.need)} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function FrontServices({ today }: { today: string }) {
  const request = useFrontRequest(today);
  const [open, setOpen] = useState<FrontNeed | null>(null);
  return <FrontServicesView open={open} onOpen={(need) => setOpen((was) => (was === need ? null : need))} request={request} today={today} />;
}
