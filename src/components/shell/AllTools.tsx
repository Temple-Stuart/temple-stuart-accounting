'use client';

/**
 * AllTools — EVERY TOOL, BEHIND ONE ROW OF THE SIDE MENU (FRAME-01, Alex, 2026-12-29). The rail drew the twenty-five rows
 * until this step (Rail.tsx, whose older notes are the record); this panel draws them now, and it is where a page a tool owns
 * keeps its door: the build's reachability law counts these rows and the pages under them as the rail's doors
 * (scripts/assert-tool-registry.ts), since the side menu opens the panel on every page.
 *
 * THE LIST (AllToolsList) is drawn from the families it is handed (src/lib/nav.ts navFamilies), in their order: a family, its
 * tools, and under a tool the pages it owns. Nothing is typed again, put in another order or given another name.
 *   · A TOOL THAT IS BUILT is a door. It says Locked when the viewer's plan does not open it — by the offer's own rule
 *     (src/lib/categoryLock.ts isTabLocked) over the keys the page has read, so before they are read nothing is said to be
 *     locked — and the one the viewer is in is said to be the current page.
 *   · A TOOL THAT IS NOT BUILT is its name and the word for that, and no door: there is no page behind it and none is pretended.
 *   · A PAGE A TOOL OWNS is a door of its own under it, whether or not the tool is the one that is open.
 *   · A DOOR is a link to its page. On the cockpit, a tool that is one of the cockpit's own sections opens there instead, by
 *     the same call its rail row made, so the address is written as it was and the page is not left. Either way the panel is
 *     told that a door was used, and shuts.
 *
 * THE SEARCH leaves the tools whose name, or whose page's label, holds what is typed (src/lib/shellFrame.ts toolsFor). Enter
 * opens the first door left, and does nothing while nothing is typed. Down and Up walk the doors, round at both ends. What was
 * typed is held by the search itself, which is drawn only while the panel is open: the panel opens on the whole list each time.
 */
import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Search } from 'lucide-react';
import { isTabLocked } from '@/lib/categoryLock';
import type { NavFamily, NavTool, OpenDoor } from '@/lib/nav';
import type { ToolName } from '@/lib/problemSheet';
import { FIND_TOOL_WORDS, LOCKED_WORDS, NO_TOOL_WORDS, PLANNED_WORDS, familyWords, searchToolsWords, toolsFor } from '@/lib/shellFrame';
import FrameDialog from '@/components/shell/FrameDialog';

interface ListProps {
  families: readonly NavFamily[];
  /** The tool the viewer is in; absent on a page that is no tool's. */
  activeName?: ToolName;
  /** The cockpit's selectTab funnel, as the rail is handed it. Absent off the cockpit: every door is a link there. */
  onSelectModule?: (key: string) => void;
  /** The viewer's entitlement keys, as the rail is handed them. Undefined until they are read. */
  entitledKeys?: readonly string[];
  /** The server's admin verdict, as the rail is handed it. */
  isAdmin?: boolean;
  /** Called when a door is used. */
  onNavigate: () => void;
}

/** Locked when the tool is gated and that gate is shut for this viewer. With no keys read yet, no chip is drawn — never a guess. */
function toolLocked(tool: NavTool, entitledKeys: readonly string[] | undefined, isAdmin: boolean): boolean {
  if (entitledKeys === undefined) return false;
  if (!tool.gate || !tool.gate.startsWith('tab:')) return false;
  return isTabLocked(tool.gate, [...entitledKeys], isAdmin);
}

/** A door: a section of the cockpit opens in place while the cockpit hands its funnel; every other door is a link to its page. Either says it was used. */
function Door({ door, onSelectModule, onNavigate, ...drawn }: {
  door: OpenDoor;
  onSelectModule?: (key: string) => void;
  onNavigate: () => void;
  className: string;
  'aria-current'?: 'page';
  children: React.ReactNode;
}) {
  if (door.kind === 'cockpit' && onSelectModule !== undefined) {
    return <button type="button" onClick={() => { onSelectModule(door.key); onNavigate(); }} {...drawn} />;
  }
  return <Link href={door.href} onClick={onNavigate} {...drawn} />;
}

/** The families with their tools and the pages the tools own. Pure: no state and no read. */
export function AllToolsList({ families, activeName, onSelectModule, entitledKeys, isAdmin = false, onNavigate }: ListProps) {
  if (families.length === 0) return <p role="status" className="fr-tools__none">{NO_TOOL_WORDS}</p>;
  return (
    <div className="fr-tools">
      {families.map((family) => (
        <section key={family.name} data-rail-family={family.name}>
          <h3 className="fr-tools__name">{familyWords(family.name)}</h3>
          <ul>
            {family.tools.map((tool) => {
              const locked = toolLocked(tool, entitledKeys, isAdmin);
              return (
                <li key={tool.name}>
                  {tool.door === null ? (
                    <div className="fr-tools__row" data-tool={tool.name} data-tool-status={tool.status} data-tool-unbuilt="true">
                      <span>{tool.name}</span>
                      <small>{PLANNED_WORDS}</small>
                    </div>
                  ) : (
                    <Door door={tool.door} onSelectModule={onSelectModule} onNavigate={onNavigate} className="fr-tools__row" aria-current={tool.name === activeName ? 'page' : undefined} data-tool-row data-tool={tool.name} data-tool-locked={locked ? 'true' : undefined}>
                      <span>{tool.name}</span>
                      {locked ? <small data-lock-chip>{LOCKED_WORDS}</small> : <ChevronRight aria-hidden="true" />}
                    </Door>
                  )}
                  {tool.subRows.map((page) => (
                    <Door key={page.door.href} door={page.door} onSelectModule={onSelectModule} onNavigate={onNavigate} className="fr-tools__row fr-tools__page" data-tool-row data-room={page.door.href}>
                      <span>{page.label}</span>
                      <ChevronRight aria-hidden="true" />
                    </Door>
                  ))}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The doors drawn inside an element, in their order. */
const doorsIn = (within: HTMLElement): HTMLElement[] => Array.from(within.querySelectorAll<HTMLElement>('[data-tool-row]'));

/** The search box and the list it leaves. */
function ToolSearch({ families, ...list }: ListProps) {
  const [typed, setTyped] = useState('');
  const words = searchToolsWords(families.reduce((tools, family) => tools + family.tools.length, 0));

  // Both are heard on the box that holds the search and the list, so each finds the doors inside it.
  const onSubmit = (e: React.FormEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (typed.trim() !== '') doorsIn(e.currentTarget)[0]?.click();
  };

  // Down and Up move between the doors, round at both ends; from the box, Down goes to the first and Up to the last.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const doors = doorsIn(e.currentTarget);
    if (doors.length === 0) return;
    e.preventDefault();
    const at = doors.indexOf(document.activeElement as HTMLElement);
    doors[e.key === 'ArrowDown' ? (at + 1) % doors.length : (at <= 0 ? doors.length : at) - 1].focus();
  };

  return (
    <div onSubmit={onSubmit} onKeyDown={onKeyDown}>
      <form role="search" className="fr-search">
        <Search aria-hidden="true" />
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label={words} placeholder={words} autoComplete="off" data-dialog-first />
      </form>
      <AllToolsList families={toolsFor(families, typed)} {...list} />
    </div>
  );
}

export default function AllTools({ open, onClose, ...list }: ListProps & { open: boolean; onClose: () => void }) {
  return (
    <FrameDialog name="tools" title={FIND_TOOL_WORDS} open={open} onClose={onClose} wide>
      <ToolSearch {...list} />
    </FrameDialog>
  );
}
