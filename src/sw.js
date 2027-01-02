/*
MIT License

Copyright (c) 2027 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const CACHE_NAME = "skibase-shell-v5";
const SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/assets/screenshots/overview-mobile.svg",
  "/assets/screenshots/overview-desktop.svg",
  "/logbook.html",
  "/new-log-entry.html",
  "/new-ski.html",
  "/wax-suggestions.html",
  "/wax-status.html",
  "/wax-library.html",
  "/ski-detail.html",
  "/ski-qr.html",
  "/ski-qr-codes.html",
  "/js/pages/ski-qr.js",
  "/js/pages/ski-qr-codes.js",
  "/js/utils/ski-qr.js",
  "/vendor/qrcode.mjs",
  "/log-detail.html",
  "/ski-configuration.html",
  "/gui-settings.html",
  "/profile.html",
  "/login.html",
  "/about.html",
  "/privacy.html",
  "/shared-skis.html",
  "/share-ski.html",
  "/new-wax-entry.html",
  "/wax-detail.html",
  "/menu.html",
  "/settings.html",
  "/sync-settings.html",
  "/css/tailwind.css",
  "/css/theme.css",
  "/js/theme.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached || caches.match("/index.html"));
      return cached || network;
    }),
  );
});
