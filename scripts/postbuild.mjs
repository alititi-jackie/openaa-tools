import fs from "node:fs";
import path from "node:path";
const tools = JSON.parse(fs.readFileSync("src/data/tools.json", "utf8"));
// Preserve the four public .html URLs on static hosts regardless of Astro output format.
for (const tool of tools.filter((t) => t.path.endsWith(".html"))) {
  const target = path.join("dist", tool.path);
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    const html = fs.readFileSync(path.join(target, "index.html"));
    fs.rmSync(target, { recursive: true });
    fs.writeFileSync(target, html);
  }
}
const guides = JSON.parse(fs.readFileSync("src/data/seo-guides.json", "utf8"));
const moved = JSON.parse(fs.readFileSync("src/data/nyc-migration.json", "utf8"));
const toolGuides = fs
  .readdirSync("src/data/tool-guides")
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) =>
    JSON.parse(fs.readFileSync(path.join("src/data/tool-guides", f), "utf8")),
  ).filter(g => !moved[`/tools/${g.toolIds[0]}/${g.slug}/`]);
const urls = [
  "/",
  "/privacy/",
  "/about/",
  "/usa/life-ledger/guide/",
  ...tools.filter(t => !moved[t.path]).map(t => t.path),
  ...guides.map((g) => `/usa/dmv/${g.slug}/`),
  ...toolGuides.map((g) => `/tools/${g.toolIds[0]}/${g.slug}/`),
];
fs.writeFileSync(
  "dist/release.json",
  JSON.stringify({
    commit: process.env.GITHUB_SHA || "local",
    guides: guides.length + toolGuides.length,
    rules: "ID-44 (2/26)",
    buildTime: new Date().toISOString(),
  }),
);
fs.writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((p) => `  <url><loc>https://tools.openaa.com${p}</loc></url>`)
      .join("\n") +
    "\n</urlset>\n",
);
// Per-tool scopes keep existing installed apps working. Precache each tool's actual bundles.
for (const id of ["expense-record", "usd-rmb", "life-ledger"]) {
  const scope = `/usa/${id}/`;
  const html = fs.readFileSync("dist" + scope + "index.html", "utf8");
  const assets = [
    ...new Set([
      scope,
      scope + "manifest.json",
      ...fs.readdirSync("dist/assets/family-links").map(name => "/assets/family-links/" + name),
      ...(id === "life-ledger" ? [scope + "guide/"] : []),
      "/assets/openaa-logo.png",
      "/logo.webp",
      ...Array.from(html.matchAll(/(?:src|href)="(\/openaa-ui\/[^"?#]+)"/g), m => m[1]),
      "/icons/icon-192.png",
      "/icons/icon-512.png",
      ...Array.from(
        html.matchAll(/(?:src|href)="(\/_astro\/[^"?#]+)"/g),
        (m) => m[1],
      ),
    ]),
  ];
  // Dynamic chunks must also be available to start the saved tool offline.
  for (const f of fs.readdirSync("dist/_astro"))
    if (/\.(js|css)$/.test(f)) assets.push("/_astro/" + f);
  const version = process.env.GITHUB_SHA?.slice(0, 10) || String(Date.now());
  fs.writeFileSync(
    "dist" + scope + "sw.js",
    `const PREFIX='openaa-${id}-', CACHE=PREFIX+'${version}';\nconst ASSETS=${JSON.stringify([...new Set(assets)])};\nself.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));\nself.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\nself.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;if(r.mode==='navigate'&&u.pathname.startsWith('${scope}')){e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)).catch(()=>{}));}return res}).catch(async()=>await caches.match(r)||await caches.match('${scope}')||Response.error()));return;}e.respondWith(caches.match(r).then(hit=>hit||fetch(r)));});\n`,
  );
}
console.log(
  `Built ${tools.length} tools; sitemap and scoped offline caches generated.`,
);

// GitHub Pages serves these as HTML compatibility pages (HTTP 200).
for (const [oldPath, destination] of Object.entries(moved)) {
  const href = destination.replaceAll('&','&amp;');
  const dir = path.join('dist',oldPath);
  fs.mkdirSync(dir,{recursive:true});
  const title = destination.startsWith('https://go.') ? '攻略已迁至 OpenAA Go' : '地址导航已迁至 OpenAA Nav';
  fs.writeFileSync(path.join(dir,'index.html'), `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><meta name="description" content="${title}"><link rel="canonical" href="${href}"><meta http-equiv="refresh" content="0;url=${href}"></head><body><h1>${title}</h1><a href="${href}">打开新页面</a></body></html>`);
}
