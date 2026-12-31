import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const assets = await readdir("dist/public/assets");
const index = await readFile("dist/public/index.html", "utf8");
const revision = createHash("sha256")
  .update(index + assets.join(","))
  .digest("hex")
  .slice(0, 16);
const files = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon.svg",
  ...assets.map((f) => "/assets/" + f),
];
await writeFile(
  "dist/public/sw.js",
  `const CACHE="motivame-shell-${revision}", FILES=${JSON.stringify(files)};
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("motivame-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==self.location.origin||u.pathname.startsWith("/api/"))return;
  if(e.request.mode==="navigate"){
    e.respondWith(fetch(e.request).catch(()=>caches.match("/index.html")));return;
  }
  if(FILES.includes(u.pathname))e.respondWith(caches.match(e.request).then(match=>match||fetch(e.request)));
});`,
);
