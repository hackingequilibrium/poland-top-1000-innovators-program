import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID, type HubAnnouncement, type HubAssignment, type HubMembership, type HubPerson, type HubWorkshopBlock, type HubWorkshopGroup } from "@/lib/hub";
import { HubParticipants, type AdminParticipant } from "@/components/admin/HubParticipants";
import { HubAssignments } from "@/components/admin/HubAssignments";
import { HubAnnouncements } from "@/components/admin/HubAnnouncements";
import { HubJoinRequests, type HubJoinRequest } from "@/components/admin/HubJoinRequests";
import { HubMeetLog } from "@/components/admin/HubMeetLog";
import { HubBadges } from "@/components/admin/HubBadges";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function HubAdmin() {
  const [people, setPeople] = useState<HubPerson[]>([]);
  const [memberships, setMemberships] = useState<HubMembership[]>([]);
  const [blocks, setBlocks] = useState<HubWorkshopBlock[]>([]);
  const [groups, setGroups] = useState<HubWorkshopGroup[]>([]);
  const [assignments, setAssignments] = useState<HubAssignment[]>([]);
  const [announcements, setAnnouncements] = useState<HubAnnouncement[]>([]);
  const [readCounts, setReadCounts] = useState<Record<string, number>>({});
  const [requests, setRequests] = useState<HubJoinRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [p, m, b, g, a, n, r, q] = await Promise.all([
      supabase.from("hub_people").select("*").order("created_at"),
      supabase.from("hub_memberships").select("*").eq("event_id", HUB_EVENT_ID),
      supabase.from("hub_workshop_blocks").select("*").eq("event_id", HUB_EVENT_ID).order("day_number"),
      supabase.from("hub_workshop_groups").select("*").order("group_key"),
      supabase.from("hub_assignments").select("*").eq("event_id", HUB_EVENT_ID),
      supabase.from("hub_announcements").select("*").eq("event_id", HUB_EVENT_ID).order("created_at", { ascending: false }),
      supabase.from("hub_announcement_reads").select("announcement_id"),
      supabase.from("hub_join_requests").select("*").eq("event_id", HUB_EVENT_ID).order("created_at", { ascending: false }),
    ]);
    const error = p.error || m.error || b.error || g.error || a.error || n.error || r.error || q.error;
    if (error) { toast.error(`Couldn’t load Hub administration: ${error.message}`); setLoading(false); return; }
    setPeople((p.data ?? []) as HubPerson[]); setMemberships((m.data ?? []) as HubMembership[]); setBlocks((b.data ?? []) as HubWorkshopBlock[]);
    setGroups((g.data ?? []) as HubWorkshopGroup[]); setAssignments((a.data ?? []) as HubAssignment[]); setAnnouncements((n.data ?? []) as HubAnnouncement[]);
    const counts: Record<string, number> = {}; for (const row of r.data ?? []) counts[row.announcement_id] = (counts[row.announcement_id] ?? 0) + 1;
    setRequests((q.data ?? []) as HubJoinRequest[]);
    setReadCounts(counts); setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const participants: AdminParticipant[] = memberships.flatMap((membership) => {
    const person = people.find((candidate) => candidate.id === membership.person_id);
    return person ? [{ person, membership }] : [];
  });

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin" /></div>;
  return <Tabs defaultValue="participants"><TabsList><TabsTrigger value="participants">Participants &amp; invitations</TabsTrigger><TabsTrigger value="requests">Requests to join{requests.some((request) => request.status === "pending") ? ` (${requests.filter((request) => request.status === "pending").length})` : ""}</TabsTrigger><TabsTrigger value="workshops">Workshop assignments</TabsTrigger><TabsTrigger value="announcements">Announcements</TabsTrigger><TabsTrigger value="meetings">Meetings</TabsTrigger><TabsTrigger value="badges">Badges</TabsTrigger></TabsList><TabsContent value="participants"><HubParticipants rows={participants} onRefresh={load} /></TabsContent><TabsContent value="requests"><HubJoinRequests requests={requests} onRefresh={load} /></TabsContent><TabsContent value="workshops"><HubAssignments participants={participants} blocks={blocks} groups={groups} assignments={assignments} onRefresh={load} /></TabsContent><TabsContent value="announcements"><HubAnnouncements announcements={announcements} participants={participants} groups={groups} readCounts={readCounts} onRefresh={load} /></TabsContent><TabsContent value="meetings"><HubMeetLog /></TabsContent><TabsContent value="badges"><HubBadges participants={participants} /></TabsContent></Tabs>;
}
