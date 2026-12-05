import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Upload } from "lucide-react";
import { speakerCards } from "@/components/top1000/Sections";
import { ACCENTS, AccentId, LAYOUTS, LAYOUT_SIZES, LayoutId, Person } from "@/components/speaker-card/Layouts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const HEADLINES = ["I'm speaking at", "Meet me at", "Official speaker"];
const GROUP_HEADLINES = ["Meet our speakers", "Speaking at TOP 1000"];

const SpeakerCard = () => {
  const [layout, setLayout] = useState<LayoutId>("square");
  const [accent, setAccent] = useState<AccentId>("red");
  const [speakerId, setSpeakerId] = useState("");
  const [person, setPerson] = useState<Person>({ name: "Your Name", role: "Your title", org: "", image: "" });
  const [headline, setHeadline] = useState(HEADLINES[0]);
  const [groupHeadline, setGroupHeadline] = useState(GROUP_HEADLINES[0]);
  const [groupIds, setGroupIds] = useState<string[]>([]);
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
    document.title = "Speaker Image Generator | TOP 1000 Summit II";
    return () => { if (created) meta?.remove(); else if (meta) meta.content = prev; };
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWrapW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Prefill from the address bar so a ready-made link can be sent to one speaker,
  // e.g. /speaker-card?speaker=zuzanna-stamirowska&layout=square&accent=blue
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const l = q.get("layout");
    if (l && l in LAYOUT_SIZES) setLayout(l as LayoutId);
    const a = q.get("accent");
    if (a && a in ACCENTS) setAccent(a as AccentId);
    const h = q.get("headline");
    if (h) setHeadline(h);
    const gh = q.get("groupHeadline");
    if (gh) setGroupHeadline(gh);
    const g = q.get("group");
    if (g) setGroupIds(g.split(",").map((x) => x.trim()).filter((id) => speakerCards.some((s) => s.id === id)).slice(0, 8));
    const s = q.get("speaker");
    if (s) {
      const found = speakerCards.find((x) => x.id === s || x.name.toLowerCase() === s.toLowerCase());
      if (found) {
        setSpeakerId(found.id);
        setPerson({ name: found.name, role: found.role, org: "", image: found.image });
      }
    }
  }, []);

  const pickSpeaker = (id: string) => {
    setSpeakerId(id);
    const s = speakerCards.find((x) => x.id === id);
    if (s) setPerson({ name: s.name, role: s.role, org: "", image: s.image });
  };

  const onUpload = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPerson((p) => ({ ...p, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const people: Person[] = useMemo(
    () => groupIds.map((id) => speakerCards.find((s) => s.id === id)).filter(Boolean).map((s) => ({ name: s!.name, role: s!.role, org: "", image: s!.image })),
    [groupIds],
  );

  const toggleGroup = (id: string) =>
    setGroupIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= 8 ? ids : [...ids, id]));

  const size = LAYOUT_SIZES[layout];
  const maxH = 720;
  const scale = Math.min(wrapW / size.w, maxH / size.h);
  const Card = LAYOUTS[layout];

  const download = async () => {
    if (!canvasRef.current) return;
    setBusy(true);
    try {
      await document.fonts.ready;
      const url = await toPng(canvasRef.current, { width: size.w, height: size.h, pixelRatio: 1, cacheBust: true, style: { transform: "none" } });
      const a = document.createElement("a");
      const slug = (layout === "group" ? "speakers" : person.name).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-");
      a.download = `top1000-${slug}-${layout}.png`;
      a.href = url;
      a.click();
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
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">Speaker image generator</h1>
        <p className="mt-2 max-w-2xl text-summit-muted">Create your own image to share on LinkedIn, Instagram or X. Pick yourself from the list, adjust the text, choose a layout and download.</p>

        <div className="mt-10 grid gap-10 lg:grid-cols-[380px_1fr]">
          <div className="space-y-7">
            <div>
              <Label className="text-summit-muted">Layout</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(LAYOUT_SIZES) as LayoutId[]).map((id) => (
                  <button key={id} type="button" className={chip(layout === id)} onClick={() => setLayout(id)}>{LAYOUT_SIZES[id].label}</button>
                ))}
              </div>
            </div>

            {layout === "group" ? (
              <>
                <div>
                  <Label htmlFor="gh" className="text-summit-muted">Headline</Label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {GROUP_HEADLINES.map((h) => <button key={h} type="button" className={chip(groupHeadline === h)} onClick={() => setGroupHeadline(h)}>{h}</button>)}
                  </div>
                  <Input id="gh" className={`mt-2 ${field}`} value={groupHeadline} onChange={(e) => setGroupHeadline(e.target.value)} />
                </div>
                <div>
                  <Label className="text-summit-muted">Speakers ({groupIds.length}/8)</Label>
                  <div className="mt-2 max-h-72 space-y-1 overflow-y-auto rounded-md border border-summit-muted/30 p-2">
                    {speakerCards.map((s) => (
                      <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-summit-surface">
                        <input type="checkbox" checked={groupIds.includes(s.id)} onChange={() => toggleGroup(s.id)} disabled={!groupIds.includes(s.id) && groupIds.length >= 8} />
                        {s.name}
                      </label>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="sp" className="text-summit-muted">Speaker</Label>
                  <select id="sp" value={speakerId} onChange={(e) => pickSpeaker(e.target.value)} className={`mt-2 h-10 w-full rounded-md border px-3 text-sm ${field}`}>
                    <option value="">Choose your name…</option>
                    {speakerCards.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-3">
                  <div><Label htmlFor="nm" className="text-summit-muted">Name</Label><Input id="nm" className={`mt-1 ${field}`} value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} /></div>
                  <div><Label htmlFor="rl" className="text-summit-muted">Title</Label><Input id="rl" className={`mt-1 ${field}`} value={person.role} onChange={(e) => setPerson({ ...person, role: e.target.value })} /></div>
                  <div><Label htmlFor="og" className="text-summit-muted">Organization (optional)</Label><Input id="og" className={`mt-1 ${field}`} value={person.org} onChange={(e) => setPerson({ ...person, org: e.target.value })} /></div>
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
              </>
            )}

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
                  <Card person={person} people={people} headline={layout === "group" ? groupHeadline : headline} accent={accent} />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-center">
              <Button onClick={download} disabled={busy || (layout === "group" && people.length === 0)} size="lg">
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
