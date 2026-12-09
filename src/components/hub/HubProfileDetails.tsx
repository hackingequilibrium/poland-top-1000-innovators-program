import { useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, Globe, Linkedin, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { safeHubUrl, type HubDirectoryPerson } from "@/lib/hub";

export function ProfileBio({ bio }: { bio: string }) {
  const text = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const element = text.current;
    if (!element) return;
    const measure = () => { if (!expanded) setOverflows(element.scrollHeight > element.clientHeight + 1); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [bio, expanded]);
  return <section>
    <h3 className="mb-2 text-sm font-semibold text-hub-muted">About</h3>
    <p ref={text} className={`whitespace-pre-line text-base leading-7 text-hub-foreground ${expanded ? "" : "line-clamp-4"}`}>{bio}</p>
    {overflows && <Button variant="ghost" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="hub-focus mt-1 h-auto px-0 py-1 text-sm font-bold text-hub-foreground hover:bg-transparent hover:text-hub-foreground hover:underline">{expanded ? "Read less" : "Read more"}</Button>}
  </section>;
}

const action = "hub-focus h-10 shrink-0 rounded-lg border-hub-border bg-hub-surface px-3 text-sm font-semibold text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground";

export function ProfileContact({ person, onDownload }: { person: HubDirectoryPerson; onDownload: () => void }) {
  const linkedin = safeHubUrl(person.linkedin_url);
  const website = safeHubUrl(person.website);
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); toast.success("Email copied"); }
    catch { toast.error("Couldn’t copy. Please select and copy the address."); }
  };
  return <section className="border-t border-hub-border pt-5">
    <h3 className="mb-3 text-sm font-semibold text-hub-muted">Contact</h3>
    <div className="space-y-3">
      {person.email && <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 basis-48 items-start gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-hub-muted" /><span className="min-w-0 select-text break-all text-sm">{person.email}</span></div>
        <Button variant="outline" className={action} onClick={() => void copy(person.email ?? "")}>Copy</Button>
        <Button asChild variant="outline" className={action}><a href={`mailto:${person.email}`}>Write</a></Button>
      </div>}
      {person.phone && <div className="flex items-center gap-3 text-sm"><Phone className="h-4 w-4 shrink-0 text-hub-muted" /><a href={`tel:${person.phone}`} className="hub-focus select-text break-all hover:underline">{person.phone}</a></div>}
      {linkedin && <a href={linkedin} target="_blank" rel="noreferrer" className="hub-focus flex min-h-11 items-center gap-3 text-sm hover:underline"><Linkedin className="h-4 w-4 shrink-0 text-hub-muted" />LinkedIn profile<ArrowUpRight className="ml-auto h-4 w-4 text-hub-muted" /></a>}
      {website && <a href={website} target="_blank" rel="noreferrer" className="hub-focus flex min-h-11 items-center gap-3 text-sm hover:underline"><Globe className="h-4 w-4 shrink-0 text-hub-muted" />Website<ArrowUpRight className="ml-auto h-4 w-4 text-hub-muted" /></a>}
      <Button variant="ghost" onClick={onDownload} className="hub-focus h-auto whitespace-normal px-0 py-2 text-left text-sm font-bold text-hub-foreground hover:bg-transparent hover:text-hub-foreground hover:underline">Download contact card (vCard)</Button>
    </div>
  </section>;
}