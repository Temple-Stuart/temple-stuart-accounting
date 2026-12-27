/**
 * homeName — THE NAME OF THE PAGE AT /home, TYPED ONCE (DASH-01, Alex, 2026-12-27).
 *
 * The page is named Dashboard. The rail prints the name on every page that mounts it — the words of its first row, and that
 * row's title, which is all a collapsed rail has to name the row by (src/components/shell/Rail.tsx). The address stays /home
 * (src/lib/answers.ts ANSWERS_HOME), and no file and no identifier is renamed: HOME_OWNER (src/lib/nav.ts) is a key no screen
 * prints.
 *
 * THIS FILE IMPORTS NOTHING: the rail is on every page, and reading the page's name costs a page nothing else.
 */
export const HOME_NAME = 'Dashboard';
