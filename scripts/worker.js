// The build injects relative URLs and a content-specific cache name.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(urls)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("068-") && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.registration.scope)
  )
    return;
  const path = request.url.slice(self.registration.scope.length).split("?")[0];
  const navigation =
    request.mode === "navigate" && (path === "" || path === "index.html");
  if (!navigation && !urls.includes(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      if (navigation) {
        try {
          return await fetch(request);
        } catch {
          return (await cache.match("index.html")) || Response.error();
        }
      }
      return (
        (await cache.match(request, {
          ignoreSearch: true,
          ignoreVary: true,
        })) || fetch(request)
      );
    })(),
  );
});
