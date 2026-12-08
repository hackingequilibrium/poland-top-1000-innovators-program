import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HUB_PHOTO_BUCKET, hubPhotoPath } from "@/lib/hubPhotoRules";
import { hubPhotoCache, HUB_PHOTO_LINK_SECONDS, HUB_PHOTO_REFRESH_MARGIN_MS } from "@/lib/hubPhotoCache";

export function HubPhoto({ source, alt = "", className, fallback }: { source: string; alt?: string; className?: string; fallback: React.ReactNode }) {
  const [resolved, setResolved] = useState<{ source: string; url: string } | null>(() => {
    const cached = hubPhotoPath(source) ? hubPhotoCache.get(source) : null;
    return cached ? { source, url: cached.url } : null;
  });
  const [failed, setFailed] = useState<string | null>(null);
  const path = hubPhotoPath(source);
  useEffect(() => {
    if (!path) return;
    let active = true;
    let timer: number | undefined;
    const refresh = async (force = false) => {
      try {
        const link = await hubPhotoCache.resolve(source, async () => {
          const { data, error } = await supabase.storage.from(HUB_PHOTO_BUCKET).createSignedUrl(path, HUB_PHOTO_LINK_SECONDS);
          return !error && data ? data.signedUrl : null;
        }, force);
        if (!active) return;
        if (link) { setResolved({ source, url: link.url }); setFailed(null); }
        timer = window.setTimeout(() => void refresh(true), link ? Math.max(1000, link.expiresAt - Date.now() - HUB_PHOTO_REFRESH_MARGIN_MS) : 60000);
      } catch {
        if (active) timer = window.setTimeout(() => void refresh(true), 60000);
      }
    };
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [path, source]);
  const url = path ? (resolved?.source === source ? resolved.url : hubPhotoCache.get(source)?.url ?? "") : source;
  return url && failed !== url ? <img src={url} alt={alt} className={className} onError={() => { if (path) hubPhotoCache.remove(source); setFailed(url); }} /> : <>{fallback}</>;
}