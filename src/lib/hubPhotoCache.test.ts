import { test } from "node:test";
import assert from "node:assert/strict";
import { HUB_PHOTO_LINK_SECONDS, HubPhotoLinkCache } from "./hubPhotoCache";

const source = "private-photo-source";
const url = "https://example.com/private-photo?token=test-only";
function storage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } };
}
test("Photo links last one hour, and expired links are not reused", async () => {
  assert.equal(HUB_PHOTO_LINK_SECONDS, 3600);
  const cache = new HubPhotoLinkCache();
  const before = Date.now();
  const link = await cache.resolve(source, async () => url);
  assert.ok(link);
  assert.ok(link.expiresAt >= before + 3600000);
  assert.ok(link.expiresAt <= Date.now() + 3600000);
  assert.equal(cache.get(source, link.expiresAt - 1)?.url, url);
  assert.equal(cache.get(source, link.expiresAt), null);
});
test("Reloads reuse the same saved URL without requesting a new link", async () => {
  const saved = storage();
  await new HubPhotoLinkCache(() => saved).resolve(source, async () => url);
  let requests = 0;
  const result = await new HubPhotoLinkCache(() => saved).resolve(source, async () => { requests++; return "https://example.com/new"; });
  assert.equal(result?.url, url);
  assert.equal(requests, 0);
});
test("Concurrent appearances of one photo share a signing request", async () => {
  const cache = new HubPhotoLinkCache();
  let requests = 0;
  const sign = async () => { requests++; return url; };
  const results = await Promise.all([cache.resolve(source, sign), cache.resolve(source, sign)]);
  assert.equal(requests, 1);
  assert.deepEqual(results[0], results[1]);
});
test("Replacement sources and failed images cannot reuse an old link", async () => {
  const cache = new HubPhotoLinkCache();
  await cache.resolve(source, async () => url);
  assert.equal(cache.get("replacement-photo-source"), null);
  cache.remove(source);
  assert.equal(cache.get(source), null);
});
test("Sign-out clears saved links and prevents pending requests from restoring them", async () => {
  const saved = storage();
  const cache = new HubPhotoLinkCache(() => saved);
  await cache.resolve(source, async () => url);
  const pending = cache.resolve("another", async () => url);
  cache.clear();
  assert.equal(await pending, null);
  assert.equal(cache.get(source), null);
  assert.equal(new HubPhotoLinkCache(() => saved).get(source), null);
});