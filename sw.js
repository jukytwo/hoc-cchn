const V = "hoc-cchn-20261219132016", ND = "hoc-cchn-noidung";
const PF = ["BCTC-1f681be30ce1.r", "BCTC-9b934dac8145.z", "BL-867fd80bfed2.r", "BL-e6c4e3a489cd.z", "CB-2028bc60be4c.z", "CB-e36fcd7d5b9f.r", "MG-a01f280ea085.r", "MG-c5e961475eb1.z", "PL-27db61437a1d.r", "PL-48b7619e1a7c.z", "PS-43cea51e4e3f.r", "PS-5aa9c22753d4.z", "PT-12c26e2e5434.z", "PT-cc7011185812.r", "QLQ-3bc5e26be7b3.r", "QLQ-6e9bce7d15d2.z", "common-8950d4e632ce.z", "common-ac039169997a.r", "free-659801b36860.z", "free-cb6b13601c80.r"];
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())) });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== ND).map(k => caches.delete(k))))
  .then(() => caches.open(ND)).then(c => c.keys().then(rs => Promise.all(rs.filter(q => !PF.some(f => new URL(q.url).pathname.endsWith("/" + f))).map(q => c.delete(q))))).then(() => self.clients.claim())) });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url), same = u.origin === location.origin;
  if (same && u.pathname.includes("/clip/")) return;   // clip Đào sâu: để trình duyệt tự xử lý tải theo đoạn (range), không đưa vào bộ nhớ đệm
  if (same && u.pathname.includes("/p/")) {
    e.respondWith(caches.open(ND).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res }))));
    return;
  }
  if (same && (r.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith("index.html"))) {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put("index.html", cp)); return res }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok || res.type === "opaque") { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)) } return res })));
});
