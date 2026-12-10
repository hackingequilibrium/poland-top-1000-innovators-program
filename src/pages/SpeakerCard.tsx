import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Upload } from "lucide-react";
import { speakerCards } from "@/components/top1000/Sections";
import { ACCENTS, AccentId, LAYOUTS, LAYOUT_SIZES, Person, organizationFromRole } from "@/components/speaker-card/Layouts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLocation } from "react-router-dom";

const HEADLINES = ["Meet me at", "I'm speaking at", "Official speaker", "Organizer", "Volunteer"];

const SpeakerCard = ({ showSpeakerDropdown = true, title = "Speaker image generator" }: { showSpeakerDropdown?: boolean; title?: string }) => {
  const { pathname } = useLocation();
  const [accent, setAccent] = useState<AccentId>("red");
  const [speakerId, setSpeakerId] = useState("");
  const [person, setPerson] = useState<Person>({ name: "Your Name", org: "", image: "" });
  const [headline, setHeadline] = useState("Meet me at");
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapW, setWrapW] = useState(600);

  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const created = !meta;
    if (!meta) { meta = document.createElement("meta"); meta.name = "robots"; document.head.appendChild(meta); }
    const prev = meta.content;
    meta.content = "noindex, nofollow";
    document.title = `${title === "Speaker image generator" ? "Speaker Image Generator" : title} | TOP 1000 Summit II`;
    return () => { if (created) meta?.remove(); else if (meta) meta.content = prev; };
  }, [title]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWrapW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Prefill from the address bar so a ready-made link can be sent to one speaker,
  // e.g. /speaker-card?speaker=zuzanna-stamirowska&accent=blue
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const a = q.get("accent");
    if (a && a in ACCENTS) setAccent(a as AccentId);
    const h = q.get("headline");
    if (h) setHeadline(h);
    const s = q.get("speaker");
    if (s) {
      const found = speakerCards.find((x) => x.id === s || x.name.toLowerCase() === s.toLowerCase());
      if (found) {
        setSpeakerId(found.id);
        setPerson({ name: found.name, org: organizationFromRole(found.role), image: found.image });
      }
    }
  }, []);

  const pickSpeaker = (id: string) => {
    setSpeakerId(id);
    const s = speakerCards.find((x) => x.id === id);
    if (s) setPerson({ name: s.name, org: organizationFromRole(s.role), image: s.image });
  };

  const onUpload = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPerson((p) => ({ ...p, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const size = LAYOUT_SIZES.square;
  const maxH = 720;
  const scale = Math.min(wrapW / size.w, maxH / size.h);
  const Card = LAYOUTS.square;

  const download = async () => {
    if (!canvasRef.current) return;
    setBusy(true);
    try {
      await document.fonts.ready;
      const url = await toPng(canvasRef.current, { width: size.w, height: size.h, pixelRatio: 1, cacheBust: true, style: { transform: "none" } });
      const a = document.createElement("a");
      const slug = person.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-");
      a.download = `top1000-${slug}-square.png`;
      a.href = url;
      a.click();
      // Log who saved an image for the admin tracker: text only, the photo never leaves the device.
      const picked = speakerCards.find((x) => x.id === speakerId);
      void supabase.from("speaker_card_downloads").insert({
        name: person.name.trim().slice(0, 200) || "(no name)",
        organization: person.org.trim().slice(0, 200),
        headline: headline.trim().slice(0, 200),
        page: pathname,
        from_speaker_list: !!picked && picked.name === person.name,
      }).then(({ error }) => { if (error) console.error("Download log failed:", error); });
    } catch (e) {
      console.error(e);
      toast.error("Couldn't create the image. Please try again or use a different photo.");
    } finally {
      setBusy(false);
    }
  };

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm transition-colors ${active ? "border-summit-accent bg-summit-accent/15 text-summit-foreground" : "border-summit-muted/30 text-summit-muted hover:text-summit-foreground"}`;
  const field = "bg-summit-surface border-summit-muted/30 text-summit-foreground";

  return (
    <div className="min-h-screen bg-summit text-summit-foreground">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-summit-accent">TOP 1000 Summit II</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">{title}</h1>

        <div className="mt-10 grid gap-10 lg:grid-cols-[380px_1fr]">
          <div className="space-y-7">
            {showSpeakerDropdown && <div>
              <Label htmlFor="sp" className="text-summit-muted">Speaker</Label>
              <select id="sp" value={speakerId} onChange={(e) => pickSpeaker(e.target.value)} className={`mt-2 h-10 w-full rounded-md border px-3 text-sm ${field}`}>
                <option value="">Choose your name…</option>
                {speakerCards.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>}
            <div className="space-y-3">
              <div><Label htmlFor="nm" className="text-summit-muted">Name</Label><Input id="nm" className={`mt-1 ${field}`} value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} /></div>
              <div><Label htmlFor="og" className="text-summit-muted">Organization</Label><Input id="og" className={`mt-1 ${field}`} value={person.org} onChange={(e) => setPerson({ ...person, org: e.target.value })} /></div>
            </div>
            <div>
              <Label className="text-summit-muted">Photo</Label>
              <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-summit-muted/40 px-4 py-3 text-sm text-summit-muted hover:text-summit-foreground">
                <Upload className="h-4 w-4" /> Upload your own photo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
              </label>
              <p className="mt-1 text-xs text-summit-muted">Your photo stays on your device and is never uploaded to us.</p>
            </div>
            <div>
              <Label htmlFor="hl" className="text-summit-muted">Headline</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {HEADLINES.map((h) => <button key={h} type="button" className={chip(headline === h)} onClick={() => setHeadline(h)}>{h}</button>)}
              </div>
              <Input id="hl" className={`mt-2 ${field}`} value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>
            <div>
              <Label className="text-summit-muted">Accent colour</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(ACCENTS) as AccentId[]).map((id) => (
                  <button key={id} type="button" className={chip(accent === id)} onClick={() => setAccent(id)}>
                    <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: ACCENTS[id].value }} />{ACCENTS[id].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <div ref={wrapRef} className="w-full min-w-0">
              <div className="mx-auto overflow-hidden rounded-lg shadow-summit-card" style={{ width: size.w * scale, height: size.h * scale }}>
                <div ref={canvasRef} style={{ width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
                  <Card person={person} people={[]} headline={headline} accent={accent} />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-center">
              <Button onClick={download} disabled={busy} size="lg">
                <Download className="mr-2 h-4 w-4" />{busy ? "Preparing…" : "Download PNG"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpeakerCard;
