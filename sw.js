const V = "hoc-cchn-20261219112002", ND = "hoc-cchn-noidung";
const PF = ["BCTC-1f681be30ce1.r", "BCTC-808b3e2f0e65.z", "BL-867fd80bfed2.r", "BL-fc9976fc8501.z", "CB-e36fcd7d5b9f.r", "CB-fb2b19376889.z", "MG-49dd64d226bd.z", "MG-5b7740d4e244.r", "PL-9f4fbbaddb55.r", "PL-a8d8afbf0e98.z", "PS-bcc94c8bdc49.z", "PS-e1124391fc09.r", "PT-68ae4981432b.z", "PT-cc7011185812.r", "QLQ-3bc5e26be7b3.r", "QLQ-59b61d937bf5.z", "common-375605f055d1.z", "common-ac039169997a.r", "free-538f719f72bb.r", "free-b58daf04ecb5.z"];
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
