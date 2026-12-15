const CACHE_NAME = "majalis-v4";
const OFFLINE_URL = "/xamxam-offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/xamxam-manifest.webmanifest",
  "/xamxam-icons/icon-192.png",
  "/xamxam-icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/xamxam/admin")) return;
  if (
    self.location.hostname === "localhost" &&
    url.pathname.startsWith("/_next/static/")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/xamxam-icons/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            return response;
          })
      )
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? JSON.parse(event.data.text()) : {};
  } catch {
    data = {};
  }

  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title
      : "Majalis";
  const body = typeof data.body === "string" ? data.body : "";
  let targetUrl = new URL("/xamxam/agenda", self.location.origin);
  if (typeof data.url === "string") {
    try {
      const requestedUrl = new URL(data.url, self.location.origin);
      if (
        requestedUrl.origin === self.location.origin &&
        requestedUrl.pathname.startsWith("/xamxam/")
      ) {
        targetUrl = requestedUrl;
      }
    } catch {
      targetUrl = new URL("/xamxam/agenda", self.location.origin);
    }
  }

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/xamxam-icons/icon-192.png",
      badge: "/xamxam-icons/icon-192.png",
      data: { url: targetUrl.href },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const requestedUrl = event.notification.data?.url;
  let targetUrl = new URL("/xamxam/agenda", self.location.origin);
  if (typeof requestedUrl === "string") {
    try {
      const parsedUrl = new URL(requestedUrl, self.location.origin);
      if (
        parsedUrl.origin === self.location.origin &&
        parsedUrl.pathname.startsWith("/xamxam/")
      ) {
        targetUrl = parsedUrl;
      }
    } catch {
      targetUrl = new URL("/xamxam/agenda", self.location.origin);
    }
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      async (clients) => {
        const existingClient = clients.find((client) => {
          try {
            return new URL(client.url).origin === self.location.origin;
          } catch {
            return false;
          }
        });
        if (existingClient) {
          await existingClient.navigate(targetUrl.href);
          return existingClient.focus();
        }
        return self.clients.openWindow(targetUrl.href);
      }
    )
  );
});
