const V = "hoc-cchn-20261223012540", ND = "hoc-cchn-noidung", NG = "hoc-cchn-nghe";
const PF = ["BCTC-85b0358a36c4.z", "BCTC-9e49d111e54b.r", "BL-5c4f109d22dd.z", "BL-8926fe32c3a2.r", "CB-4f01002b9cd5.r", "CB-9f1caa4602df.z", "MG-7f5f74f2f55f.r", "MG-bb0739306f5c.z", "PL-84d0f271a1ca.z", "PL-d30974ddfad6.r", "PS-7f835111a292.r", "PS-f32ffef0e9fc.z", "PT-88268dc8f9cb.r", "PT-bfc00657ef68.z", "QLQ-926260a2c6a9.z", "QLQ-da7715fe6a81.r", "common-375605f055d1.z", "common-ac039169997a.r", "free-32295f017550.z", "free-a8deccb84055.r"];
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
