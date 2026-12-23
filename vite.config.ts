import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { defineConfig, type Plugin } from "vite";

/**
 * Web-App für das iPad: schreibt nach dem Bau dist/sw.js, das alle Dateien des Spiels auf dem Gerät ablegt.
 * Eine neue Fassung wird im Hintergrund geladen und gilt ab dem nächsten Start.
 */
function offline(): Plugin {
  let out = "dist";
  return {
    name: "offline",
    apply: "build",
    configResolved: (c) => { out = c.build.outDir; },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== "sw.js" && !f.name.startsWith(".") && !/\.(woff|txt|map)$/.test(f.name))
        .map((f) => join(f.parentPath, f.name)).sort();
      const hash = createHash("sha256");
      for (const f of files) hash.update(f).update(readFileSync(f));
      const list = files.map((f) => `./${relative(out, f).split(sep).join("/")}`);
      writeFileSync(join(out, "sw.js"), `const CACHE = "kogge-${hash.digest("hex").slice(0, 12)}";
const FILES = ${JSON.stringify(list)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "no-cache" }))))));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("kogge-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const wanted = e.request.mode === "navigate" ? "./index.html" : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(wanted, { ignoreSearch: true, ignoreVary: true })).then((hit) => hit ?? fetch(e.request)));
});
`);
    },
  };
}

// base "./" damit die gebaute Seite auch per file:// in der Mac-App lädt.
export default defineConfig({
  base: "./",
  plugins: [offline()],
  build: { outDir: "dist", assetsInlineLimit: 0 },
  test: { include: ["tests/**/*.test.ts"] },
});
