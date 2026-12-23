const V = "hoc-cchn-20261223032216", ND = "hoc-cchn-noidung", NG = "hoc-cchn-nghe";
const PF = ["BCTC-6b477807d482.r", "BCTC-e4d8e57b9a14.z", "BL-0e42b8f3ac30.z", "BL-be47818f49bf.r", "CB-20c43e8d3048.r", "CB-6b5c53b7a370.z", "MG-37a07f352a24.z", "MG-c217f11231e9.r", "PL-a6c283582a66.r", "PL-f12e3b5012b2.z", "PS-53631a140a2c.z", "PS-d6a0d2227f2c.r", "PT-47be15e53e1b.z", "PT-d9fc6c37c98c.r", "QLQ-80ed5a9b1ac6.z", "QLQ-b4f11f1bf10d.r", "common-963671fab040.z", "common-f35ead731939.r", "free-1cff703ea11d.z", "free-f74e51ea979d.r"];
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())) });
const GOC = new URL(self.registration.scope).pathname, laNghe = p => p.includes("/audio/") && p.endsWith(".bin");
/* dọn kho của bản cũ (chỉ kho của app này, vì cùng tên miền còn app khác); bài nghe đã tải trước thì chuyển sang NG, chuyển chưa được thì để lại lần sau */
async function donCu(k) {
  const o = await caches.open(k), ng = await caches.open(NG); let sot = 0;
  for (const q of await o.keys()) {
    try {
      if (laNghe(new URL(q.url).pathname)) { const s = await o.match(q); if (s && s.status === 200 && !(await ng.match(q.url))) await ng.put(q.url, s) }
      await o.delete(q);
    } catch (x) { sot++ }
  }
  if (!sot) await caches.delete(k);
}
async function donHet() {
  const ks = (await caches.keys()).filter(k => k.startsWith("hoc-cchn-") && ![V, ND, NG].includes(k)).reverse();   // kho mới nhất trước
  for (const k of ks) { try { await donCu(k) } catch (x) { } }
}
/* so 64 byte đầu của bản đã lưu với bản trên trạm; máy chủ không hỗ trợ tải theo đoạn thì trả cả tệp, dùng luôn */
async function soNghe(url, cu) {
  try {
    const m = await fetch(url, { headers: { Range: "bytes=0-63" }, cache: "no-store" }); if (m.status !== 206 && m.status !== 200) return;
    const a = new Uint8Array(await cu.arrayBuffer()), du = m.status === 200 ? m.clone() : null, b = new Uint8Array(await m.arrayBuffer());
    const tong = du ? b.length : +((m.headers.get("Content-Range") || "").split("/")[1] || a.length);
    if (tong === a.length && b.slice(0, 64).every((x, i) => x === a[i])) return;
    const moi = du || await fetch(url, { cache: "no-store" }); if (moi.status === 200) await (await caches.open(NG)).put(url, moi);
  } catch (x) { }
}
self.addEventListener("activate", e => { e.waitUntil(donHet()
  .then(() => caches.open(ND)).then(c => c.keys().then(rs => Promise.all(rs.filter(q => !PF.some(f => new URL(q.url).pathname.endsWith("/" + f))).map(q => c.delete(q))))).then(() => self.clients.claim())) });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url), same = u.origin === location.origin;
  if (same && u.pathname.includes("/clip/")) return;   // clip Đào sâu: để trình duyệt tự xử lý tải theo đoạn (range), không đưa vào bộ nhớ đệm
  if (same && u.pathname.includes("/p/")) {
    e.respondWith(caches.open(ND).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res }))));
    return;
  }
  if (same && laNghe(u.pathname)) {
    e.respondWith(caches.open(NG).then(c => c.match(u.href).then(hit => hit || caches.match(u.href)).then(hit => {
      if (hit) { e.waitUntil(soNghe(u.href, hit.clone())); return hit }
      return fetch(r).then(res => res.status === 200 ? c.put(u.href, res.clone()).catch(() => { }).then(() => res) : res);
    })));
    return;
  }
  // trang chính: có mạng thì lấy mới, mất mạng thì mở bản đã lưu; chỉ lưu khi đúng địa chỉ gốc và tải được (trang 404 không được thành trang chính)
  const goc = same && (u.pathname === GOC || u.pathname === GOC + "index.html");
  if (same && (r.mode === "navigate" || goc)) {
    e.respondWith(fetch(r).then(res => { if (goc && res.status === 200) { const cp = res.clone(); e.waitUntil(caches.open(V).then(c => c.put("index.html", cp)).catch(() => { })) } return res })
      .catch(() => caches.open(V).then(c => c.match("index.html")).then(h => h || caches.match("index.html")).then(h => h || Response.error())));
    return;
  }
  // opaque chỉ có ở phông chữ khác tên miền (không đọc được mã trạng thái); tệp của trang thì phải tải được mới lưu
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.status === 200 || res.type === "opaque") { const cp = res.clone(); e.waitUntil(caches.open(V).then(c => c.put(r, cp)).catch(() => { })) } return res })));
});
