// Top 1000 Hub notification worker. It only shows notifications and opens the Hub when one is tapped:
// it is registered on a scope of its own, handles no page requests and caches nothing.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (error) { data = {}; }
  event.waitUntil(self.registration.showNotification(data.title || "Top 1000 Hub", {
    body: data.body || "",
    icon: "/hub-icon-192.png",
    tag: data.tag || undefined,
    data: { url: data.url || "/hub" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  let target = new URL("/hub", self.location.origin);
  try {
    const wanted = new URL((event.notification.data && event.notification.data.url) || "/hub", self.location.origin);
    if (wanted.origin === self.location.origin && wanted.pathname.startsWith("/hub")) target = wanted;
  } catch (error) { /* keep the Hub home */ }
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const hub = windows.find((client) => new URL(client.url).pathname.startsWith("/hub"));
    if (hub) {
      try { await hub.focus(); hub.postMessage({ type: "hub-push-open", path: target.pathname }); return; } catch (error) { /* open a new one */ }
    }
    await self.clients.openWindow(target.href);
  })());
});
