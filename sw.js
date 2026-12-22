const V = "hoc-cchn-20261222221914", ND = "hoc-cchn-noidung";
const PF = ["BCTC-0f99a891f0c9.z", "BCTC-d120358a1396.r", "BL-9a1d9e33ef23.r", "BL-e9dbd7a1c852.z", "CB-74e102ccfb50.z", "CB-a2d57703b496.r", "MG-28984fe15078.r", "MG-e416e4e3196c.z", "PL-058728256a6c.r", "PL-e07c0b6ca71e.z", "PS-7e2105a9e1cf.r", "PS-e15779f89567.z", "PT-af3c63713ea2.z", "PT-d9369cab787d.r", "QLQ-da7715fe6a81.r", "QLQ-dee2878ff223.z", "common-8950d4e632ce.z", "common-ac039169997a.r", "free-bf9f687a3168.r", "free-c5f75bc3a66a.z"];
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
