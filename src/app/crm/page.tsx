'use client';

/**
 * TOOL-LAW-01 — /crm, CRM'S ONE PAGE (tool 04, MONEY IN). CRM-01a (Alex, 2026-11-06, ruling A).
 *
 * The people you sell to, in three flat tables — contacts, proposals and signups: CrmSection — one read (GET /api/crm),
 * three shared DataTables, a contact's stage and next step, and a contact added by hand (CRM-01b). Over them, since SERVICE-PAY-02 (Alex,
 * design canvas, 2026-12-29), for the platform owner alone: CrmRequests, the requests of the guest home page, each approved, priced or
 * declined on its card. The page is the house's shell: the opener (family, name, registry line) and the two mounts — neither anywhere else.
 * PHASES_RENDERED_AT['/crm'] is [] (nav.ts): no strip, no phase.
 */
import AppLayout from '@/components/ui/AppLayout';
import ToolOpener from '@/components/shell/ToolOpener';
import { navToolByName } from '@/lib/nav';
import { TOOL_GATE } from '@/lib/offer';
import CrmRequests from '@/components/crm/CrmRequests';
import CrmSection from '@/components/crm/CrmSection';

export default function CrmPage() {
  return (
    <AppLayout page>
      <ToolOpener tools={[navToolByName('CRM', TOOL_GATE)]} />
      <div className="space-y-3" data-tool-page="CRM">
        <CrmRequests />
        <CrmSection />
      </div>
    </AppLayout>
  );
}
