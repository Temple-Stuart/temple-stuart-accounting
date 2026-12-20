/**
 * AUTH-03 — sign-out clears the cookie on the server first.
 *
 * Both sign-out buttons (the home page's, src/components/answers/AnswersClient.tsx, and the app's,
 * src/components/ui/AppLayout.tsx) run this flow, in order:
 *   1. logout() — the caller's POST to /api/auth/logout, which deletes the signed cookie. An answer of 200
 *      goes on; any other status, or a throw, stops here: { failed: <the status> } or { failed: 'network' },
 *      and nothing more runs.
 *   2. With a next-auth session, signOut({ callbackUrl: '/' }); without one, goHome().
 * Then { done: true }. The caller says a failure — in the console, and beside its sign-out button.
 * PURE: no imports; every effect is handed in.
 */

/** What the logout POST answers: the flow reads its status alone. */
export interface LogoutAnswer {
  readonly status: number;
}

/** The effects the flow runs, each handed in by the caller. */
export interface SignOutSteps {
  /** The caller's POST to /api/auth/logout. */
  readonly logout: () => Promise<LogoutAnswer>;
  /** next-auth's signOut. */
  readonly signOut: (options: { callbackUrl: string }) => Promise<unknown>;
  /** The caller's way home, without a next-auth session. */
  readonly goHome: () => void;
  /** Whether a next-auth session exists. */
  readonly hasSession: boolean;
}

export type SignOutOutcome = { readonly done: true } | { readonly failed: number | 'network' };

export async function signOutFlow({ logout, signOut, goHome, hasSession }: SignOutSteps): Promise<SignOutOutcome> {
  let answer: LogoutAnswer;
  try {
    answer = await logout();
  } catch {
    return { failed: 'network' };
  }
  if (answer.status !== 200) return { failed: answer.status };
  if (hasSession) await signOut({ callbackUrl: '/' });
  else goHome();
  return { done: true };
}
