'use client';

import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/ui';
// LOCK-01: this page renders a paid module — it asks the tab's own question first.
import RoomLock, { useTabLock } from '@/components/shell/RoomLock';
import BookkeepingSection from '@/components/bookkeeping/BookkeepingSection';
import COAManagementTable from '@/components/bookkeeping/COAManagementTable';
// SELL-04: the first-run entity step (no entity yet) and the add-a-business step (no sole-prop).
import EntitySetup from '@/components/books/EntitySetup';
// BOOKNAME-01 (2026-12-20): each book's Rename box — its one write is PATCH /api/entities (books/bookWrites.ts).
import RenameBook from '@/components/books/RenameBook';
import { FAMILIES, FAMILY_RULES, letterFor } from '@/lib/coa/scheme';

/**
 * /chart-of-accounts — COA-01: THE chart of accounts page (the registry's
 * Bookkeeping link, src/lib/toolRegistry.ts). One management table per
 * entity — add, rename, retire / restore, reclassify, the ruled seed sets —
 * with the entity's REAL type driving its code letter. Reads /api/entities
 * (user-scoped) and, per entity, the two chart routes the table calls.
 * Every failure renders as the server's own words; nothing is swallowed.
 * SELL-04: with no entity yet the page IS the first-run step (EntitySetup);
 * with entities but no sole-prop it offers the business one — the Answers'
 * "set up your business entity" door lands here.
 * BOOKNAME-01 (2026-12-20): each book's section opens with its Rename box
 * (books/RenameBook.tsx) — the name, Save and Cancel; a refusal is said beside
 * it and nothing on the page changes; a save hands back this page's own
 * reload, so every title reads the saved name.
 */

interface Entity {
  id: string;
  name: string;
  entity_type: string;
  is_default: boolean;
}

const TYPE_ORDER: Record<string, number> = { personal: 0, sole_prop: 1, trading: 2 };

export default function ChartOfAccountsPage() {
  // LOCK-01: the same check the tab makes (isTabLocked over /api/auth/me).
  const roomLock = useTabLock('tab:books');
  const [entities, setEntities] = useState<Entity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [reloads, setReloads] = useState(0);
  const reload = () => setReloads((n) => n + 1);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/entities')
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(typeof data?.error === 'string' ? data.error : `entities: HTTP ${res.status}`);
        }
        const data = await res.json();
        const list: Entity[] = (data.entities || []).slice().sort((a: Entity, b: Entity) => {
          if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
          return (TYPE_ORDER[a.entity_type] ?? 9) - (TYPE_ORDER[b.entity_type] ?? 9) || a.name.localeCompare(b.name);
        });
        if (!cancelled) setEntities(list);
      })
      .catch((err: Error) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [reloads]);

  return (
    <AppLayout>
      <RoomLock locked={roomLock.locked} stepName="Books">
      <div className="max-w-6xl mx-auto px-4 py-3 space-y-3" data-coa-page>
        <div className="py-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-text-faint">Books · the chart</p>
          <h1 className="text-xl font-medium tracking-tight text-text-primary">Chart of accounts</h1>
          <p className="mt-1 text-xs text-text-muted font-mono" data-scheme-line>
            {FAMILIES.map((f) => `${String(FAMILY_RULES[f].from)[0]}xxx ${FAMILY_RULES[f].label.toLowerCase()} ${FAMILY_RULES[f].from}–${FAMILY_RULES[f].to}`).join(' · ')} · the letter is the entity&apos;s (P personal · B business · T trading)
          </p>
        </div>

        {error && (
          <div className="text-sm text-red-500" role="alert">Failed to load entities: {error}</div>
        )}
        {!error && entities === null && (
          <div className="flex justify-center py-6">
            <div className="w-5 h-5 border-2 border-brand-purple border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {entities !== null && entities.length === 0 && (
          <EntitySetup existing={[]} mode="first-run" onCreated={reload} />
        )}
        {entities !== null && entities.length > 0 && !entities.some((e) => e.entity_type === 'sole_prop') && (
          <EntitySetup existing={entities} mode="add" onCreated={reload} />
        )}
        {entities?.map((entity) => {
          const letter = letterFor(entity.entity_type);
          return (
            <BookkeepingSection
              key={entity.id}
              title={`${entity.name} — ${letter ? `${letter}- chart` : entity.entity_type}`}
              pipelineKey="COA"
              subtitle={entity.entity_type}
              status="complete"
            >
              <div className="p-3">
                {/* BOOKNAME-01 (2026-12-20): the book's Rename box — keyed by the name, so a saved name starts it afresh. */}
                <RenameBook key={entity.name} book={entity} onSaved={reload} />
                <COAManagementTable entityId={entity.id} entityName={entity.name} entityType={entity.entity_type} zeroShownAtStart />
              </div>
            </BookkeepingSection>
          );
        })}
      </div>
    </RoomLock>
    </AppLayout>
  );
}
