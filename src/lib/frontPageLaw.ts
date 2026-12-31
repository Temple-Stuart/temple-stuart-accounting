/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S LAW: what the build refuses about it, each by name.
 *
 *   1. src/components/landing/GuestLanding.tsx mounts the page once; and no file mounts the one it took the place of.
 *   2. The software section opens with the id modules: Stripe's cancel address and the module pages come back to it.
 *   3. The travel section hands the live searches the events, once.
 *   4. No part of the page sends a request or reads the clock. The day and the trips are handed in.
 *   5. The forms' state sends from one place, to two addresses and nowhere else: PROPOSALS_API, and FRONT_ADD_API, which is /add under it
 *      (SERVICE-PAY-01, 2026-12-29; until then to the first alone).
 *   6. The services' keys are the words the table keeps them under (FRONT_NEEDS), and the CHECK in force holds each of them. servicesLaw
 *      (src/lib/proposalNeeds.ts) holds the older form's words to the same CHECK and leaves these to this law.
 *   7. Every picture the page draws is on file, at no more than 400 KB. The trips' own pictures are the trip log law's.
 *
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) adds two:
 *   8. One part names Stripe, the card step. It loads Stripe's script from the address the two travel checkouts load it from, letter for
 *      letter, so the page holds one tag of it; and takes nothing but types from Stripe's packages, whose own loader asks for another
 *      address. src/components/trips/CheckoutPanel.tsx says what a second tag does to the hotel checkout.
 *   9. NO SERVER CODE OF A REQUEST NAMES STRIPE: no file under src/app/api/proposals, nor the two leaves those routes stand on. A card is
 *      saved in the browser, and nothing is charged.
 *
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) adds the tenth:
 *   10. AN ORDER'S STRIPE IS CALLED FROM ONE FILE, src/lib/orders/orderStripe.ts. The rest of src/lib/orders, the route the owner's presses
 *       come to and the block they are made on make no client of Stripe's, make no call of it, and take nothing but types from its packages.
 *
 * PURE: the files, the migrations, the services' keys and the pictures' sizes are handed in. scripts/assert-tool-registry.ts hands it the
 * tree, and src/lib/__tests__/frontPage01.test.ts hands it broken ones.
 */

import { FRONT_BRAND, FRONT_SERVICE_WORDS, FRONT_SLIDES, FRONT_TRAVEL } from './frontPage';
import { FRONT_NEEDS, needCheckWords } from './proposalNeeds';

const MOUNT = 'src/components/landing/GuestLanding.tsx';
const PARTS = 'src/components/front-page/';
const SOFTWARE = `${PARTS}FrontSoftware.tsx`;
const TRAVEL = `${PARTS}FrontTravel.tsx`;
const HOOK = 'src/hooks/useFrontRequest.ts';
const CARD = `${PARTS}FrontCard.tsx`;
/** The two that load Stripe's script on /travel, whose searches this page mounts. */
const CHECKOUTS = ['src/components/trips/CheckoutPanel.tsx', 'src/components/trips/LiteApiFlightCheckoutPanel.tsx'] as const;
/** The server's side of a request: its routes, and the two leaves they stand on. */
const REQUEST_ROUTES = 'src/app/api/proposals/';
const REQUEST_LEAVES: readonly string[] = ['src/lib/frontRequests.ts', 'src/lib/requestMail.ts'];
/** An order once its request is in: its files, the one of them that calls Stripe, and where the owner's presses are made and come to. */
const ORDERS = 'src/lib/orders/';
const ORDER_STRIPE = `${ORDERS}orderStripe.ts`;
const ORDER_ENDS: readonly string[] = ['src/app/api/crm/orders/route.ts', 'src/components/crm/CrmRequests.tsx'];

/** The most a picture may weigh. */
export const FRONT_PICTURE_MOST = 400 * 1024;
/** Every picture the page draws but the trips', by its address. */
export const FRONT_PICTURES: readonly string[] = [FRONT_BRAND.crest, FRONT_BRAND.goldCrest, ...FRONT_SLIDES.map((slide) => slide.picture.src), FRONT_SERVICE_WORDS.picture.src, FRONT_TRAVEL.picture.src];

