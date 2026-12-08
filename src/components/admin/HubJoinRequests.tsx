import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { participationLabel } from "@/lib/hubAccess";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type HubJoinRequest = Database["public"]["Tables"]["hub_join_requests"]["Row"];

export function HubJoinRequests({ requests, onRefresh }: { requests: HubJoinRequest[]; onRefresh: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const pending = requests.filter((request) => request.status === "pending");
  const reviewed = requests.filter((request) => request.status !== "pending");

  const approve = async (request: HubJoinRequest) => {
    if (!window.confirm(`Approve ${request.full_name} and email their Hub invitation to ${request.email}?`)) return;
    setBusy(request.id);
    const { data: membershipId, error } = await supabase.rpc("hub_approve_join_request", { p_request_id: request.id });
    if (error || !membershipId) { setBusy(null); toast.error("The request could not be approved. Please try again."); return; }
    const { data, error: inviteError } = await supabase.functions.invoke("hub-invite", { body: { membershipIds: [membershipId], redirectTo: `${window.location.origin}/hub`, customMessage: "Your request to join the Hub has been approved." } });
    setBusy(null);
    if (inviteError || !data?.sent) toast.error("Approved and added to participants, but the invitation email failed. Resend it from Participants & invitations.");
    else toast.success(`${request.full_name} approved and invited.`);
    await onRefresh();
  };

  const decline = async (request: HubJoinRequest) => {
    if (!window.confirm(`Decline ${request.full_name}’s request and email them the decision?`)) return;
    setBusy(request.id);
    const { error } = await supabase.rpc("hub_decline_join_request", { p_request_id: request.id });
    if (error) { setBusy(null); toast.error("The request could not be declined. Please try again."); return; }
    const { data, error: emailError } = await supabase.functions.invoke("send-transactional-email", { body: { templateName: "hub-request-declined", recipientEmail: request.email, idempotencyKey: `hub-request-declined-${request.id}`, templateData: { fullName: request.full_name } } });
    setBusy(null);
    if (emailError || data?.success === false) toast.error("Declined, but the email to the requester could not be sent.");
    else toast.success(`${request.full_name}’s request declined.`);
    await onRefresh();
  };

  const when = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

  return <Card>
    <CardHeader><CardTitle>Requests to join ({pending.length} waiting)</CardTitle></CardHeader>
    <CardContent className="space-y-8">
      <p className="text-sm text-muted-foreground">People who asked for Hub access from the sign-in page. Approving adds them to participants (hidden from the directory until they choose otherwise) and emails their invitation. Declining emails them the decision. Each email address can only have one request.</p>
      {pending.length ? <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Organization and title</TableHead><TableHead>Taking part as</TableHead><TableHead>Received</TableHead><TableHead className="text-right">Decision</TableHead></TableRow></TableHeader><TableBody>{pending.map((request) => <TableRow key={request.id}>
        <TableCell><p className="font-medium">{request.full_name}</p><p className="text-sm text-muted-foreground">{request.email}</p></TableCell>
        <TableCell>{request.organization_title}</TableCell>
        <TableCell>{participationLabel(request.participation)}</TableCell>
        <TableCell className="whitespace-nowrap text-sm">{when(request.created_at)}</TableCell>
        <TableCell><div className="flex justify-end gap-2"><Button size="sm" disabled={busy === request.id} onClick={() => void approve(request)}><Check /> Approve</Button><Button size="sm" variant="outline" disabled={busy === request.id} onClick={() => void decline(request)}><X /> Decline</Button></div></TableCell>
      </TableRow>)}</TableBody></Table></div> : <p className="py-8 text-center text-sm text-muted-foreground">No requests are waiting for review.</p>}
      {reviewed.length > 0 && <div><h3 className="mb-3 text-sm font-semibold">Reviewed</h3><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Taking part as</TableHead><TableHead>Decision</TableHead><TableHead>Reviewed</TableHead></TableRow></TableHeader><TableBody>{reviewed.map((request) => <TableRow key={request.id}>
        <TableCell><p className="font-medium">{request.full_name}</p><p className="text-sm text-muted-foreground">{request.email}</p></TableCell>
        <TableCell>{participationLabel(request.participation)}</TableCell>
        <TableCell><Badge variant={request.status === "approved" ? "default" : "secondary"} className="capitalize">{request.status}</Badge></TableCell>
        <TableCell className="whitespace-nowrap text-sm">{request.reviewed_at ? when(request.reviewed_at) : ""}</TableCell>
      </TableRow>)}</TableBody></Table></div></div>}
    </CardContent>
  </Card>;
}
