import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, Loader2, Rocket, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_ID } from "@/lib/hub";
import { feedbackAction, listedStartups, STARTUP_FEEDBACK_MAX, STARTUP_FEEDBACK_NOTICE, type HubStartup } from "@/lib/hubStartups";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type MyNote = { id: string; startup_id: string; feedback: string };

/** Private feedback for the pitching startups: a participant sees only their own notes, never anyone else's. */
export function HubStartups({ personId }: { personId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ["hub-startups", personId];
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const [startups, notes] = await Promise.all([
        supabase.from("hub_startups").select("id,position,name,presenters,summary").eq("event_id", HUB_EVENT_ID).order("position"),
        supabase.from("hub_startup_feedback").select("id,startup_id,feedback").eq("person_id", personId),
      ]);
      if (startups.error) throw startups.error;
      if (notes.error) throw notes.error;
      return { startups: (startups.data ?? []) as HubStartup[], notes: (notes.data ?? []) as MyNote[] };
    },
  });
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const all = useMemo(() => listedStartups(data?.startups ?? []), [data]);
  const shown = useMemo(() => listedStartups(data?.startups ?? [], search), [data, search]);
  const noteByStartup = useMemo(() => new Map((data?.notes ?? []).map((note) => [note.startup_id, note])), [data]);
  const open = all.find((startup) => startup.id === openId) ?? null;
  const saved = open ? noteByStartup.get(open.id)?.feedback ?? "" : "";
  const action = feedbackAction(text, saved);
  const done = all.filter((startup) => noteByStartup.has(startup.id)).length;

  useEffect(() => { if (openId) setText(noteByStartup.get(openId)?.feedback ?? ""); /* only when another startup is opened */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);

  const close = () => {
    if (action !== "none" && !window.confirm("Discard your unsaved feedback?")) return;
    setOpenId(null);
  };
  const save = async () => {
    if (!open || action === "none" || action === "too-long") return;
    setSaving(true);
    const existing = noteByStartup.get(open.id);
    const { error } = action === "remove"
      ? await supabase.from("hub_startup_feedback").delete().eq("id", existing!.id)
      : await supabase.from("hub_startup_feedback").upsert({ startup_id: open.id, person_id: personId, feedback: text.trim() }, { onConflict: "startup_id,person_id" });
    setSaving(false);
    if (error) { toast.error("Couldn’t save your feedback. Please try again."); return; }
    await queryClient.invalidateQueries({ queryKey });
    toast.success(action === "remove" ? "Feedback removed." : "Feedback saved.");
    setOpenId(null);
  };

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Startups</h1>
      <p className="mt-3 text-hub-muted" role="status">{all.length > 0 ? `Feedback given for ${done} of ${all.length} · ` : ""}share your advice with each team — only the organizers read it</p>

      {isLoading && <div className="mt-12 flex justify-center" role="status"><Loader2 className="h-6 w-6 animate-spin text-hub-muted" /></div>}
      {isError && <div className="mt-8 rounded-2xl border border-hub-border bg-hub-surface p-8 text-center"><p className="text-sm text-hub-muted">The startups could not be loaded.</p><Button variant="outline" onClick={() => void refetch()} className="mt-4 rounded-lg border-hub-border bg-hub-surface font-bold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground">Try again</Button></div>}

      {data && all.length === 0 && <div className="mt-8 rounded-2xl border border-dashed border-hub-border p-12 text-center">
        <Rocket className="mx-auto h-9 w-9 text-hub-muted" />
        <h2 className="mt-4 font-display text-xl">Startups coming soon</h2>
        <p className="mt-2 text-sm text-hub-muted">The pitching startups will be listed here so you can leave feedback for each one.</p>
      </div>}

      {all.length > 0 && <>
        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-hub-muted" />
          <Input type="search" aria-label="Search startups" placeholder={`Search ${all.length} startups`} value={search} onChange={(event) => setSearch(event.target.value)} className="h-12 rounded-2xl border-hub-border bg-hub-surface pl-12 text-base text-hub-foreground placeholder:text-hub-muted" />
        </div>
        {shown.length === 0 && <p className="mt-8 text-center text-sm text-hub-muted">No startup matches “{search}”.</p>}
        <ul className="mt-4 overflow-hidden rounded-[20px] border border-hub-border bg-hub-surface" aria-label="Startups">
          {shown.map((startup) => {
            const given = noteByStartup.has(startup.id);
            return <li key={startup.id} className="border-b border-hub-border last:border-b-0">
              <button type="button" onClick={() => setOpenId(startup.id)} className="hub-focus flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-hub sm:px-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hub-raised text-sm font-bold text-hub-foreground" aria-hidden="true">{startup.position}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold leading-snug">{startup.name}</span>
                  {startup.presenters && <span className="mt-0.5 block text-sm leading-snug text-hub-muted">{startup.presenters}</span>}
                  <span className={`mt-1 flex items-center gap-1 text-sm font-bold ${given ? "text-hub-success" : "text-[#1E2B6E]"}`}>{given ? <><Check className="h-4 w-4" aria-hidden="true" /> Feedback saved · Edit</> : "Add feedback"}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-hub-muted" aria-hidden="true" />
              </button>
            </li>;
          })}
        </ul>
      </>}

      <Dialog open={Boolean(open)} onOpenChange={(next) => { if (!next) close(); }}>
        <DialogContent className="hub-light max-h-[90dvh] gap-0 overflow-y-auto border-hub-border bg-hub-surface p-6 text-hub-foreground sm:max-w-lg sm:rounded-3xl sm:p-8 [&>button]:hidden">
          {open && <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
            <p className="text-sm font-bold text-hub-muted">Startup {open.position}</p>
            <DialogTitle className="mt-1 font-display text-2xl font-extrabold leading-tight">{open.name}</DialogTitle>
            {open.presenters && <p className="mt-1 text-sm text-hub-muted">{open.presenters}</p>}
            {open.summary && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{open.summary}</p>}
            <Label htmlFor="startup-feedback" className="mt-6 block text-sm font-bold">Your feedback</Label>
            <Textarea id="startup-feedback" rows={7} value={text} onChange={(event) => setText(event.target.value)} placeholder="What stood out, what could be stronger, who they should talk to…" className="mt-2 rounded-2xl border-hub-border bg-hub-surface p-4 text-base text-hub-foreground placeholder:text-hub-muted" />
            <p className={`mt-1 text-right text-xs ${action === "too-long" ? "font-bold text-hub-accent" : "text-hub-muted"}`}>{text.trim().length} / {STARTUP_FEEDBACK_MAX}</p>
            <DialogDescription className="mt-2 text-sm leading-relaxed text-hub-muted">{STARTUP_FEEDBACK_NOTICE}</DialogDescription>
            <Button type="submit" disabled={saving || action === "none" || action === "too-long"} className="hub-primary hub-focus mt-5 h-12 w-full rounded-xl px-5 text-sm font-bold">{saving ? "Saving…" : action === "remove" ? "Remove feedback" : saved ? "Save changes" : "Save feedback"}</Button>
            <button type="button" onClick={close} className="hub-focus mx-auto mt-2 block rounded-md px-4 py-3 text-sm font-bold text-hub-muted hover:text-hub-foreground">Cancel</button>
          </form>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
