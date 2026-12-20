import { redirect } from 'next/navigation';

// INCOME-01 (Alex, 2026-12-18): the standalone Income page's figures moved onto /home's cards — each Personal card
// reads the books' income (src/lib/home/compareCards.ts, through GET /api/income) over the same dates: both cards read the
// one Dates bar at the top of Home (DATES-01, Alex, 2026-12-20; each over its own dates until then).
// The URL keeps resolving for anyone who linked or bookmarked it.
export default function IncomeRedirect() {
  redirect('/home');
}
