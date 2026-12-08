import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, ShieldCheck, Upload, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { HUB_EVENT_SLUG, HUB_OBJECTIVES, HUB_VERTICALS, profileCompleteness, safeHubUrl, type HubProfile as HubProfileData } from "@/lib/hub";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { HUB_PHOTO_BUCKET, hubPhotoPath, validateHubPhoto } from "@/lib/hubPhotoRules";
import { HubPhoto } from "./HubPhoto";
import { hasUnsavedProfileChanges } from "@/lib/hubProfileChanges";

export function HubProfile({ profile, onSaved, onDirtyChange }: { profile: HubProfileData; onSaved: () => Promise<void>; onDirtyChange: (dirty: boolean) => void }) {
  const { person, membership } = profile;
  const [form, setForm] = useState({
    firstName: person.first_name, lastName: person.last_name, title: person.title, affiliation: person.affiliation,
    phone: person.phone, photoUrl: person.photo_url, bio: person.bio, linkedin: person.linkedin_url, website: person.website,
    cityCountry: person.city_country, expertise: person.expertise_tags.join(", "), verticals: person.verticals, objectives: person.objectives,
    directoryVisible: membership.directory_visible, shareEmail: membership.share_email, sharePhone: membership.share_phone,
  });
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [savedForm, setSavedForm] = useState(form);
  const dirty = hasUnsavedProfileChanges(savedForm, form, photoFile !== null);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!photoFile) { setPreview(""); return; }
    const url = URL.createObjectURL(photoFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);
  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    const error = validateHubPhoto(file);
    if (error) { toast.error(error); return; }
    try {
      const image = await createImageBitmap(file);
      image.close();
      setPhotoFile(file);
    } catch { toast.error("This image could not be opened. Choose another photo."); }
  };
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((current) => ({ ...current, [key]: value }));
  const toggleList = (key: "verticals" | "objectives", value: string) => set(key, form[key].includes(value) ? form[key].filter((item) => item !== value) : [...form[key], value]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) { toast.error("First and last name are required."); return; }
    for (const [label, value] of [["Photo", form.photoUrl], ["LinkedIn", form.linkedin], ["Website", form.website]] as const) {
      if (value && !safeHubUrl(value)) { toast.error(`${label} must be a full http:// or https:// URL.`); return; }
    }
    setSaving(true);
    let uploadedPath: string | null = null;
    let photoUrl = form.photoUrl;
    try {
    if (photoFile) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Sign in again to upload your photo.");
      const extension = photoFile.type === "image/jpeg" ? "jpg" : photoFile.type === "image/png" ? "png" : "webp";
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from(HUB_PHOTO_BUCKET).upload(path, photoFile, { contentType: photoFile.type, cacheControl: "300" });
      if (uploadError) throw uploadError;
      uploadedPath = path;
      const { data } = supabase.storage.from(HUB_PHOTO_BUCKET).getPublicUrl(path);
      photoUrl = data.publicUrl.replace("/object/public/", "/object/authenticated/");
    }
    const { error } = await supabase.rpc("hub_update_my_profile", {
      p_event_slug: HUB_EVENT_SLUG, p_first_name: form.firstName, p_last_name: form.lastName, p_title: form.title,
      p_affiliation: form.affiliation, p_phone: form.phone, p_photo_url: photoUrl, p_bio: form.bio,
      p_linkedin_url: form.linkedin, p_website: form.website, p_city_country: form.cityCountry,
      p_expertise_tags: form.expertise.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
      p_verticals: form.verticals, p_objectives: form.objectives, p_directory_visible: form.directoryVisible,
      p_share_email: form.shareEmail, p_share_phone: form.sharePhone,
    });
    if (error) throw error;
    // Saving here is the participant confirming what others can see; Home stops showing "Not set yet".
    await supabase.rpc("hub_confirm_privacy", { p_event_slug: HUB_EVENT_SLUG });
    uploadedPath = null;
    const oldPath = hubPhotoPath(person.photo_url);
    if (oldPath && photoUrl !== person.photo_url) await supabase.storage.from(HUB_PHOTO_BUCKET).remove([oldPath]);
    set("photoUrl", photoUrl);
    setPhotoFile(null);
    setSavedForm({ ...form, photoUrl });
    await onSaved();
    toast.success("Profile and privacy choices saved.");
    } catch (error) {
      if (uploadedPath) await supabase.storage.from(HUB_PHOTO_BUCKET).remove([uploadedPath]);
      toast.error(error instanceof Error ? error.message : "Your profile could not be saved. Please try again.");
    } finally { setSaving(false); }
  };

  const completeness = profileCompleteness(person);
  const inputClass = "border-hub-border bg-hub text-hub-foreground placeholder:text-hub-muted focus-visible:ring-hub-accent";

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Profile &amp; privacy</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-hub-muted">Add what would help others know you. Your verified login email and phone stay private unless you explicitly share them.</p>
      <div className="mt-7 flex items-center gap-4 rounded-2xl border border-hub-border bg-hub-surface p-5"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hub-raised"><UserRound className="h-5 w-5 text-hub-accent" /></div><div className="flex-1"><div className="flex items-center justify-between gap-4"><p className="text-sm font-medium">Recommended profile details</p><span className="text-sm text-hub-muted">{completeness}%</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-hub-raised"><div className="h-full rounded-full bg-hub-accent" style={{ width: `${completeness}%` }} /></div></div></div>

      <form onSubmit={save} className="mt-6">
        <fieldset disabled={saving} className="space-y-6">
        <section className="rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-7"><h2 className="font-display text-xl font-semibold">Professional profile</h2><div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="profile-first">First name *</Label><Input id="profile-first" value={form.firstName} onChange={(event) => set("firstName", event.target.value)} maxLength={100} className={inputClass} required /></div>
          <div className="space-y-2"><Label htmlFor="profile-last">Last name *</Label><Input id="profile-last" value={form.lastName} onChange={(event) => set("lastName", event.target.value)} maxLength={100} className={inputClass} required /></div>
          <div className="space-y-2"><Label htmlFor="profile-title">Title or role</Label><Input id="profile-title" value={form.title} onChange={(event) => set("title", event.target.value)} maxLength={300} className={inputClass} /></div>
          <div className="space-y-2"><Label htmlFor="profile-affiliation">Organization</Label><Textarea id="profile-affiliation" rows={2} value={form.affiliation} onChange={(event) => set("affiliation", event.target.value.replace(/\s*\n\s*/g, " "))} maxLength={300} className={`${inputClass} min-h-0 resize-none`} /></div>
          <div className="space-y-2"><Label htmlFor="profile-location">City / country</Label><Input id="profile-location" value={form.cityCountry} onChange={(event) => set("cityCountry", event.target.value)} maxLength={200} className={inputClass} /></div>
          <div className="space-y-2"><Label htmlFor="profile-phone">Phone</Label><Input id="profile-phone" type="tel" value={form.phone} onChange={(event) => set("phone", event.target.value)} maxLength={50} className={inputClass} /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="profile-bio">Short biography</Label><Textarea id="profile-bio" value={form.bio} onChange={(event) => set("bio", event.target.value)} maxLength={10000} rows={5} className={inputClass} /></div>
          <div className="space-y-2"><Label htmlFor="profile-linkedin">LinkedIn URL</Label><Input id="profile-linkedin" type="url" value={form.linkedin} onChange={(event) => set("linkedin", event.target.value)} placeholder="https://linkedin.com/in/…" className={inputClass} /></div>
          <div className="space-y-2"><Label htmlFor="profile-website">Website URL</Label><Input id="profile-website" type="url" value={form.website} onChange={(event) => set("website", event.target.value)} placeholder="https://…" className={inputClass} /></div>
          <div className="space-y-3 sm:col-span-2"><Label htmlFor="profile-photo-upload">Profile photo</Label><div className="flex flex-wrap items-center gap-4"><div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-hub-border bg-hub-raised text-hub-muted"><HubPhoto source={preview || form.photoUrl} alt="Profile photo preview" className="h-full w-full object-cover" fallback={<UserRound className="h-8 w-8" />} /></div><div className="space-y-2"><input ref={fileInput} id="profile-photo-upload" type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={saving} onChange={(event) => { void choosePhoto(event.target.files?.[0]); event.target.value = ""; }} /><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={saving} onClick={() => fileInput.current?.click()} className="border-hub-border bg-transparent text-hub-foreground hover:bg-hub-raised hover:text-hub-foreground"><Upload className="mr-2 h-4 w-4" />{photoFile || form.photoUrl ? "Change photo" : "Upload photo"}</Button>{(photoFile || form.photoUrl) && <Button type="button" variant="ghost" disabled={saving} onClick={() => { setPhotoFile(null); set("photoUrl", ""); }} className="text-hub-muted hover:bg-hub-raised hover:text-hub-foreground"><X className="mr-2 h-4 w-4" />Remove</Button>}</div><p className="text-xs text-hub-muted">JPG, PNG or WebP · Up to 5 MB</p>{photoFile && <p className="text-xs text-hub-muted" role="status">Photo ready — save changes to apply.</p>}</div></div></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="profile-expertise">Expertise tags</Label><Input id="profile-expertise" value={form.expertise} onChange={(event) => set("expertise", event.target.value)} placeholder="AI, biotech, venture capital" className={inputClass} /><p className="text-xs text-hub-muted">Separate tags with commas.</p></div>
        </div></section>

        <section className="rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-7"><h2 className="font-display text-xl font-semibold">Innovation verticals</h2><div className="mt-5 grid gap-3 sm:grid-cols-2">{HUB_VERTICALS.map((vertical) => <label key={vertical} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-hub-border px-4 text-sm"><input type="checkbox" checked={form.verticals.includes(vertical)} onChange={() => toggleList("verticals", vertical)} className="h-4 w-4 accent-[hsl(var(--hub-accent))]" />{vertical}</label>)}</div><h2 className="mt-7 font-display text-xl font-semibold">Networking objectives</h2><div className="mt-5 grid gap-3 sm:grid-cols-2">{HUB_OBJECTIVES.map((objective) => <label key={objective} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-hub-border px-4 text-sm"><input type="checkbox" checked={form.objectives.includes(objective)} onChange={() => toggleList("objectives", objective)} className="h-4 w-4 accent-[hsl(var(--hub-accent))]" />{objective}</label>)}</div></section>

        <section className="rounded-3xl border border-hub-border bg-hub-surface p-6 sm:p-7"><div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-hub-success" /><h2 className="font-display text-xl font-semibold">Visibility &amp; contact sharing</h2></div><div className="mt-6 space-y-5">
          <div className="flex items-start justify-between gap-5"><div><Label htmlFor="profile-visible">Appear in the participant directory</Label><p className="mt-1 max-w-xl text-sm leading-relaxed text-hub-muted">Turn this off at any time to hide your profile, including a published speaker profile, from the Hub directory.</p></div><Switch id="profile-visible" checked={form.directoryVisible} onCheckedChange={(checked) => set("directoryVisible", checked)} className="data-[state=checked]:bg-hub-accent data-[state=unchecked]:bg-hub-border" /></div>
          <div className="flex items-start justify-between gap-5 border-t border-hub-border pt-5"><div><Label htmlFor="profile-share-email">Share my email</Label><p className="mt-1 text-sm text-hub-muted">{person.email}</p></div><Switch id="profile-share-email" checked={form.shareEmail} onCheckedChange={(checked) => set("shareEmail", checked)} className="data-[state=checked]:bg-hub-accent data-[state=unchecked]:bg-hub-border" /></div>
          <div className="flex items-start justify-between gap-5 border-t border-hub-border pt-5"><div><Label htmlFor="profile-share-phone">Share my phone number</Label><p className="mt-1 text-sm text-hub-muted">Only visible participants will see it.</p></div><Switch id="profile-share-phone" checked={form.sharePhone} onCheckedChange={(checked) => set("sharePhone", checked)} className="data-[state=checked]:bg-hub-accent data-[state=unchecked]:bg-hub-border" /></div>
        </div></section>

        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"><div className="text-sm text-hub-muted"><p>Attendance: {membership.access_days.map((day) => `Day ${day}`).join(" · ")}</p><p className="mt-1">Roles: {membership.roles.join(" · ")}</p><p className="mt-2 text-xs">Roles, access days and workshop assignments are managed by the organizers.</p></div><Button type="submit" disabled={saving} className="h-12 rounded-xl bg-hub-accent px-7 text-hub-foreground hover:bg-hub-accent-deep">{saving ? "Saving…" : <><Check className="mr-2 h-4 w-4" /> Save changes</>}</Button></div>
        </fieldset>
      </form>
      <a href="/speaker-card" className="mt-8 inline-flex items-center gap-2 text-sm text-hub-muted underline decoration-hub-border underline-offset-4 hover:text-hub-foreground">Open speaker image generator <ExternalLink className="h-4 w-4" /></a>
    </div>
  );
}
