/**
 * DASH-02 (Alex, 2026-12-27) — THE SIGNED-IN BAR'S TWO NAMES AND THE LETTERS ON ITS CIRCLE.
 *
 * The bar over every signed-in page (src/components/ui/ShellBar.tsx) reads this leaf, so it imports nothing.
 *   SHELL_PAGES_NAME   what a screen reader calls the bar's row of page names.
 *   ACCOUNT_MENU_NAME  what a screen reader calls the round button that opens the menu.
 *   accountInitialsOf  the letters drawn on that button, made from the one label the bar is handed.
 *
 * THE LETTERS. A word is a run of letters and digits; everything else parts two words. One word gives its first two
 * characters, two or more give the first character of the first word and of the last, and the letters are drawn in
 * capitals. A label that holds no letter and no digit gives no letters at all: the button is drawn empty, and nothing
 * is put in a missing letter's place.
 */
export const SHELL_PAGES_NAME = 'Pages';
export const ACCOUNT_MENU_NAME = 'Account';

export function accountInitialsOf(label: string): string {
  const words = label.split(/[^\p{L}\p{N}]+/u).filter((word) => word !== '');
  if (words.length === 0) return '';
  const letters = words.length === 1 ? [...words[0]].slice(0, 2) : [[...words[0]][0], [...words[words.length - 1]][0]];
  return letters.join('').toUpperCase();
}
