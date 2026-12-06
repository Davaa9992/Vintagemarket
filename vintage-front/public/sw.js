// Vintage Mongolia service worker.
// Зөвхөн статик файл (JS/CSS, фонт, дүрс, жишээ зураг) хадгална.
// HTML хуудас, API, нэвтрэлт, сагс, server action хэзээ ч кэшлэхгүй: сүлжээнээс авна,
// сүлжээгүй бол /offline хуудсыг харуулна.
const VERSION = "vm-v1";
const SHELL = ["/offline", "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/icons/") ||
  url.pathname.startsWith("/photos/") ||
  url.pathname.startsWith("/items/");

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Хуудас: үргэлж сүлжээ (хувийн мэдээлэлтэй тул хадгалахгүй), сүлжээгүй бол офлайн хуудас
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/offline")));
    return;
  }

  // Статик файл: кэшээс, байхгүй бол сүлжээнээс аваад хадгална (нэр нь hash-тай тул өөрчлөгдөхгүй)
  if (isStatic(url)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
  // Бусад (RSC өгөгдөл, API, зураг хуулах г.м): service worker оролцохгүй
});
