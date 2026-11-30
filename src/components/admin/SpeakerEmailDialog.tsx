import { useEffect, useMemo, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import type { ConfirmedSpeaker } from "@/data/agenda2026";
import { generateSpeakerEmail } from "@/lib/speakerEmails";
import type { SummitLocation2026 } from "@/lib/locations2026";
import type { SpeakerEmailTracking } from "@/lib/speakerEmailTracking";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  speaker: ConfirmedSpeaker;
  affiliations: Record<string, string>;
  locations: SummitLocation2026[];
  moderators: ReadonlySet<string>;
  tracking: SpeakerEmailTracking;
  galaRsvpUrl: string;
  saving: boolean;
  onGalaChange: (checked: boolean) => void;
  onClose: () => void;
};

async function copyPlainText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  }
}

async function copyRichText(element: HTMLElement) {
  const html = element.innerHTML;
  const plain = element.innerText;
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([plain], { type: "text/plain" }),
        }),
      ]);
      return true;
    } catch {
      // Fall through to a selection copy, which also retains rich text and links.
    }
  }
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(element);
  selection?.removeAllRanges();
  selection?.addRange(range);
  const copied = document.execCommand("copy");
  selection?.removeAllRanges();
  return copied;
}

export function SpeakerEmailDialog({ speaker, affiliations, locations, moderators, tracking, galaRsvpUrl, saving, onGalaChange, onClose }: Props) {
  const [subject, setSubject] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const generated = useMemo(() => generateSpeakerEmail({
    speaker,
    affiliations,
    locations,
    moderators,
    includeGala: tracking.gala_invitation,
    galaRsvpUrl,
  }), [speaker, affiliations, locations, moderators, tracking.gala_invitation, galaRsvpUrl]);

  useEffect(() => {
    setSubject(generated.subject);
  }, [generated]);

  const copySubject = async () => {
    const copied = await copyPlainText(subject);
    if (copied) toast.success("Subject copied");
    else toast.error("Could not copy the subject");
  };

  const copyEmail = async () => {
    if (!bodyRef.current) return;
    const copied = await copyRichText(bodyRef.current);
    if (copied) toast.success("Email copied with formatting and links");
    else toast.error("Could not copy the email");
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100%-2rem)] max-w-4xl flex-col overflow-hidden bg-background">
        <DialogHeader>
          <DialogTitle>Generate Email — {speaker.name}</DialogTitle>
          <DialogDescription>
            Edit the subject or any part of the email before copying. Nothing is sent automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
          <div className="space-y-2">
            <Label htmlFor="generated-email-subject">Subject</Label>
            <Input id="generated-email-subject" className="bg-background text-foreground" value={subject} onChange={(event) => setSubject(event.target.value)} />
          </div>
          <div className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-3">
            <Checkbox id="generated-email-gala" checked={tracking.gala_invitation} disabled={saving} onCheckedChange={(checked) => onGalaChange(checked === true)} />
            <div>
              <Label htmlFor="generated-email-gala">Include Gala Dinner invitation</Label>
              <p className="mt-1 text-xs text-muted-foreground">Changing this option regenerates the email body and replaces manual edits.</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="generated-email-body">Email body</Label>
            <div
              id="generated-email-body"
              ref={bodyRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="Email body"
              dangerouslySetInnerHTML={{ __html: generated.html }}
              className="min-h-[420px] rounded-md border border-input bg-background px-5 py-4 text-sm leading-relaxed text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_a]:text-primary [&_a]:underline [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_li]:mb-3 [&_p]:mb-4 [&_section]:mb-6 [&_ul]:pl-6"
            />
          </div>
        </div>
        <DialogFooter className="gap-2 border-t border-border pt-4 sm:space-x-0">
          <Button type="button" variant="outline" onClick={() => void copySubject()}><Copy aria-hidden="true" /> Copy Subject</Button>
          <Button type="button" onClick={() => void copyEmail()}><Copy aria-hidden="true" /> Copy Email</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
