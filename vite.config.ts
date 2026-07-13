import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const serviceWorker = (version: string) => `
const CACHE_NAME = "oh-my-note-${version}";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.add("/")));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("oh-my-note-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(() => caches.match("/")));
    return;
  }
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    const copy = response.clone();
    void caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
    return response;
  })));
});
`;

const pwaServiceWorker = (): Plugin => ({
  name: "pwa-service-worker",
  apply: "build" as const,
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "sw.js",
      source: serviceWorker(Date.now().toString(36)),
    });
  },
});

export default defineConfig({
  plugins: [react(), pwaServiceWorker()],
});
