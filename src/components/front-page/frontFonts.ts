/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S TWO FACES, both with their optical sizes: Inter for what is
 * read, Newsreader for the headline, the names, the quote and the trips' titles. The variables are the ones the page's own stylesheet
 * reads (src/components/front-page/front-page.css, --fp-sans and --fp-serif), so no other page changes its face.
 *
 * READ BY src/components/landing/GuestLanding.tsx ALONE, which hands the string to the page. No part of the page imports this file: the
 * tests draw the parts, and next/font throws outside a Next build.
 */

import { Inter, Newsreader } from 'next/font/google';

const sans = Inter({ subsets: ['latin'], axes: ['opsz'], variable: '--font-front-sans' });
const serif = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--font-front-serif' });

/** The classes that set the two variables, for the page's own root. */
export const FRONT_FONTS = `${sans.variable} ${serif.variable}`;
