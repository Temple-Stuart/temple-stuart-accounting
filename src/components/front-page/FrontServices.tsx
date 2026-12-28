'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S FOUR SERVICES, one row each. Pressing a row opens its form
 * under it and shuts the one before; all four stand in the page, shut. The words, the questions and the fees are
 * src/lib/frontServices.ts's; what is typed, picked, on its way, sent and refused is src/hooks/useFrontRequest.ts's.
 *
 * Name, Email and Business are shared by the four and all three are needed. A form's button says Send request where the price is set and
 * Request a quote where it is not. Sent, the form gives way to one line, with Send another request under it. No card is asked for and no
 * payment is taken here.
 */

import { useState } from 'react';
import { useFrontRequest, type FrontRequest, type FrontWho } from '@/hooks/useFrontRequest';
import { FRONT_IDS, FRONT_SERVICE_WORDS } from '@/lib/frontPage';
import { FRONT_SERVICES, frontFeeWords, pickedOf, type FrontQuestion, type FrontService } from '@/lib/frontServices';
import type { FrontNeed } from '@/lib/proposalNeeds';
import { FrontSign } from './FrontSoftware';

/** The three every request holds, in their order. */
const WHO: readonly { readonly field: Exclude<keyof FrontWho, 'website'>; readonly type: string; readonly fill: string }[] = [
  { field: 'name', type: 'text', fill: 'name' },
  { field: 'email', type: 'email', fill: 'email' },
  { field: 'business', type: 'text', fill: 'organization' },
];
const LONGEST = 255;

type FormProps = { service: FrontService; request: FrontRequest };

function Question({ service: { need }, request, question: { key, words, many, answers } }: FormProps & { question: FrontQuestion }) {
  const picked = pickedOf(request.answers[need], key);
  return (
    <fieldset>
      <legend>{words}</legend>
      <div className="fp-pills">
        {answers.map((answer) => (
          <label key={answer} className="fp-pill">
            <input type={many ? 'checkbox' : 'radio'} name={`${need}-${key}`} checked={picked.includes(answer)} onChange={() => request.press(need, key, answer)} />
            <span>{answer}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The fee, its button and its note — and the refusal, under the form it belongs to. */
export function FrontFee({ service: { need }, request }: FormProps) {
  const { sum, per, note, send } = frontFeeWords(need, request.answers[need]);
  return (
    <div className="fp-fee">
      <div className="fp-fee__row">
        <div className="fp-fee__sum">{sum} <small>{per}</small></div>
        <button className="fp-btn" type="submit" disabled={request.sending !== null}>{request.sending === need ? FRONT_SERVICE_WORDS.sending : send}</button>
      </div>
      <p>{note}</p>
      {request.error !== null && request.error.need === need && <p className="fp-fee__error" role="alert">{request.error.words}</p>}
    </div>
  );
}

/** In the form's place, once its request is sent. */
export function FrontSent({ service: { need }, request }: FormProps) {
  return (
    <div className="fp-fee">
      <div className="fp-sent" role="status">
        <FrontSign />
        <strong>{FRONT_SERVICE_WORDS.sent}</strong>
        <p>{frontFeeWords(need, request.answers[need]).sent}</p>
        <div className="fp-acts"><button className="fp-link" type="button" onClick={() => request.again(need)}>{FRONT_SERVICE_WORDS.again}</button></div>
      </div>
    </div>
  );
}

function Form({ service, request }: FormProps) {
  const { need, questions, scope } = service;
  return (
    <form onSubmit={(event) => { event.preventDefault(); request.send(need); }}>
      {questions.map((question) => <Question key={question.key} service={service} request={request} question={question} />)}
      <div className="fp-who">
        {WHO.map(({ field, type, fill }) => (
          <label key={field}>
            {FRONT_SERVICE_WORDS.who[field]}
            <input type={type} name={field} autoComplete={fill} required maxLength={LONGEST} value={request.who[field]} onChange={(event) => request.write(field, event.target.value)} />
          </label>
        ))}
      </div>
      <div className="fp-trap" aria-hidden="true">
        <label>
          {FRONT_SERVICE_WORDS.trap}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={request.who.website} onChange={(event) => request.write('website', event.target.value)} />
        </label>
      </div>
      <FrontFee service={service} request={request} />
      <p className="fp-scope">{scope}</p>
    </form>
  );
}

function Row({ service, request, open, onOpen }: FormProps & { open: boolean; onOpen: () => void }) {
  const { need, name, rowFee, line } = service;
  const id = `fp-service-${need}`;
  return (
    <div className="fp-row" data-service={need}>
      <button className="fp-row__head" type="button" aria-expanded={open} aria-controls={id} onClick={onOpen}>
        <span className="fp-row__name">{name}</span>
        <span className="fp-row__fee">{rowFee}</span>
        <span className="fp-row__sign" />
      </button>
      <div className={open ? 'fp-grow fp-open' : 'fp-grow'} id={id}>
        <div>
          <div className="fp-form">
            <p>{line}</p>
            {request.sent.includes(need) ? <FrontSent service={service} request={request} /> : <Form service={service} request={request} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FrontServicesView({ open, onOpen, request }: { open: FrontNeed | null; onOpen: (need: FrontNeed) => void; request: FrontRequest }) {
  const { name, lede, picture } = FRONT_SERVICE_WORDS;
  return (
    <section className="fp-serv" id={FRONT_IDS.services} aria-label={name}>
      <div className="fp-wrap fp-serv__in">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fp-serv__pic" src={picture.src} alt={picture.alt} loading="lazy" />
        <div>
          <h2 className="fp-h2">{name}</h2>
          <p className="fp-lede">{lede}</p>
          <div className="fp-rows">
            {FRONT_SERVICES.map((service) => <Row key={service.need} service={service} request={request} open={open === service.need} onOpen={() => onOpen(service.need)} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function FrontServices() {
  const request = useFrontRequest();
  const [open, setOpen] = useState<FrontNeed | null>(null);
  return <FrontServicesView open={open} onOpen={(need) => setOpen((was) => (was === need ? null : need))} request={request} />;
}
