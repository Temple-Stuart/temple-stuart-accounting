/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S LAW: what the build refuses about it, each by name.
 *
 *   1. src/components/landing/GuestLanding.tsx mounts the page once; and no file mounts the one it took the place of.
 *   2. The software section opens with the id modules: Stripe's cancel address and the module pages come back to it.
 *   3. The travel section hands the live searches the events, once.
 *   4. No part of the page sends a request or reads the clock. The day and the trips are handed in.
 *   5. The forms' state sends one request, to the one public route (PROPOSALS_API).
 *   6. The four services' keys are the words the table keeps them under (FRONT_NEEDS), and the CHECK in force holds all four. servicesLaw
 *      (src/lib/proposalNeeds.ts) holds the older form's words to the same CHECK and leaves these four to this law.
 *   7. Every picture the page draws is on file, at no more than 400 KB. The trips' own pictures are the trip log law's.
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

/** The most a picture may weigh. */
export const FRONT_PICTURE_MOST = 400 * 1024;
/** Every picture the page draws but the trips', by its address. */
export const FRONT_PICTURES: readonly string[] = [FRONT_BRAND.crest, FRONT_BRAND.goldCrest, ...FRONT_SLIDES.map((slide) => slide.picture.src), FRONT_SERVICE_WORDS.picture.src, FRONT_TRAVEL.picture.src];

const SECTION = '<section id="modules"';
const EVENTS = /<ExperiencesSection today=\{today\}/g;
const SENDS = /\bfetch\s*\(|\b(?:XMLHttpRequest|sendBeacon|axios|EventSource|WebSocket)\b/;
const CLOCK = /\bDate\b|\bperformance\s*\.\s*now\b/;
const ROUTE_IMPORT = /import \{[^}]*\bPROPOSALS_API\b[^}]*\} from '@\/hooks\/useProposalForm'/;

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

  // 5. the one request.
  const hook = srcOf(HOOK);
  const targets = [...hook.matchAll(/\bfetch\s*\(\s*([^,)]*)/g)].map((m) => m[1].trim());
  if (targets.length !== 1 || targets[0] !== 'PROPOSALS_API' || !ROUTE_IMPORT.test(hook) || SENDS.test(hook.replace(/\bfetch\s*\(/g, ''))) {
    violations.push(`${HOOK} sends to [${targets.join(', ')}] — once, to PROPOSALS_API of src/hooks/useProposalForm.ts and nowhere else`);
  }

  // 6. the four words.
  if (services.join() !== FRONT_NEEDS.join()) violations.push(`the services' keys are [${services.join(', ')}] — the table keeps [${FRONT_NEEDS.join(', ')}] (src/lib/proposalNeeds.ts FRONT_NEEDS)`);
  const check = needCheckWords(migrations);
  if (check === null) violations.push('no migration adds proposals_need_chk, so nothing holds the four');
  else if (check.words === null) violations.push(`${check.dir} adds proposals_need_chk in a shape the law cannot read`);
  else for (const need of FRONT_NEEDS) if (!check.words.includes(need)) violations.push(`proposals_need_chk (${check.dir}) does not hold ${need}, so the table refuses that service's requests`);

  // 7. the pictures.
  for (const picture of FRONT_PICTURES) {
    const size = sizeOf(picture);
    if (size === null) violations.push(`public${picture} is not on file, and the page draws it`);
    else if (size > FRONT_PICTURE_MOST) violations.push(`public${picture} is ${size} bytes — at most ${FRONT_PICTURE_MOST}`);
  }
  return violations;
}