const SECTION = '<section id="modules"';
const EVENTS = /<ExperiencesSection today=\{today\}/g;
const SENDS = /\bfetch\s*\(|\b(?:XMLHttpRequest|sendBeacon|axios|EventSource|WebSocket)\b/;
const CLOCK = /\bDate\b|\bperformance\s*\.\s*now\b/;
const ROUTE_IMPORT = /import \{[^}]*\bPROPOSALS_API\b[^}]*\} from '@\/hooks\/useProposalForm'/;
/** The two addresses the forms send to, and how the second is made. */
const ADDRESSES = ['PROPOSALS_API', 'FRONT_ADD_API'] as const;
const ADD_ADDRESS = 'const FRONT_ADD_API = `${PROPOSALS_API}/add`;';
const SCRIPT_ADDRESS = /\bSTRIPE_JS_SRC = '([^']+)'/;
/** An import of types alone, whole; and the name of one of Stripe's packages, however it is asked for. */
const TYPE_IMPORT = /^import type [^;]*;/gm;
const STRIPE_PACKAGE = /['"`](?:@stripe\/[^'"`]*|stripe(?:\/[^'"`]*)?)['"`]/;
/** Stripe's client made (src/lib/stripe.ts), and a call of it, by the name of what is asked for. */
const STRIPE_CLIENT = /\bgetStripe\b/;
const STRIPE_CALL = /\.\s*(?:billingPortal|charges|checkout|customers|invoices|paymentIntents|paymentLinks|paymentMethods|prices|products|refunds|setupIntents|subscriptions)\s*\./;

export interface FrontPageLawInput {
  /** Every source file under src, the tests apart, as code alone. */
  readonly files: ReadonlyArray<{ readonly file: string; readonly src: string }>;
  readonly migrations: ReadonlyArray<{ readonly dir: string; readonly sql: string }>;
  /** The services' keys, as their list holds them. */
  readonly services: readonly string[];
  /** A picture's size in bytes, by its address, or null where no file stands. */
  readonly sizeOf: (picture: string) => number | null;
}

const count = (text: string, part: RegExp): number => [...text.matchAll(part)].length;

