/**
 * AUTH-03 (2026-12-20): SIGN-OUT CLEARS THE COOKIE ON THE SERVER FIRST. Both sign-out buttons — the home page's
 * (src/components/answers/AnswersClient.tsx) and the app's (src/components/ui/AppLayout.tsx) — run signOutFlow
 * (src/lib/auth/signOutFlow.ts): the logout POST first, an answer of 200 going on and anything else stopping there
 * with { failed }; then next-auth's signOut with a session, or home without one. The browser line that could not
 * clear the cookie is gone; a failed POST is said in the console and beside the button, through the bar's one new
 * prop (src/components/ui/ShellBar.tsx signOutError).
 *   A1 THE FLOW · A2 THE ORDER · A3 THE HANDLERS, BY CONTENT.
 * A1 and A2 drive the flow with made-up stand-ins; A3 reads this step's files by their content. No database, no
 * browser, no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments } from '../sourceText';
import { signOutFlow, type SignOutSteps } from '../auth/signOutFlow';

const FLOW = 'src/lib/auth/signOutFlow.ts';
const HANDLERS = ['src/components/answers/AnswersClient.tsx', 'src/components/ui/AppLayout.tsx'] as const;
const BAR = 'src/components/ui/ShellBar.tsx';
const WORDS = "Couldn't sign out. Try again.";

type Step = 'logout' | 'signOut' | 'goHome';

/** Made-up stand-ins for the three effects: each records that it ran; logout answers `answer`, or throws. */
function standIns(answer: number | 'throw', hasSession: boolean) {
  const ran: Step[] = [];
  const signOutOptions: unknown[] = [];
  const steps: SignOutSteps = {
    logout: async () => {
      ran.push('logout');
      if (answer === 'throw') throw new TypeError('made-up: the network is down');
      return { status: answer };
    },
    signOut: async (options) => {
      ran.push('signOut');
      signOutOptions.push(options);
    },
    goHome: () => {
      ran.push('goHome');
    },
    hasSession,
  };
  return { steps, ran, signOutOptions };
}

test("A1 THE FLOW: 200 with a session signs out once with { callbackUrl: '/' }; 200 without one goes home once; any other answer is { failed: <status> } and a throw { failed: 'network' }, running neither", async () => {
  const signedIn = standIns(200, true);
  assert.deepEqual(await signOutFlow(signedIn.steps), { done: true });
  assert.deepEqual(signedIn.signOutOptions, [{ callbackUrl: '/' }], 'signOut once, with the callback home');
  assert.equal(signedIn.ran.filter((step) => step === 'goHome').length, 0, 'goHome never');

  const cookieOnly = standIns(200, false);
  assert.deepEqual(await signOutFlow(cookieOnly.steps), { done: true });
  assert.equal(cookieOnly.ran.filter((step) => step === 'goHome').length, 1, 'goHome once');
  assert.deepEqual(cookieOnly.signOutOptions, [], 'signOut never');

  for (const hasSession of [true, false]) {
    for (const status of [500, 401, 204]) {
      const failed = standIns(status, hasSession);
      assert.deepEqual(await signOutFlow(failed.steps), { failed: status }, `${status}: said, with its status`);
      assert.deepEqual(failed.ran, ['logout'], `${status}: neither signOut nor goHome runs`);
    }
    const thrown = standIns('throw', hasSession);
    assert.deepEqual(await signOutFlow(thrown.steps), { failed: 'network' }, 'a throw: said as the network');
    assert.deepEqual(thrown.ran, ['logout'], 'a throw: neither signOut nor goHome runs');
  }
});

test('A2 THE ORDER: logout runs, and answers, before signOut — and before goHome', async () => {
  for (const hasSession of [true, false]) {
    const ran: Step[] = [];
    let answer!: (value: { status: number }) => void;
    const flow = signOutFlow({
      logout: () => {
        ran.push('logout');
        return new Promise((resolve) => { answer = resolve; });
      },
      signOut: async () => { ran.push('signOut'); },
      goHome: () => { ran.push('goHome'); },
      hasSession,
    });
    await new Promise((tick) => setImmediate(tick));
    assert.deepEqual(ran, ['logout'], 'until the POST answers, nothing else runs');
    answer({ status: 200 });
    assert.deepEqual(await flow, { done: true });
    assert.deepEqual(ran, ['logout', hasSession ? 'signOut' : 'goHome'], hasSession ? 'then signOut' : 'then home');
  }
});

test('A3 THE HANDLERS, BY CONTENT: neither component holds document.cookie; each runs signOutFlow and holds the failure words, which the bar shows beside its button; signOutFlow.ts imports types only', () => {
  for (const file of HANDLERS) {
    const src = code(file);
    assert.ok(!src.includes('document.cookie') && !comments(file).includes('document.cookie'), `${file}: no document.cookie`);
    assert.equal(src.split("import { signOutFlow } from '@/lib/auth/signOutFlow';").length - 1, 1, `${file}: imports the flow once`);
    assert.equal(src.split('signOutFlow(').length - 1, 1, `${file}: calls the flow once`);
    assert.ok(src.includes([
      '  const handleSignOut = async () => {',
      '    const outcome = await signOutFlow({',
      "      logout: () => fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }),",
      '      signOut,',
      "      goHome: () => router.push('/'),",
      '      hasSession: Boolean(session),',
      '    });',
      "    if ('failed' in outcome) {",
      "      console.error('Sign-out failed —', outcome.failed);",
      `      setSignOutError(${JSON.stringify(WORDS)});`,
      '    }',
      '  };',
    ].join('\n')), `${file}: the handler runs the flow — the POST, next-auth's signOut, the way home — and on a failure logs its status and sets the words`);
    assert.equal(src.split(WORDS).length - 1, 1, `${file}: the failure words, once`);
    assert.equal(src.split('const [signOutError, setSignOutError] = useState<string | null>(null);').length - 1, 1, `${file}: the words are its own state`);
    assert.match(src, /onSignOut=\{handleSignOut\}\s+signOutError=\{signOutError\}\s*\/>/, `${file}: hands them to the bar`);
  }

  const bar = code(BAR);
  assert.match(bar, /\n {2}onSignOut: \(\) => void;\n\s*\n {2}signOutError: string \| null;\n\}/, 'the bar’s one new prop: the words, or null');
  assert.ok(bar.includes('export default function ShellBar({ userLabel, isAdmin, onSignOut, signOutError }: Props) {'));
  assert.ok(bar.includes([
    '          {signOutError && <p role="alert" className="fr-list__failed">{signOutError}</p>}',
    '          <button type="button" onClick={onSignOut}',
  ].join('\n')), 'the words stand over the button, right before it'); // FRAME-01 (2026-12-29): re-pointed — the sign-out is the last part of the account panel, a failure said in the frame's own class; a span, text-xs text-rose-700, beside the button until then
  assert.ok(!bar.includes(WORDS), 'the bar types no words of its own: it shows what it is handed');

  const flow = code(FLOW);
  const imports = flow.split('\n').filter((line) => /^\s*import\b/.test(line));
  assert.deepEqual(imports.filter((line) => !/^\s*import type\b/.test(line)), [], 'every import a type import');
  assert.doesNotMatch(flow, /\brequire\(|\bimport\(/, 'no require, no dynamic import');
  assert.doesNotMatch(flow, /\bfetch\(|\bdocument\b|\bwindow\b|\brouter\b|\bconsole\b/, 'every effect is handed in');
});
