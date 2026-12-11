import { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { defaultTracking, registrationsCsv, universityOptions, filterRegistrations, registrationSummary, type TicketRegistration, type InvoiceTracking, type InvoiceStatus } from '@/lib/ticketInvoices';
import type { Json } from '@/integrations/supabase/types';
import { useQuery } from '@tanstack/react-query';
import { workshopGroupLabel, workshopGroupsByEmail } from '@/lib/hubBadges';
import { HUB_EVENT_ID } from '@/lib/hub';

// Workshop groups live on Hub participants; tickets show them by matching the holder's email.
async function loadWorkshopGroups(): Promise<Map<string, string>> {
  const { data, error } = await supabase.from('hub_memberships').select('workshop_group, hub_people(email)').eq('event_id', HUB_EVENT_ID).not('workshop_group', 'is', null);
  if (error) throw error;
  const byEmail = workshopGroupsByEmail((data ?? []).map(row => ({ email: (row.hub_people as unknown as { email: string | null } | null)?.email ?? null, group: row.workshop_group })));
  return new Map([...byEmail].map(([email, group]) => [email, workshopGroupLabel(group)]));
}

async function loadTracking(): Promise<InvoiceTracking[]> {
  const rows: InvoiceTracking[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase.from('ticket_invoice_tracking').select('*').order('registration_id').range(start, start + 999);
    if (error) throw error;
    rows.push(...data.map(row => ({ ...row, invoice_mode: row.invoice_mode as InvoiceTracking['invoice_mode'], individual_statuses: row.individual_statuses as unknown as InvoiceTracking['individual_statuses'] })));
    if (data.length < 1000) return rows;
  }
}

export async function loadTicketRegistrations(): Promise<TicketRegistration[]> {
  const rows: TicketRegistration[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase.from('ticket_registrations').select('*').order('created_at', { ascending: false }).order('id').range(start, start + 999);
    if (error) throw error;
    rows.push(...data as unknown as TicketRegistration[]);
    if (data.length < 1000) return rows;
  }
}

function StatusFields({ label, status, disabled, onChange }: { label: string; status: InvoiceStatus; disabled: boolean; onChange: (status: InvoiceStatus) => void }) {
  return <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-2">
    <span className="min-w-0 basis-full font-medium lg:basis-auto lg:flex-1">{label}</span>
    {(['issued', 'paid'] as const).map(field => <label key={field} className="flex items-center gap-2 cursor-pointer">
      <Checkbox aria-label={`${label}: ${field === 'issued' ? 'Invoice issued' : 'Paid'}`} checked={status[field]} disabled={disabled}
        className="border-input data-[state=checked]:bg-[#C70828] data-[state=checked]:border-[#C70828] data-[state=checked]:text-white focus-visible:ring-[#C70828]"
        onCheckedChange={checked => onChange({ ...status, [field]: checked === true })} />
      {field === 'issued' ? 'Invoice issued' : 'Paid'}
    </label>)}
  </div>;
}

function RegistrationCard({ registration: r, tracking, ready, selected, groups, onSelectedChange, onSaved }: { registration: TicketRegistration; tracking: InvoiceTracking; ready: boolean; selected: boolean; groups: Map<string, string>; onSelectedChange: (id: string, selected: boolean) => void; onSaved: (tracking: InvoiceTracking) => void }) {
  const [draft, setDraft] = useState(tracking);
  const [saving, setSaving] = useState(false);
  const saved = useRef(tracking);
  useEffect(() => { saved.current = tracking; setDraft(tracking); }, [tracking]);
  const holders = Array.isArray(r.holders) ? r.holders : [];

  async function persist(next: InvoiceTracking) {
    setDraft(next);
    setSaving(true);
    try {
      const { data, error } = await supabase.from('ticket_invoice_tracking').upsert({ ...next, individual_statuses: next.individual_statuses as unknown as Json }).select().single();
      if (error) throw error;
      const confirmed: InvoiceTracking = { ...data, invoice_mode: data.invoice_mode as InvoiceTracking['invoice_mode'], individual_statuses: data.individual_statuses as unknown as InvoiceTracking['individual_statuses'] };
      saved.current = confirmed;
      setDraft(confirmed);
      onSaved(confirmed);
    } catch {
      setDraft(saved.current);
      toast.error('Could not save invoice tracking. Your change was not saved.');
    } finally { setSaving(false); }
  }

  return <article className="rounded-lg border border-border bg-card p-4 text-sm text-foreground break-words shadow-sm">
    <div className="flex flex-wrap justify-between gap-2 mb-2">
      <span className="font-semibold capitalize">{r.ticket_type} × {r.quantity}</span>
      <span className="flex items-center gap-3">
        <span className="text-muted-foreground text-xs">{new Date(r.created_at).toLocaleString()}</span>
        <label className="flex items-center gap-1.5 cursor-pointer text-xs text-muted-foreground">
          <Checkbox aria-label={`Select registration for ${r.contact_name}`} checked={selected}
            className="border-input data-[state=checked]:bg-[#C70828] data-[state=checked]:border-[#C70828] data-[state=checked]:text-white focus-visible:ring-[#C70828]"
            onCheckedChange={checked => onSelectedChange(r.id, checked === true)} />
          Select
        </label>
      </span>
    </div>
    <div><span className="text-muted-foreground">Contact:</span> {r.contact_name} · {r.contact_email} · {r.contact_phone} · {r.country}</div>
    <div className="mt-2 text-muted-foreground">Ticket holders:</div>
    <ol className="list-decimal pl-5">{holders.map((h, i) => <li key={i}>{h.full_name} — {h.position}, {h.organization}{h.email ? ` · ${h.email}` : ''}{groups.get(h.email?.trim().toLowerCase() ?? '') && <span className="ml-2 inline-block rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium">{groups.get(h.email?.trim().toLowerCase() ?? '')}</span>}</li>)}</ol>
    <div className="mt-2"><span className="text-muted-foreground">Billing:</span> {r.billing_org}, {r.billing_address}{r.tax_id ? ` · Tax ID ${r.tax_id}` : ''}</div>
    {r.discount_codes && <div className="mt-1"><span className="text-muted-foreground">Discount code(s):</span> {r.discount_codes}</div>}
    {r.notes && <div className="mt-1"><span className="text-muted-foreground">Notes:</span> {r.notes}</div>}
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div role="group" aria-label={`Invoice type for ${r.contact_name}`} className="flex flex-wrap gap-1">
          {(['group', 'individual'] as const).map(mode => <Button key={mode} size="sm" variant="outline" aria-pressed={draft.invoice_mode === mode}
            className={draft.invoice_mode === mode ? 'bg-foreground text-background hover:bg-foreground hover:text-background' : ''} disabled={!ready || saving}
            onClick={() => persist({ ...draft, invoice_mode: mode })}>{mode === 'group' ? 'Group invoice' : 'Individual invoices'}</Button>)}
        </div>
        <span role="status" aria-live="polite" className="text-xs text-muted-foreground">{saving ? 'Saving…' : 'Changes save automatically'}</span>
      </div>
      {draft.invoice_mode === 'group'
        ? <StatusFields label="Group invoice" status={{ issued: draft.group_issued, paid: draft.group_paid }} disabled={!ready || saving}
            onChange={status => persist({ ...draft, group_issued: status.issued, group_paid: status.paid })} />
        : holders.map((h, i) => <StatusFields key={i} label={`${i + 1}. ${h.full_name}`} status={draft.individual_statuses[String(i)] ?? { issued: false, paid: false }} disabled={!ready || saving}
            onChange={status => persist({ ...draft, individual_statuses: { ...draft.individual_statuses, [String(i)]: status } })} />)}
    </div>
  </article>;
}

export function TicketRegistrations({ registrations, onDeleted }: { registrations: TicketRegistration[]; onDeleted: (ids: string[]) => void }) {
  const [tracking, setTracking] = useState<InvoiceTracking[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [ticketType, setTicketType] = useState('all');
  const [university, setUniversity] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { data: groups = new Map<string, string>() } = useQuery({ queryKey: ['admin-ticket-workshop-groups'], queryFn: loadWorkshopGroups });
  const universities = useMemo(() => universityOptions(registrations), [registrations]);
  const filtered = useMemo(() => filterRegistrations(registrations, ticketType, university), [registrations, ticketType, university]);
  const summary = useMemo(() => registrationSummary(filtered, tracking, university), [filtered, tracking, university]);
  const trackingByRegistration = useMemo(() => new Map(registrations.map(r => [r.id, tracking.find(t => t.registration_id === r.id) ?? defaultTracking(r.id)])), [registrations, tracking]);
  async function refresh() {
    setReady(false); setFailed(false);
    try { setTracking(await loadTracking()); setReady(true); }
    catch { setFailed(true); toast.error('Could not load invoice tracking'); }
  }
  useEffect(() => { void refresh(); }, []);

  async function exportAll() {
    setExporting(true);
    try {
      const [allRegistrations, allTracking] = await Promise.all([loadTicketRegistrations(), loadTracking()]);
      if (!allRegistrations.length) { toast.error('No ticket registrations to export'); return; }
      const blob = new Blob([registrationsCsv(allRegistrations, allTracking, await loadWorkshopGroups().catch(() => new Map<string, string>()))], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `ticket-registrations-2026-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch { toast.error('Could not export ticket registrations'); }
    finally { setExporting(false); }
  }

  function onSelectedChange(id: string, selected: boolean) {
    setSelectedIds(current => {
      const next = new Set(current);
      if (selected) next.add(id); else next.delete(id);
      return next;
    });
    setConfirmingDelete(false);
  }

  async function deleteSelected() {
    setDeleting(true);
    const ids = [...selectedIds];
    const failed: string[] = [];
    for (const id of ids) {
      const { error } = await supabase.from('ticket_registrations').delete().eq('id', id);
      if (error) failed.push(id);
    }
    const deleted = ids.filter(id => !failed.includes(id));
    if (deleted.length) onDeleted(deleted);
    setSelectedIds(new Set(failed));
    setConfirmingDelete(false);
    setDeleting(false);
    if (failed.length) toast.error(`Could not delete ${failed.length} registration${failed.length === 1 ? '' : 's'}. They remain selected so you can retry.`);
    else toast.success(deleted.length === 1 ? 'Registration deleted' : `${deleted.length} registrations deleted`);
  }

  return <div className="p-6 text-foreground">
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h3 className="text-2xl font-semibold">Ticket Registrations 2026</h3>
      <Button variant="outline" onClick={exportAll} disabled={exporting || !ready || !registrations.length}><Download />{exporting ? 'Exporting…' : 'Export spreadsheet (.csv)'}</Button>
    </div>
    <div className="flex flex-wrap gap-4 mb-6">
      <div className="w-full sm:w-44">
        <label className="block text-sm text-muted-foreground mb-2" id="ticket-type-label">Ticket type</label>
        <Select value={ticketType} onValueChange={value => { setTicketType(value); if (value === 'business') setUniversity('all'); }}>
          <SelectTrigger aria-labelledby="ticket-type-label" className="bg-card border-border"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All ticket types</SelectItem><SelectItem value="university">University</SelectItem><SelectItem value="business">Business</SelectItem></SelectContent>
        </Select>
      </div>
      <div className="min-w-0 w-full sm:flex-1">
        <label className="block text-sm text-muted-foreground mb-2" id="university-label">University / institution</label>
        <Select value={university} onValueChange={value => { setUniversity(value); if (value !== 'all') setTicketType('university'); }}>
          <SelectTrigger aria-labelledby="university-label" className="bg-card border-border [&>span]:truncate"><SelectValue /></SelectTrigger>
          <SelectContent className="max-w-[min(600px,90vw)]"><SelectItem value="all">All universities / institutions</SelectItem>{universities.map(name => <SelectItem key={name} value={name} className="break-words">{name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
    <dl aria-label="Registration summary" className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 mb-6">
      {([['Registrations', summary.registrations], ['Tickets', summary.tickets]] as const).map(([label, count]) =>
        <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-2xl font-semibold mt-1">{count}</dd></div>)}
    </dl>
    {!ready && <div role="status" className="mb-4 text-muted-foreground">{failed ? <><span>Invoice tracking could not be loaded. </span><Button variant="outline" size="sm" onClick={refresh}>Retry</Button></> : 'Loading invoice tracking…'}</div>}
    {selectedIds.size > 0 && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/50 px-4 py-3">
      <span className="text-sm text-muted-foreground">{selectedIds.size} selected</span>
      {confirmingDelete
        ? <span className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Delete {selectedIds.size === 1 ? 'this registration' : `these ${selectedIds.size} registrations`} and their invoice tracking? This cannot be undone.</span>
            <Button size="sm" variant="destructive" disabled={deleting} onClick={deleteSelected}>{deleting ? 'Deleting…' : 'Yes, delete'}</Button>
            <Button size="sm" variant="outline" disabled={deleting} onClick={() => setConfirmingDelete(false)}>Cancel</Button>
          </span>
        : <span className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedIds(new Set())}>Clear selection</Button>
            <Button size="sm" variant="destructive" onClick={() => setConfirmingDelete(true)}>Delete selected</Button>
          </span>}
    </div>}
    {registrations.length === 0 ? <p className="text-muted-foreground text-center py-12">No ticket registrations yet.</p>
      : filtered.length === 0 ? <p className="text-muted-foreground text-center py-12">No registrations match these filters.</p>
      : <div className="space-y-4">{filtered.map(r => <RegistrationCard groups={groups} key={r.id} registration={r} ready={ready}
          selected={selectedIds.has(r.id)} onSelectedChange={onSelectedChange}
          tracking={trackingByRegistration.get(r.id) ?? defaultTracking(r.id)}
          onSaved={saved => setTracking(current => [...current.filter(t => t.registration_id !== saved.registration_id), saved])} />)}</div>}
  </div>;
}