/// <reference lib="webworker" />
declare const self: ServiceWorkerGlobalScope;

// Vite replaces these build-time sentinels with the complete output inventory.
const assets: string[] = JSON.parse("__STUDYSTREAK_ASSETS__");
const version = "__STUDYSTREAK_VERSION__";
const scope = self.registration.scope;
const prefix = `studystreak-precache:${scope}:`;
const cacheName = prefix + version;
const urls = assets.map(path => new URL(path, scope).href);
const shell = new URL("index.html", scope).href;
const known = new Set(urls);

self.addEventListener("install", (event: ExtendableEvent) => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls.map(url => new Request(url, { cache: "reload" })))));
});

self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    // The original v1 cache was used only by StudyStreak at the origin root.
    if (new URL(scope).pathname === "/") await caches.delete("studystreak-cache-v1");
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event: FetchEvent) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) return;
  if (request.mode === "navigate" && (url.pathname === new URL(scope).pathname || url.pathname === new URL(shell).pathname)) {
    // A controlling worker serves its own shell until a new worker activates.
    // Network-first HTML could point at assets from a different release while offline.
    event.respondWith((async () => (await (await caches.open(cacheName)).match(shell)) ?? fetch(request))());
  } else if (known.has(url.href)) {
    event.respondWith((async () => (await (await caches.open(cacheName)).match(request)) ?? fetch(request))());
  }
});

export {};
