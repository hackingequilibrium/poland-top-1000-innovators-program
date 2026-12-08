import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HUB_PHOTO_BUCKET, hubPhotoPath } from "@/lib/hubPhotoRules";

export function HubPhoto({ source, alt = "", className, fallback }: { source: string; alt?: string; className?: string; fallback: React.ReactNode }) {
  const [resolved, setResolved] = useState<{ source: string; url: string } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const path = hubPhotoPath(source);
  useEffect(() => {
    if (!path) return;
    let active = true;
    const refresh = async () => {
      const { data, error } = await supabase.storage.from(HUB_PHOTO_BUCKET).createSignedUrl(path, 300);
      if (active && data && !error) { setResolved({ source, url: data.signedUrl }); setFailed(null); }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 240000);
    return () => { active = false; window.clearInterval(timer); };
  }, [path, source]);
  const url = path ? (resolved?.source === source ? resolved.url : "") : source;
  return url && failed !== source ? <img src={url} alt={alt} className={className} onError={() => setFailed(source)} /> : <>{fallback}</>;
}