/** THE LAW: every violation, by name; none when the page stands as drawn. */
export function frontPageLaw({ files, migrations, services, sizeOf }: FrontPageLawInput): readonly string[] {
  const violations: string[] = [];
  const srcOf = (file: string): string => {
    const held = files.find((f) => f.file === file);
    if (held === undefined) violations.push(`${file} is not on file`);
    return held === undefined ? '' : held.src;
  };

  // 1. the mount.
  const mounts = count(srcOf(MOUNT), /<FrontPage(?=[\s/>])/g);
  if (mounts !== 1) violations.push(`${MOUNT} mounts <FrontPage> ${mounts} times — once`);
  for (const { file, src } of files) if (/<Landing(?=[\s/>])/.test(src)) violations.push(`${file} mounts the page of src/components/landing/Landing.tsx, whose place the guest home page took`);

  // 2 and 3. what the two sections must hold.
  if (!srcOf(SOFTWARE).includes(SECTION)) violations.push(`${SOFTWARE} writes no ${SECTION} — Stripe's cancel address and the module pages return to it`);
  const events = count(srcOf(TRAVEL), EVENTS);
  if (events !== 1) violations.push(`${TRAVEL} mounts <ExperiencesSection today={today}> ${events} times — once`);

  // 4. the parts.
  for (const { file, src } of files.filter((f) => f.file.startsWith(PARTS))) {
    if (SENDS.test(src)) violations.push(`${file} sends a request — the page is handed what it draws, and only ${HOOK} sends one`);
    if (CLOCK.test(src)) violations.push(`${file} reads the clock — the page's day is handed in`);
  }

  // 5. the one place it sends from, and the two addresses it sends to.
  const hook = srcOf(HOOK);
  const fetches = [...hook.matchAll(/\bfetch\s*\(\s*([^,)]*)/g)].map((m) => m[1].trim());
  if (fetches.join() !== 'address' || SENDS.test(hook.replace(/\bfetch\s*\(/g, ''))) violations.push(`${HOOK} fetches [${fetches.join(', ')}] — once, the address its one sender is handed`);
  const targets = [...hook.matchAll(/\bpost\(\s*[^,()]*,\s*([^,()]*)/g)].map((m) => m[1].trim());
  if (targets.some((target) => !ADDRESSES.some((address) => address === target)) || ADDRESSES.some((address) => !targets.includes(address)) || !ROUTE_IMPORT.test(hook) || !hook.includes(ADD_ADDRESS)) {
    violations.push(`${HOOK} sends to [${targets.join(', ')}] — to PROPOSALS_API of src/hooks/useProposalForm.ts and to FRONT_ADD_API, /add under it, and nowhere else`);
  }

  // 6. the services' words.
  if (services.join() !== FRONT_NEEDS.join()) violations.push(`the services' keys are [${services.join(', ')}] — the table keeps [${FRONT_NEEDS.join(', ')}] (src/lib/proposalNeeds.ts FRONT_NEEDS)`);
  const check = needCheckWords(migrations);
  if (check === null) violations.push('no migration adds proposals_need_chk, so nothing holds them');
  else if (check.words === null) violations.push(`${check.dir} adds proposals_need_chk in a shape the law cannot read`);
  else for (const need of FRONT_NEEDS) if (!check.words.includes(need)) violations.push(`proposals_need_chk (${check.dir}) does not hold ${need}, so the table refuses that service's requests`);

  // 7. the pictures.
  for (const picture of FRONT_PICTURES) {
    const size = sizeOf(picture);
    if (size === null) violations.push(`public${picture} is not on file, and the page draws it`);
    else if (size > FRONT_PICTURE_MOST) violations.push(`public${picture} is ${size} bytes — at most ${FRONT_PICTURE_MOST}`);
  }

  // 8. the card step, the one part that names Stripe.
  for (const { file, src } of files.filter((f) => f.file.startsWith(PARTS) && f.file !== CARD)) if (/stripe/i.test(src)) violations.push(`${file} names Stripe — only ${CARD} does`);
  const card = srcOf(CARD);
  const scripts = [CARD, ...CHECKOUTS].map((file) => SCRIPT_ADDRESS.exec(srcOf(file))?.[1] ?? null);
  if (scripts[0] === null || scripts.some((address) => address !== scripts[0]) || count(card, /<Script(?=[\s/>])/g) !== 1 || !/<Script src=\{STRIPE_JS_SRC\}/.test(card)) {
    violations.push(`${CARD} and the two travel checkouts load Stripe's script from [${scripts.join(', ')}] — one address, once each, through next/script`);
  }
  if (/\bloadStripe\b/.test(card) || STRIPE_PACKAGE.test(card.replace(TYPE_IMPORT, ''))) violations.push(`${CARD} takes more than types from Stripe's packages — their loader asks for another address, and a second tag stops the hotel checkout`);

  // 9. the server's side.
  const server = files.filter((f) => f.file.startsWith(REQUEST_ROUTES) || REQUEST_LEAVES.includes(f.file));
  for (const { file, src } of server) if (/stripe/i.test(src)) violations.push(`${file} names Stripe — no server code of a request does, and nothing is charged there`);
  for (const file of [`${REQUEST_ROUTES}route.ts`, `${REQUEST_ROUTES}add/route.ts`, ...REQUEST_LEAVES]) if (!server.some((f) => f.file === file)) violations.push(`${file} is not on file`);

  // 10. one file calls Stripe for an order.
  for (const { file, src } of files.filter((f) => (f.file.startsWith(ORDERS) && f.file !== ORDER_STRIPE) || ORDER_ENDS.includes(f.file))) {
    const more = src.replace(TYPE_IMPORT, '');
    if (STRIPE_PACKAGE.test(more) || STRIPE_CLIENT.test(more) || STRIPE_CALL.test(more)) violations.push(`${file} asks Stripe itself — for an order only ${ORDER_STRIPE} does, and the rest take nothing but types from its packages`);
  }
  for (const file of [ORDER_STRIPE, ...ORDER_ENDS]) srcOf(file);
  return violations;
}
