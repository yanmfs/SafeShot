// Service worker of the web version. The build fills in VERSION and SHELL (see vite.config.ts).
// It never talks to anything but this site: it keeps the page for offline use and receives images
// shared from other apps on Android.
const VERSION = "__VERSION__";
const SHELL = ["__SHELL__"];
const CACHE = `safeshot-${VERSION}`;
// Read and emptied by src/platform/web.ts as soon as the page opens.
const SHARED = "safeshot-shared";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE && k !== SHARED).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function receiveShare(request) {
  const form = await request.formData();
  const files = form
    .getAll("images")
    .filter((f) => typeof f !== "string" && f.type.startsWith("image/"));
  const cache = await caches.open(SHARED);
  for (const key of await cache.keys()) await cache.delete(key);
  await Promise.all(
    files.map((file, i) =>
      cache.put(
        `shared/${i}`,
        new Response(file, {
          headers: { "content-type": file.type, "x-name": encodeURIComponent(file.name) },
        }),
      ),
    ),
  );
  return Response.redirect(`./?shared=${files.length}`, 303);
}

// The page itself comes from the network when it can, so a new version shows up on the next visit;
// a slow or missing connection falls back to the copy kept here.
async function page(request) {
  const cache = await caches.open(CACHE);
  const offline = new Promise((resolve) => setTimeout(resolve, 3000)).then(() =>
    cache.match("index.html"),
  );
  const online = fetch(request).then((response) => {
    if (response.ok) cache.put("index.html", response.clone());
    return response;
  });
  try {
    return (await Promise.race([online, offline])) ?? (await online);
  } catch {
    return (await cache.match("index.html")) ?? Response.error();
  }
}

// Everything else is versioned by the build, so a stored copy is always right. The OCR files are
// stored the first time an image is read, which is what makes the next uses work offline.
async function file(request) {
  const cache = await caches.open(CACHE);
  const stored = await cache.match(request, { ignoreSearch: true });
  if (stored) return stored;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method === "POST" && url.pathname.endsWith("/share")) {
    event.respondWith(receiveShare(request));
  } else if (request.method !== "GET") {
    return;
  } else if (request.mode === "navigate") {
    event.respondWith(page(request));
  } else {
    event.respondWith(file(request));
  }
});
