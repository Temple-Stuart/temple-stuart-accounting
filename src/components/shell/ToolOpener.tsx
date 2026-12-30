'use client';

/**
 * NAV-25 — THE ONE PAGE OPENER. "STEP N" is gone with the steps layer. A screen
 * opens by naming the TOOL it is: the family as eyebrow, the tool's name as the
 * title, and the tool's own registry line beneath it.
 *
 * A screen that serves several tools (TRADE-SPLIT emptied that list — /trading was the last, now /brokerage and /trade-log,
 * /operations is Tasks and Time) names each of them, with its own number, status
 * and registry line — so a customer reading the rail's row finds that row's name
 * on the screen it opens.
 *
 * PHASES: the opener PRINTS the phases THIS PAGE DRAWS (nav.ts
 * PHASES_RENDERED_AT, cross-checked at build against the real strip census) and
 * renders no strip of its own — the ratified Pipe Frame holds ONE phase control,
 * never two. A phase the tool owns but that is drawn somewhere else is not
 * advertised here: the header must describe the pipeline the page HAS.
 *
 * THE LINE is the registry's `why` and nothing else. It used to fall back to
 * `citation` — file:line evidence for the build laws — and seven tool pages
 * printed source paths to customers. A tool with no `why` gets no line.
 *
 * Nothing here is typed: every family name, tool name, number, status, line and
 * phase name is read from the registry or from pipePhases.ts.
 *
 * COALEVELS-01 (2026-11-27), Alex — `compact`: ONE LINE. A page that is its table (/time passes it,
 * and no other page does) opens with the family, then each tool's number, name and
 * status, and its registry line cut to what is left of the line — said whole in its
 * title. The family, the name and the registry line: no other prose (TOOL-LAW-01) —
 * no phases line, no `line`, no actions. Not passed, the opener is as it always was.
 *
 * FRAME-01 (Alex, 2026-12-29) — WHAT THE BAND SAYS LEFT THE OPENER. Over every signed-in page a band names the page and its
 * family (PageBand.tsx), so here the family, the number and the heading are drawn only where there is no band: `named`, which
 * the cockpit passes for a visitor who is not signed in. What is left is what the band does not say. A tool has a row when the
 * opener is named, when the screen serves several tools — each is told apart by its name — when its status is not LIVE, when
 * the registry holds a line for it, or when the page draws phases of it; and the row says those things and no more. So the
 * opener of one finished tool with nothing to add draws nothing at all, unless the page hands it a line or actions of its own.
 * One header now, for both shapes: `compact` is the smaller room under it, no phases, and the registry line cut to the row.
 */
import { usePathname } from 'next/navigation';
import { StatusChip } from '@/components/home/ToolChrome';
import { phasesRenderedOn, type NavPhase, type NavTool } from '@/lib/nav';
import { familyWords } from '@/lib/shellFrame';

export default function ToolOpener({ tools, line, actions, compact = false, named = false }: {
  /** The tools this screen serves, in registry order — one, or several on a shared screen. */
  tools: readonly NavTool[];
  /** A truer line than the registry's, in the room's own words — never marketing. */
  line?: string;
  actions?: React.ReactNode;
  /** COALEVELS-01 (2026-11-27): one line — the family, each tool's number, name, status and its registry line cut to the line (whole in its title). False when not passed. */
  compact?: boolean;
  /** FRAME-01 (2026-12-29): no band stands over this page, so the opener says the family, each tool's number and its name as the heading. False when not passed. */
  named?: boolean;
}) {
  const pathname = usePathname() ?? '';
  const [first] = tools;
  if (!first) return null;
  const several = tools.length > 1;
  // Only the phases THIS PAGE DRAWS. A phase the tool owns but that is drawn elsewhere is not advertised here (nav.ts
  // PHASES_RENDERED_AT); the one-line opener lists none.
  const phasesOf = (tool: NavTool): readonly NavPhase[] => (compact ? [] : phasesRenderedOn(pathname, tool));
  const rows = tools.filter((tool) => named || several || tool.status !== 'LIVE' || tool.line !== null || phasesOf(tool).length > 0);
  if (rows.length === 0 && !line && !actions) return null;
  return (
    <header className={compact ? 'mb-1.5' : 'mb-5'} data-tool-opener={tools.map((t) => t.name).join(' + ')}>
      {named && (
        <p className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.2em] text-text-faint">
          {familyWords(first.family)}
        </p>
      )}
      {rows.map((tool) => (
        <div key={tool.name} className="mt-1" data-opener-tool={tool.name} id={tool.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}>
          <div className="flex flex-wrap items-center gap-2">
            {named && <span className="font-mono text-[10px] text-text-faint" aria-hidden="true">{tool.n}</span>}
            {named && <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">{tool.name}</h1>}
            {!named && several && <span className="text-sm font-semibold text-text-primary">{tool.name}</span>}
            {(named || several || tool.status !== 'LIVE') && <StatusChip status={tool.status} />}
            {/* The registry's `why`, or nothing. NEVER the citation — that is
                internal evidence for the build laws, and the law throws if a
                rendered file so much as reads it. */}
            {compact && tool.line && <span className="min-w-0 flex-1 truncate text-xs text-text-muted" title={tool.line}>{tool.line}</span>}
          </div>
          {!compact && tool.line && (
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-text-muted">{tool.line}</p>
          )}
          {phasesOf(tool).length > 0 && (
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-text-faint" data-opener-phases={tool.name}>
              {phasesOf(tool).map((p) => `${p.num} ${p.name}`).join(' · ')}
            </p>
          )}
        </div>
      ))}
      {line && <p className="mt-2 text-xs text-text-muted">{line}</p>}
      {actions && <div className="mt-3 flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
