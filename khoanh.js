"use strict";
// Synhon · Khoanh trên ảnh rồi ghi yêu cầu cho từng chỗ: thêm nón, đổi hoa, xóa vật… Mỗi ảnh vẫn chỉ tốn một lượt vẽ
const LCOL = [["#ff2f55", "đỏ"], ["#1f7bff", "xanh dương"], ["#ffb300", "vàng"], ["#a03cff", "tím"], ["#00b887", "xanh ngọc"], ["#ff6a00", "cam"], ["#e6399b", "hồng"], ["#444444", "xám đậm"]], LIDEA = ["Thêm nón", "Thêm hoa", "Thêm kính", "Xóa vật này", "Đổi màu thành…", "Đổi thành…"];
const loopMap = new WeakMap(), loopWait = new WeakMap(), loopsOf = (p) => { if (!p) return []; if (!loopMap.has(p)) loopMap.set(p, []); return loopMap.get(p); }, loopsUse = (p) => loopsOf(p).filter((l) => l.text.trim());
let loopOn = false, loopNow = null, loopOpen = 0, loopId = 0;
const loopView = () => mode === 3 && group === "sua" && !!current();
const loopLayer = document.createElement("div"); loopLayer.id = "loops"; frame.append(loopLayer);
const loopBox = (l) => { const x = l.pts.map((q) => q[0]), y = l.pts.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
function loopToggle(on = !loopOn) {
  if (on && !check()) return; if (on && !loopView()) go(3); if (on && $("region")?.checked) { $("region").checked = false; $("region").onchange?.(); }
  loopOn = on; if (!on) loopOpen = 0; loopDraw(); loopRows(); if (on) msg("Kéo chuột khoanh quanh chỗ cần sửa hoặc cần thêm đồ");
}
function loopDrop(l) { const a = loopsOf(current()), i = a.indexOf(l); if (i >= 0) a.splice(i, 1); if (loopOpen === l.id) loopOpen = 0; loopDraw(); loopRows(); }
// Ô ghi yêu cầu cùng nút kèm ảnh mẫu, dùng cho cả trên ảnh và trong cột phải
function loopAsk(l, pop) {
  const row = document.createElement("div"), t = document.createElement("input"), im = document.createElement("label"), f = document.createElement("input"), x = btn("", () => loopDrop(l)); row.className = "lrow"; t.value = l.text; t.placeholder = "Thêm gì, sửa gì ở đây?"; t.setAttribute("aria-label", "Yêu cầu cho vùng khoanh"); t.dataset.l = l.id;
  t.oninput = () => { l.text = t.value; for (const o of document.querySelectorAll('.lrow input[data-l="' + l.id + '"]')) if (o !== t) o.value = t.value; };
  t.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); if (e.ctrlKey) return; loopOpen = 0; loopDraw(); } };
  f.type = "file"; f.accept = "image/png,image/jpeg,image/webp"; f.className = "vh"; f.onchange = () => { l.ref = f.files[0] || null; loopDraw(); loopRows(); };
  im.className = "lpic" + (l.ref ? " on" : ""); im.title = l.ref ? "Mẫu: " + l.ref.name : "Kèm ảnh mẫu của món đồ"; im.innerHTML = ic("image-plus"); im.append(f); im.setAttribute("aria-label", im.title); x.innerHTML = ic("trash-2"); x.title = "Bỏ vùng này"; x.setAttribute("aria-label", x.title);
  row.append(t, im, x); if (pop) { const ok = btn("", () => { loopOpen = 0; loopDraw(); }); ok.innerHTML = ic("check"); ok.title = "Xong"; ok.setAttribute("aria-label", "Xong"); ok.className = "gold"; row.append(ok); } return row;
}
function loopDraw() {
  area.classList.toggle("looping", loopOn && loopView()); loopLayer.replaceChildren(); if (!loopView()) return;
  const L = loopsOf(current()), all = loopNow ? [...L, loopNow] : L; if (!all.length) return;
  const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 1 1"); s.setAttribute("preserveAspectRatio", "none"); loopLayer.append(s);
  all.forEach((l, i) => {
    const c = LCOL[i % 8][0], d = "M" + l.pts.map((q) => q.map((v) => v.toFixed(4)).join(" ")).join("L") + (l === loopNow ? "" : "Z"); for (const [k, w] of [["#fff", 5], [c, 2.6]]) { const a = document.createElementNS(NS, "path"); a.setAttribute("d", d); a.setAttribute("stroke", k); a.setAttribute("stroke-width", w); a.setAttribute("fill", k === c && l !== loopNow ? c + "22" : "none"); a.setAttribute("vector-effect", "non-scaling-stroke"); s.append(a); }
    if (l === loopNow) return; const b = loopBox(l), n = btn(String(i + 1), () => { loopOpen = loopOpen === l.id ? 0 : l.id; loopDraw(); }); n.className = "lnum"; n.style.cssText = "left:" + b[0] * 100 + "%;top:" + b[1] * 100 + "%;background:" + c; n.title = l.text || "Ghi yêu cầu"; loopLayer.append(n);
    if (loopOpen === l.id) {
      const p = document.createElement("div"); p.className = "lpop"; p.append(loopAsk(l, true), chipsRow(...LIDEA.map((t) => btn(t, () => { const q = p.querySelector("input[data-l]"); q.value = t.replace("…", " "); q.oninput(); q.focus(); }))));
      loopLayer.append(p); const F = frame.getBoundingClientRect(), A = area.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, X = ((b[0] + b[2]) / 2) * F.width - w / 2, down = b[3] * F.height + 10, Y = F.top + down + h < A.bottom - 8 ? down : F.top + b[1] * F.height - h - 34 > A.top ? b[1] * F.height - h - 34 : A.bottom - F.top - h - 10;
      p.style.left = Math.max(A.left - F.left + 8, Math.min(A.right - F.left - w - 8, X)) + "px"; p.style.top = Y + "px";
    }
  });
}
frame.addEventListener("pointerdown", (e) => {
  if (e.target.closest?.("#loops .lpop, #loops .lnum")) return e.stopPropagation(); if (!loopOn || !loopView() || e.button || busy || area.classList.contains("hand")) return;
  e.stopImmediatePropagation(); e.preventDefault(); document.activeElement?.blur?.(); msg(""); if (loopsOf(current()).length >= 8) return msg("Tối đa 8 vùng cho mỗi ảnh");
  const at = (v) => { const b = frame.getBoundingClientRect(); return [Math.min(1, Math.max(0, (v.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (v.clientY - b.top) / b.height))]; }, p = current(); loopOpen = 0; loopNow = { pts: [at(e)] };
  const move = (v) => { const q = at(v), z = loopNow.pts.at(-1); if (Math.hypot(q[0] - z[0], q[1] - z[1]) > 0.003) { loopNow.pts.push(q); loopDraw(); } };
  const end = (v) => {
    window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); const l = { id: ++loopId, pts: loopNow.pts, text: "", ref: null }; loopNow = null; if (p !== current() || v.type === "pointercancel") return loopDraw();
    const b = loopBox(l), r = base.width / base.height; if (Math.max((b[2] - b[0]) * r, b[3] - b[1]) < 0.02) { const [x, y] = l.pts[0]; l.pts = Array.from({ length: 28 }, (_, i) => [x + (Math.cos((i / 28) * 6.2832) * 0.07) / r, y + Math.sin((i / 28) * 6.2832) * 0.07].map((q) => Math.min(1, Math.max(0, q)))); }
    loopsOf(p).push(l); loopOpen = l.id; loopDraw(); loopRows(); loopLayer.querySelector(".lpop input[data-l]")?.focus({ preventScroll: true });
  };
  window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
}, true);
window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("dialog[open]") && (loopOpen || loopOn)) { e.stopImmediatePropagation(); if (loopOpen) { loopOpen = 0; loopDraw(); } else loopToggle(false); } }, true);
// ---- Mục trong cột phải ----
function loopRows() {
  const box = tools.querySelector(".loopBox"); if (!box) return; const L = loopsOf(current()), b = btn("", () => loopToggle()); b.innerHTML = ic("lasso") + "<span></span>"; b.lastChild.textContent = loopOn ? "Đang khoanh · bấm để thôi" : L.length ? "Khoanh thêm chỗ khác" : "Khoanh trên ảnh và ghi yêu cầu"; b.className = "lbtn"; b.classList.toggle("active", loopOn); b.title = "Phím B";
  box.replaceChildren(b, ...L.map((l, i) => { const d = document.createElement("div"), n = document.createElement("i"); d.className = "lline"; n.textContent = i + 1; n.style.background = LCOL[i % 8][0]; d.append(n, loopAsk(l)); return d; }));
}
const panelLoop = window.panel;
window.panel = function () {
  panelLoop(); if (loopView() && $("promptText")) { const d = document.createElement("div"); d.className = "loopBox stay"; tools.querySelector(":scope > .five")?.before(d); loopRows(); } else if (loopOn && !loopView()) loopOn = false;
  exactUp(); loopDraw();
};
// Nút đồng bộ cả bộ theo ảnh đang xem luôn nằm đầu bảng, chọn thêm ảnh thì đổi số ngay
function exactUp() {
  const b = tools.querySelector(".exactTop"); if (!b) return; b.textContent = exactName(); const k = tools.querySelector(":scope > .loopBox"), q = tools.querySelector(":scope > .qa"); if (k) k.before(b); else if (q) q.after(b); else tools.prepend(b);
}
const listLoop = window.renderList; window.renderList = function (...a) { const r = listLoop(...a); const b = tools.querySelector(".exactTop"); if (b) b.textContent = exactName(); return r; };
const sizeLoop = window.size; window.size = function (...a) { const r = sizeLoop(...a); if (loopOpen) loopDraw(); return r; };
// ---- Gửi AI ----
const ALLIN = "Làm đúng yêu cầu ghi cho từng vùng được khoanh.";
const runLoop = window.aiRun;
window.aiRun = function (list) {
  if (mode !== 3 || $("region")?.checked || !list.some((p) => loopsUse(p).length)) { if (mode === 3 && !$("region")?.checked && loopsOf(current()).length && !fiveOn().length && !prompts[3]?.trim()) { loopOpen = loopsOf(current())[0].id; loopDraw(); return msg("Ghi yêu cầu cho vùng vừa khoanh"); } return runLoop(list); }
  if (+frameRatio) return msg("Đang mở khung ảnh. Chọn Giữ khung rồi mới chạy vùng khoanh");
  const other = prompts[3] || "", whole = !!(fiveOn().length || other.trim() || refs.length || styleRefs.length), go = whole ? list : list.filter((p) => loopsUse(p).length);
  if (costOK) for (const p of go) { const L = loopsUse(p).map((l) => ({ ...l })); if (!loopWait.has(p)) loopWait.set(p, []); loopWait.get(p).push({ L, whole }); }
  if (costOK) loopToggle(false);
  if (go.every((p) => loopsUse(p).length) || !whole) prompts[3] = [other.trim(), ALLIN].filter(Boolean).join("\n");
  try { runLoop(go); if ($("cNight")) $("cNight").hidden = true; } finally { prompts[3] = other; lastRun = () => window.aiRun(list); }
};
const pct = (v) => Math.round(v * 100) + "%";
async function loopGuide(src, L) {
  const c = asCanvas(limit(src, 1536)), z = stretch(c, c.width, c.height), g = ctx(z), u = Math.max(z.width, z.height) / 1000; g.lineJoin = "round"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold " + 26 * u + "px sans-serif";
  L.forEach((l, i) => { const P = l.pts.map(([x, y]) => [x * z.width, y * z.height]), b = loopBox(l), x = Math.max(20 * u, b[0] * z.width), y = Math.max(20 * u, b[1] * z.height); g.beginPath(); P.forEach((q, k) => (k ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.strokeStyle = "#fff"; g.lineWidth = 8 * u; g.stroke(); g.strokeStyle = LCOL[i % 8][0]; g.lineWidth = 4.5 * u; g.stroke(); g.fillStyle = LCOL[i % 8][0]; g.beginPath(); g.arc(x, y, 18 * u, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillText(i + 1, x, y); });
  return toBlob(z, "image/jpeg");
}
async function loopPack(j, p, o, { L, whole }) {
  const src = await full(startOf(j, p)), pics = [await loopGuide(src, L)], names = [];
  for (const [i, l] of L.entries()) if (l.ref) { pics.push(await toBlob(limit(await decode(await read(l.ref)), 1280), "image/jpeg")); names.push("ảnh " + (pics.length + 1) + " là mẫu món đồ cho vùng " + (i + 1)); }
  const lines = L.map((l, i) => { const b = loopBox(l); return "Vùng " + (i + 1) + " (nét " + LCOL[i % 8][1] + ", ngang " + pct(b[0]) + " đến " + pct(b[2]) + ", cao " + pct(b[1]) + " đến " + pct(b[3]) + "): " + l.text.trim() + (l.ref ? " (theo ảnh mẫu của vùng này)" : ""); });
  const want = [o.want.replace(ALLIN, "").replace(/YÊU CẦU KHÁC:\s*(\n|$)/, "").trim(), "YÊU CẦU CHO TỪNG VÙNG KHOANH, làm đủ mọi vùng:\n" + lines.join("\n"), "Món thêm vào phải thật như có sẵn lúc chụp: đúng tỉ lệ với người, đúng phối cảnh, cùng hướng sáng và độ nét, có bóng đổ và chỗ che khuất tự nhiên với tóc, tay, mặt. Đồ đội, đeo thì ôm đúng đầu hoặc tay. Được vượt nhẹ ra ngoài nét khoanh nếu món đồ cần. Yêu cầu của vùng khoanh được ưu tiên hơn mọi dòng giữ nguyên." + (whole ? "" : " Ngoài các vùng này giữ y nguyên ảnh gốc.")].filter(Boolean).join("\n\n");
  const note = "Ảnh thứ 2 là ảnh đầu tiên có vẽ nét khoanh và đánh số, chỉ để chỉ vị trí. Không vẽ nét khoanh, số hay màu đánh dấu vào kết quả." + (names.length ? " Trong các ảnh gửi kèm, " + names.join("; ") + ". Chỉ lấy món đồ, không chép người hay nền từ ảnh mẫu." : "") + (o.samples.length ? " Các ảnh mẫu khác nằm sau những ảnh này." : "");
  return { ...o, title: whole ? o.title : "Vùng khoanh", want, refNote: [note, o.refNote].filter(Boolean).join(" "), samples: [...pics, ...o.samples], loops: L.map((l) => l.pts), restSamples: o.samples.length, whole, lightOnly: false, only: "", face: whole && o.face, keepZones: whole ? o.keepZones : [], clean: whole && o.clean };
}
// Phần được lấy từ ảnh AI: trong nét khoanh, cộng món đồ mọc liền ra ngoài nét
async function loopZone(src, over, loops) {
  const k = 900 / Math.max(src.width, src.height), w = Math.round(src.width * k), h = Math.round(src.height * k), x = pixels(blurMask(stretch(src, w, h), 1.6)), y = pixels(blurMask(stretch(over, w, h), 1.6)), d = new Float32Array(w * h); let s = 0, n = 0;
  for (let i = 0; i < d.length; i++) { d[i] = (Math.abs(x[4 * i] - y[4 * i]) + Math.abs(x[4 * i + 1] - y[4 * i + 1]) + Math.abs(x[4 * i + 2] - y[4 * i + 2])) / 3; if (i % 7 === 0) { s += Math.min(d[i], 30); n++; } }
  const cut = Math.min(12, s / n) + 11, out = make(w, h), G = ctx(out);
  for (const pts of loops) {
    const P = pts.map(([a, b]) => [a * w, b * h]), b = loopBox({ pts }), bw = (b[2] - b[0]) * w, bh = (b[3] - b[1]) * h, e = Math.max(bw, bh), one = make(w, h), g = ctx(one); g.fillStyle = g.strokeStyle = "#f00"; g.lineJoin = "round"; fillPoly(g, P); const inn = alphaOf(one); g.lineWidth = Math.max(6, e * 0.08); g.stroke();
    const X0 = b[0] * w - e * 0.55, X1 = b[2] * w + e * 0.55, Y0 = b[1] * h - e * 0.55, Y1 = b[3] * h + e * 0.55, bin = new Uint8Array(w * h); for (let j = Math.max(0, Y0 | 0); j < Math.min(h, Y1); j++) for (let i = Math.max(0, X0 | 0); i < Math.min(w, X1); i++) if (d[j * w + i] > cut) bin[j * w + i] = 255;
    const { list, id } = await fx("parts", { mask: bin, w, h }), hit = new Map(); for (let i = 0; i < id.length; i++) if (id[i] && inn[i] > 100) hit.set(id[i], (hit.get(id[i]) || 0) + 1);
    const ok = new Set(list.filter((q) => (hit.get(q.id) || 0) > Math.max(20, q.area * 0.12)).map((q) => q.id)), t = make(w, h), q = ctx(t), im = q.createImageData(w, h); for (let i = 0; i < id.length; i++) if (ok.has(id[i])) im.data[4 * i + 3] = 255; q.putImageData(im, 0, 0);
    G.drawImage(one, 0, 0); const soft = blurMask(t, 3); for (let i = 0; i < 4; i++) G.drawImage(soft, 0, 0); // nới ra vài điểm để lấy cả viền và bóng
  }
  return blurMask(out, 2.5);
}
const editLoop = window.editJob;
window.editJob = async function (j, st, p, o) {
  const q = !o.loops && o.title === modes[3] ? loopWait.get(p)?.shift() : null; if (!q?.L.length) return editLoop(j, st, p, o);
  st("Đánh dấu vùng khoanh"); const z = await loopPack(j, p, o, q), r = await editLoop(j, st, p, z), ids = new Set(q.L.map((l) => l.id)); loopMap.set(p, loopsOf(p).filter((l) => !ids.has(l.id))); if (p === current()) { loopDraw(); loopRows(); } return r;
};
panel();
