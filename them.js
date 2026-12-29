"use strict";
// Synhon · Ảnh mẫu Trước Sau trên thẻ ảnh cưới, trang đầu có dự án cũ, ảnh ghép Trước Sau
const esc = (t) => Object.assign(document.createElement("i"), { textContent: t }).innerHTML;
const post = (route, d) => fetch(route, { method: "POST", body: JSON.stringify(d) });
const touched = (p) => p.pos > 0 || !!p.grade || skinOn(p) || p.tune.some(Boolean);
const small = (im, n, q = 0.86) => { const s = limit(im, n), c = make(s.width, s.height), g = ctx(c); g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height); g.drawImage(s, 0, 0); return c.toDataURL("image/jpeg", q); };
// ---- Thẻ ảnh cưới: cặp ảnh thật và ghi chú ----
const NOTES = {
  studio: ["Phông trơn trắng, xám, kem, ít đồ trang trí. Ảnh bị tối, ám vàng hoặc váy nhăn.", "Set nhiều hoa, rèm, nến thì dùng Decor. Ảnh cố ý chụp tối cũng không nên.", "Khử ám vàng, phông liền và sạch, là phẳng váy và vest, ren rõ. Không thêm hoa hay đạo cụ."],
  decor: ["Set có hoa, rèm, nến, cổng, bãi cỏ. Hoa thưa, rèm lệch hoặc đồ trang trí bị lỗi.", "Phông trơn gần như không có đồ trang trí thì dùng Studio.", "Hoa dày và tươi hơn, rèm đều nếp, sửa đồ lỗi, dọn rác, người nổi khỏi nền. Giữ đúng loại đạo cụ đang có."],
  lookbook: ["Set decor muốn sáng, trong và màu bật để in hoặc đăng quảng cáo.", "Ảnh cần giữ không khí tối, ánh nến hoặc hoàng hôn.", "Nâng sáng, trắng sạch, màu tươi vừa phải, da sáng mịn, trang phục phẳng gọn. Giữ bố cục và đạo cụ."],
};
let caps = {}, noteOf = "";
async function loadCaps() { const a = await fetch("cuoi").then((r) => r.json()).catch(() => []); caps = Object.fromEntries(a.map((c) => [c.key, c])); if (mode === 10 && group === "cuoi") panel(); }
async function dropCap(key) { if (!caps[key]) return; await post("cuoi/xoa", { key }); delete caps[key]; }
function dressCards(art) {
  const box = tools.querySelector(".cards"), keys = [...Object.keys(WED), ...Object.keys(custom).map((k) => "@" + k)];
  [...box.children].forEach((b, i) => {
    const k = keys[i], c = caps[k], w = document.createElement("div"), n = btn("i", () => { noteOf = noteOf === k ? "" : k; panel(); });
    b.title = b.children[1].textContent; b.children[1].remove(); b.classList.add("wcard", art[k] || "art-mine"); b.setAttribute("aria-pressed", wed.preset === k);
    if (c) { b.classList.add("pic"); for (const [s, t] of [["truoc", "TRƯỚC"], ["sau", "SAU"]]) { const h = document.createElement("span"), im = new Image(); im.src = "cuoi/" + c.id + "-" + s + ".jpg?" + c.time; im.alt = t; h.append(im, Object.assign(document.createElement("em"), { textContent: t })); b.prepend(h); } b.prepend(b.children[1]); }
    n.className = "why"; n.title = "Hợp ảnh nào"; n.setAttribute("aria-label", "Ghi chú " + b.querySelector("b").textContent); n.setAttribute("aria-expanded", noteOf === k);
    w.className = "wc"; b.replaceWith(w); w.append(b, n);
  });
  if (!keys.includes(noteOf)) return;
  const k = noteOf, d = document.createElement("div"), N = NOTES[k]; d.className = "wnote stay";
  d.innerHTML = "<b>" + esc(k[0] === "@" ? k.slice(1) : WED[k][0]) + "</b>" + (N ? "<p><b>Hợp:</b> " + N[0] + "</p><p><b>Không hợp:</b> " + N[1] + "</p><p><b>Sẽ làm:</b> " + N[2] + "</p>" : "<p>" + esc(custom[k.slice(1)]) + "</p>");
  d.append(btn(caps[k] ? "Đổi ảnh mẫu bằng ảnh đang xem" : "Lấy ảnh đang xem làm ảnh mẫu", () => takeCap(k)));
  if (caps[k]) d.append(btn("Bỏ ảnh mẫu", async () => { await dropCap(k); panel(); }));
  box.after(d);
}
function takeCap(key) {
  if (!check()) return;
  const p = current(); if (!touched(p)) return msg("Mở một ảnh đã chỉnh xong rồi bấm lại");
  run(async () => {
    const r = await post("cuoi", { key, truoc: small(await decode(p.layers[0].src), 800), sau: small(await full(p), 800) });
    if (!r.ok) throw Error("Không lưu được ảnh mẫu");
    await loadCaps(); msg("Đã đặt ảnh mẫu Trước Sau");
  });
}
// ---- Trang đầu và hộp Dự án: ảnh bìa, số ảnh ----
const covers = new WeakMap();
async function coverOf(list) { const p = list[0]; if (!p) return ""; const l = p.layers[p.pos] || p.layers[0]; if (!covers.has(l)) covers.set(l, small(await decode(l.src), 360, 0.8)); return covers.get(l); }
const coverBox = (src) => { const s = document.createElement("span"); s.className = "cv"; if (src) { const i = new Image(); i.src = src; i.alt = ""; s.append(i); } else s.innerHTML = ic("images"); return s; };
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "vừa xong" : m < 60 ? m + " phút trước" : m < 1440 ? Math.floor(m / 60) + " giờ trước" : m < 10080 ? Math.floor(m / 1440) + " ngày trước" : new Date(t).toLocaleDateString("vi"); };
let recentSeq = 0;
async function drawRecent() {
  const seq = ++recentSeq, get = (u) => fetch(u).then((r) => r.json()).catch(() => []), [a, s] = await Promise.all([get("projects"), get("autosave")]);
  if (seq !== recentSeq) return;
  $("recent")?.remove(); empty.classList.remove("old"); if (photos.length) return;
  const all = [...a.map((x) => ({ ...x, open: () => openSaved(x) })), ...s.filter((x) => x.id !== session && x.count).map((x) => ({ ...x, title: "Bản tự lưu", open: () => recoverSession(x) }))].sort((x, y) => y.time - x.time);
  if (!all.length) return;
  const d = document.createElement("div"), h = document.createElement("div"), g = document.createElement("div"); d.id = "recent"; h.className = "row"; g.className = "rc";
  h.append(Object.assign(document.createElement("b"), { className: "fill", textContent: "Dự án gần đây" }), btn("Xem tất cả", () => library()));
  for (const x of all.slice(0, 5)) { const b = btn("", x.open), t = document.createElement("b"), m = document.createElement("small"); t.textContent = b.title = x.title; m.textContent = (x.count ? x.count + " ảnh · " : "") + ago(x.time); b.append(coverBox(x.cover), t, m); g.append(b); }
  d.append(h, g); empty.append(d); empty.classList.add("old");
}
// Dự án lưu từ bản cũ chưa có ảnh bìa: làm một lần khi mở
async function lateCover(a, blob) { if (a.cover) return; try { const d = JSON.parse(await blob.text()); await post("projects/bia", { id: a.id, count: d.photos.length, img: await coverOf(d.photos) }); } catch {} }
// ---- Ảnh ghép Trước Sau ----
let pairSet = { doc: false, chu: true, co: 2048 };
PREF.pairSet = [() => pairSet, (v) => v && (pairSet = { doc: v.doc === true, chu: v.chu !== false, co: [0, 2048, 4096].includes(v.co) ? v.co : 2048 })];
function joinPair(a, c, o) {
  // Hai ảnh cùng chiều cao (ngang) hoặc cùng chiều rộng (dọc), không để viền trống khi khung ảnh đã đổi
  const k = o.doc ? c.width / a.width : c.height / a.height, W = o.doc ? c.width : a.width * k + c.width, H = o.doc ? a.height * k + c.height : c.height;
  const s = Math.min(1, ((o.co || 16000) * 0.99) / Math.max(W, H)), gap = Math.max(2, Math.round(Math.min(W, H) * s * 0.006)), aw = Math.round(a.width * k * s), ah = Math.round(a.height * k * s), cw = Math.round(c.width * s), ch = Math.round(c.height * s);
  const z = o.doc ? make(cw, ah + gap + ch) : make(aw + gap + cw, ch), g = ctx(z), x = o.doc ? 0 : aw + gap, y = o.doc ? ah + gap : 0;
  g.fillStyle = "white"; g.fillRect(0, 0, z.width, z.height); g.imageSmoothingQuality = "high"; g.drawImage(a, 0, 0, aw, ah); g.drawImage(c, x, y, cw, ch);
  if (o.chu) for (const [t, X, Y, h, on] of [["TRƯỚC", 0, 0, ah, 0], ["SAU", x, y, ch, 1]]) {
    const f = Math.max(12, Math.round(Math.min(aw, ah, cw, ch) * 0.042)), m = f * 0.9; g.font = "700 " + f + "px Quicksand, 'Segoe UI', sans-serif"; g.textBaseline = "middle";
    const w = g.measureText(t).width + f * 1.4, b = f * 1.9; g.fillStyle = on ? "#ffe269" : "#0b3a24d9"; g.beginPath(); g.roundRect(X + m, Y + h - m - b, w, b, b / 2); g.fill(); g.fillStyle = on ? "#0b3a24" : "#fff"; g.fillText(t, X + m + f * 0.7, Y + h - m - b / 2 + f * 0.05);
  }
  return z;
}
async function pairFile(p) {
  const c = await full(p), z = joinPair(await decode(p.layers[0].src), c, pairSet), b = await new Promise((r) => blobOld.call(z, r, "image/jpeg", 0.94));
  c.width = z.width = 1; if (!b) throw Error("Không đủ bộ nhớ, hãy chọn cỡ nhỏ hơn");
  return [p.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\d _-]/gu, "_") + "-Truoc-Sau.jpg", b];
}
window.pairExport = function () {
  if (!check()) return;
  const p = current(); if (!touched(p)) return msg("Ảnh này chưa có bản chỉnh để ghép");
  run(async () => {
    const c0 = await full(p), a = limit(await decode(p.layers[0].src), 1100), c = limit(c0, 1100), many = (selection.size ? targets() : photos).filter(touched);
    await document.fonts.load("700 20px Quicksand", "TRƯỚC SAU");
    popup("Ảnh ghép Trước Sau", '<div id="pairPic"></div><div id="pairOpt" class="stack"></div><div class="row" id="pairGo"></div>');
    const draw = () => {
      $("pairPic").replaceChildren(joinPair(a, c, { ...pairSet, co: 1100 }));
      const set = (o) => () => { Object.assign(pairSet, o); savePrefs(); draw(); }, seg = (...b) => { const d = document.createElement("div"); d.className = "seg"; d.append(...b); return d; };
      $("pairOpt").replaceChildren(seg(btn("Cạnh nhau", set({ doc: false }), !pairSet.doc), btn("Trên dưới", set({ doc: true }), pairSet.doc)), seg(btn("Đăng mạng 2048", set({ co: 2048 }), pairSet.co === 2048), btn("4K", set({ co: 4096 }), pairSet.co === 4096), btn("Cỡ gốc", set({ co: 0 }), !pairSet.co)), tick("Ghi chữ TRƯỚC, SAU", pairSet.chu, (v) => set({ chu: v })()));
    };
    draw();
    const one = btn("Xuất ảnh này", () => { modal.close(); run(async () => { const [n, b] = await pairFile(p); download(b, n); }); }); one.className = "gold fill"; $("pairGo").append(one);
    if (many.length > 1) $("pairGo").append(btn("Xuất " + many.length + " ảnh " + (selection.size ? "đã chọn" : "đã chỉnh"), () => { modal.close(); run(async () => {
      const files = {}; let n = 0;
      for (const q of many) { msg("Đang ghép " + ++n + "/" + many.length); const [name, b] = await pairFile(q); files[n + "-" + name] = new Uint8Array(await (await tagSRGB(b)).arrayBuffer()); }
      download(new Blob([fflate.zipSync(files, { level: 0 })]), "Synhon-Truoc-Sau.zip");
    }); }));
  });
};
