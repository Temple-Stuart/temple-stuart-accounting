import { redirect } from 'next/navigation';

// INCOME-01 (Alex, 2026-12-18): the standalone Income page's figures moved onto /home's cards — each Personal card
// reads the books' income over its own dates (src/lib/home/compareCards.ts, through GET /api/income).
// The URL keeps resolving for anyone who linked or bookmarked it.
export default function IncomeRedirect() {
  redirect('/home');
}
