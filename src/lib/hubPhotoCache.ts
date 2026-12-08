export const HUB_PHOTO_LINK_SECONDS = 60 * 60;
export const HUB_PHOTO_REFRESH_MARGIN_MS = 60 * 1000;
const CACHE_KEY = "hub-photo-links-v1";

export type PhotoLink = { url: string; expiresAt: number };
type CacheStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Session storage survives reloads in this tab, but never persists beyond the browser session.
export class HubPhotoLinkCache {
  private links = new Map<string, PhotoLink>();
  private pending = new Map<string, Promise<PhotoLink | null>>();
  private generation = 0;
  constructor(private storage: () => CacheStorage | null = () => null) {}

  private saved(): Record<string, PhotoLink> {
    try { return JSON.parse(this.storage()?.getItem(CACHE_KEY) || "{}") || {}; }
    catch { return {}; }
  }
  get(source: string, now = Date.now()): PhotoLink | null {
    const link = this.links.get(source) ?? this.saved()[source];
    if (!link || typeof link.url !== "string" || !link.url.startsWith("https://") || !Number.isFinite(link.expiresAt) || link.expiresAt <= now) return null;
    this.links.set(source, link);
    return link;
  }
  remove(source: string) {
    this.links.delete(source);
    const saved = this.saved();
    delete saved[source];
    try { this.storage()?.setItem(CACHE_KEY, JSON.stringify(saved)); } catch { /* Memory cache still works. */ }
  }
  clear() {
    this.generation++;
    this.links.clear();
    this.pending.clear();
    try { this.storage()?.removeItem(CACHE_KEY); } catch { /* Storage can be unavailable. */ }
  }
  async resolve(source: string, sign: () => Promise<string | null>, force = false): Promise<PhotoLink | null> {
    const cached = this.get(source);
    if (cached && !force) return cached;
    const existing = this.pending.get(source);
    if (existing) return existing;
    const generation = this.generation;
    // Count lifetime from the request start, not its response, so slow requests cannot extend it.
    const expiresAt = Date.now() + HUB_PHOTO_LINK_SECONDS * 1000;
    const request = Promise.resolve().then(sign).then((url) => {
      if (!url || generation !== this.generation) return null;
      const link = { url, expiresAt };
      this.links.set(source, link);
      const saved = this.saved();
      const now = Date.now();
      for (const key of Object.keys(saved)) if (saved[key]?.expiresAt <= now) delete saved[key];
      saved[source] = link;
      try { this.storage()?.setItem(CACHE_KEY, JSON.stringify(saved)); } catch { /* Memory cache still works. */ }
      return link;
    }).finally(() => {
      if (this.pending.get(source) === request) this.pending.delete(source);
    });
    this.pending.set(source, request);
    return request;
  }
}

export const hubPhotoCache = new HubPhotoLinkCache(() => {
  try { return typeof window === "undefined" ? null : window.sessionStorage; }
  catch { return null; }
});