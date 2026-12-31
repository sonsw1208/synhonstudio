"use strict";
// Synhon 4 · Tinh chỉnh hậu kỳ: ánh sáng, HSL từng màu, chỉnh riêng vùng da
const TONES = [["exposure", "Phơi sáng", 300], ["contrast", "Tương phản", 100], ["highlights", "Vùng sáng", 100], ["shadows", "Vùng tối", 100], ["whites", "Trắng", 100], ["blacks", "Đen", 100]];
const HSLS = [["hue", "Sắc độ"], ["saturation", "Bão hòa"], ["lightness", "Độ sáng màu"]];
const BANDN = [["Đỏ", "#e5484d"], ["Cam", "#f08a3c"], ["Vàng", "#e9c93f"], ["Lục", "#4cae5a"], ["Lam ngọc", "#37b3b0"], ["Lam", "#4a83e8"], ["Tím", "#8b5be0"], ["Hồng tím", "#d553a8"]];
const WBS = [["temp", "Nhiệt độ", 100], ["tint", "Sắc", 100]], COLS = [["vibrance", "Vibrance", 100], ["saturation", "Bão hòa", 100]];
const newTone = () => ({ temp: 0, tint: 0, vibrance: 0, exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, hue: 0, saturation: 0, lightness: 0, bands: BANDN.map(() => ({ hue: 0, saturation: 0, lightness: 0 })) });
const newGrade = () => ({ on: true, global: newTone(), skin: newTone() });
const toneOn = (t) => !!t && ([...TONES, ...WBS, ...COLS].some(([k]) => t[k]) || HSLS.some(([k]) => t[k]) || t.bands.some((b) => b.hue || b.saturation || b.lightness));
const gradeOn = (p) => !!p?.grade && p.grade.on && (toneOn(p.grade.global) || toneOn(p.grade.skin));
function cleanGrade(g) {
  if (!g || typeof g !== "object") return undefined;
  const o = newGrade(), num = (v, m) => (Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0);
  o.on = g.on !== false;
  for (const s of ["global", "skin"]) {
    const a = g[s] || {};
    for (const [k, , m] of [...WBS, ...TONES, ["vibrance", "", 100]]) o[s][k] = num(a[k], m);
    for (const [k] of HSLS) { o[s][k] = num(a[k], 100); o[s].bands.forEach((b, i) => (b[k] = num(a.bands?.[i]?.[k], 100))); }
  }
  return o;
}
const skinCache = new WeakMap();
async function skinOf(p, c) {
  const l = topLayer(p);
  let m = skinCache.get(l);
  if (!m) { m = blurMask(limit(await segment(c, "skin"), 1200), 3); skinCache.set(l, m); }
  return m;
}
async function gradeCanvas(c, p) {
  if (!gradeOn(p)) return c;
  const { global, skin } = p.grade;
  let mask = null;
  if (toneOn(skin)) try { mask = alphaOf(await skinOf(p, c), c.width, c.height); } catch {}
  const d = pixels(c), r = await fx("grade", { data: d, w: c.width, h: c.height, global, skin, mask }, [d.buffer]);
  ctx(c).putImageData(new ImageData(r.data, c.width, c.height), 0, 0);
  return c;
}
let gradeTab = "global", gradeBand = -1, gradeRun = false, gradeAgain = false, gradeOpen = false;
// Xem trước: làm trên bản đang hiển thị, gộp các lần kéo thanh trượt
let gradeAt = 0, gradeFine = 0;
async function previewGrade(fine = false) {
  const p = current();
  if (!p || !gradeOn(p)) return;
  clearTimeout(gradeFine);
  let quick = !fine && performance.now() - gradeAt < 400;
  gradeAt = performance.now();
  if (gradeRun) { gradeAgain = true; return; }
  gradeRun = true;
  try {
    do {
      gradeAgain = false;
      const p = current(); if (!p || !gradeOn(p)) break;
      const rev = revision, k = quick ? Math.min(1, 1100 / Math.max(out.width, out.height)) : 1, c = make(out.width * k, out.height * k);
      adjust(c, base, p.tune);
      await gradeCanvas(c, p);
      if (rev === revision && p === current() && gradeOn(p)) { const g = ctx(out); g.imageSmoothingQuality = "high"; g.clearRect(0, 0, out.width, out.height); g.drawImage(c, 0, 0, out.width, out.height); }
      if (k < 1 && !gradeAgain) { clearTimeout(gradeFine); gradeFine = setTimeout(() => previewGrade(true), 180); }
      quick = true;
    } while (gradeAgain);
  } finally { gradeRun = false; }
}
const paintOld = window.paint;
window.paint = function () {
  if (gradeOn(current())) { previewGrade(); previewPresets(); } else paintOld();
};
const fullOld = window.full;
window.full = async function (p) {
  const c = await fullOld(p);
  return gradeOn(p) ? gradeCanvas(c, p) : c;
};
const snapOld = window.snapshot;
window.snapshot = (p) => ({ ...snapOld(p), grade: p.grade ? structuredClone(p.grade) : undefined, reading: p.reading });
const layerOld = window.layer;
window.layer = function (p, title, src) { layerOld(p, title, src); p.grade = undefined; };
const applyOld = window.apply;
window.apply = function (all) {
  if (!check()) return;
  const q = current(), v = [...q.tune], g = q.grade && structuredClone(q.grade);
  if (!gradeOn(q)) return applyOld(all);
  run(async () => {
    const list = all ? targets() : [q];
    for (const p of list) {
      const c = await full({ ...p, tune: v, grade: g });
      result(p, "Tinh chỉnh • " + p.layers.length, c);
      c.width = 1;
    }
    await show(index);
    msg("Đã tạo lớp mới cho " + list.length + " ảnh");
  });
};
function gradeSlider(label, val, max, set, unit = 1) {
  const l = document.createElement("div");
  l.className = "gs";
  l.innerHTML = '<span></span><output></output><button hidden></button><input type="range"><button hidden></button>'; l.title = "Bấm đúp để về 0";
  const [n, o, a, r, b] = l.children;
  n.textContent = label;
  r.setAttribute("aria-label", label);
  r.min = -max; r.max = max; r.value = val;
  const put = (v, push) => { v = Math.max(-max, Math.min(max, v)); r.value = v; o.value = unit === 1 ? v : (v / unit).toFixed(2); l.classList.toggle("on", !!v); if (push) { set(v); paint(); histo(); } };
  put(val);
  r.onpointerdown = () => current() && remember(current());
  r.oninput = () => put(+r.value, true);
  r.ondblclick = n.ondblclick = () => put(0, true);
  a.onclick = (e) => { remember(current()); put(+r.value - (e.shiftKey ? 5 : 1) * (unit === 1 ? 1 : 5), true); };
  b.onclick = (e) => { remember(current()); put(+r.value + (e.shiftKey ? 5 : 1) * (unit === 1 ? 1 : 5), true); };
  return l;
}
let hslTab = "saturation", wbPick = false;
const FOLD = { hsl: false };
function gradePanel() {
  let box = $("gradeBox");
  if (!box) { box = document.createElement("div"); box.id = "gradeBox"; tools.after(box); }
  const p = current(), y = box.parentNode.scrollTop;
  box.hidden = !p || mode !== 0;
  if (!p) return;
  p.grade ??= newGrade();
  const g = p.grade, t = g[gradeTab], redo = () => { paint(); gradePanel(); }, head = (n, ...b) => { const d = document.createElement("div"); d.className = "gh"; d.append(Object.assign(document.createElement("b"), { textContent: n }), ...b); return d; };
  const mini = (icon, title, fn, on) => { const b = btn("", fn); b.innerHTML = ic(icon); b.title = title; b.setAttribute("aria-label", title); b.classList.toggle("active", !!on); return b; };
  const sl = (k, n, m, set, cls) => { const e = gradeSlider(n, set[k], m, (v) => (set[k] = v), k === "exposure" ? 100 : 1); if (cls) e.classList.add(cls); return e; };
  box.replaceChildren();
  const h = document.createElement("canvas"); h.id = "histo"; h.width = 256; h.height = 72; h.setAttribute("aria-label", "Biểu đồ sáng"); box.append(h);
  const seg = document.createElement("div"); seg.className = "seg"; for (const [k, n] of [["global", "Toàn ảnh"], ["skin", "Chỉ da"]]) seg.append(btn(n, () => { gradeTab = k; gradePanel(); }, gradeTab === k)); box.append(seg);
  const quick = document.createElement("div"); quick.className = "quick"; quick.append(btn("Tự động", autoTone), btn("Chấm điểm trắng", () => { wbPick = !wbPick; area.classList.toggle("picking", wbPick); gradePanel(); if (wbPick) msg("Bấm vào chỗ đáng lẽ là trắng hoặc xám, ví dụ váy"); }, wbPick), mini("contrast", g.on ? "Tắt chỉnh màu" : "Bật chỉnh màu", () => { g.on = !g.on; redo(); }, !g.on)); if (gradeTab === "global") box.append(quick);
  box.append(head("Cân bằng trắng"), sl("temp", "Nhiệt độ", 100, t, "k-temp"), sl("tint", "Sắc", 100, t, "k-tint"), head("Ánh sáng"), ...TONES.map(([k, n, m]) => sl(k, n, m, t)), head("Màu"), sl("vibrance", "Vibrance", 100, t, "k-vib"), sl("saturation", "Bão hòa", 100, t, "k-vib"));
  const d = document.createElement("details"), sm = document.createElement("summary"); sm.textContent = "Từng màu" + (t.bands.some((b) => HSLS.some(([k]) => b[k])) ? " · đã chỉnh" : ""); d.open = FOLD.hsl; d.ontoggle = () => (FOLD.hsl = d.open);
  const tab = document.createElement("div"); tab.className = "seg"; for (const [k, n] of [["hue", "Sắc độ"], ["saturation", "Độ no"], ["lightness", "Độ sáng"]]) tab.append(btn(n, () => { hslTab = k; gradePanel(); }, hslTab === k));
  d.append(sm, tab, ...BANDN.map(([n, c], i) => { const e = sl(hslTab, n, 100, t.bands[i]); e.style.setProperty("--band", c); e.style.setProperty("--b0", BANDN[(i + 7) % 8][1]); e.style.setProperty("--b1", BANDN[(i + 1) % 8][1]); e.classList.add("k-" + hslTab.slice(0, 3)); return e; })); box.append(d);
  const foot = document.createElement("div"); foot.className = "gfoot"; const all = btn(selection.size ? "Áp " + selection.size + " ảnh đã chọn" : "Áp cả " + photos.length + " ảnh", () => { const L = targets().filter((q) => q !== p); pasteTo(L, setNow()); }); all.className = "gold"; all.hidden = photos.length < 2;
  foot.append(all, btn("Đặt lại", resetTone), btn("Chốt thành lớp", () => (gradeOn(p) ? apply(false) : msg("Chưa chỉnh gì")))); box.append(foot);
  if (gradeTab === "skin") box.append(Object.assign(document.createElement("p"), { textContent: "Vùng da do AI trên máy khoanh, hãy phóng to để kiểm tra." }));
  box.parentNode.scrollTop = y; histo();
}
// ---- Biểu đồ sáng ----
let histoT = 0;
function histo() {
  clearTimeout(histoT); histoT = setTimeout(() => {
    const c = $("histo"); if (!c || !current() || $("gradeBox").hidden) return;
    const d = pixels(stretch(out, 200, Math.max(20, Math.round((200 * out.height) / out.width)))), H = [0, 1, 2].map(() => new Float32Array(64)); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) for (let j = 0; j < 3; j++) H[j][d[i + j] >> 2]++;
    const g = ctx(c), m = Math.max(...H.flatMap((h) => [...h].sort((a, b) => b - a).slice(3, 4))) || 1; g.clearRect(0, 0, 256, 72); g.globalCompositeOperation = "source-over"; g.fillStyle = "#0b3a24"; g.fillRect(0, 0, 256, 72); g.globalCompositeOperation = "screen";
    H.forEach((h, j) => { g.fillStyle = ["#e0483f", "#2fae58", "#3f78e0"][j]; g.beginPath(); g.moveTo(0, 72); h.forEach((v, i) => g.lineTo((i / 63) * 256, 72 - Math.min(1, Math.sqrt(v / m)) * 66)); g.lineTo(256, 72); g.fill(); }); g.globalCompositeOperation = "source-over";
  }, 120);
}
// ---- Cân trắng và tự động ----
const lin1 = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function wbFrom(r, g, b, k = 1) { const R = lin1(Math.max(2, r)), G = lin1(Math.max(2, g)), B = lin1(Math.max(2, b)), T = (Math.log2(B / R) / 0.011) * k, q = 0.5 * (Math.log2(R) + 0.005 * T + Math.log2(B) - 0.006 * T), N = ((Math.log2(G) - (Math.log2(R) + Math.log2(B)) / 2) * k) / 0.004; const lim = (v) => Math.round(Math.max(-100, Math.min(100, v))); return { temp: lim(T), tint: lim(Number.isFinite(q) ? N : 0) }; }
frame.addEventListener("pointerdown", (e) => {
  if (!wbPick) return; e.stopImmediatePropagation(); e.preventDefault(); wbPick = false; area.classList.remove("picking"); if (!check()) return;
  const b = frame.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * base.width, y = ((e.clientY - b.top) / b.height) * base.height, n = 9, d = ctx(base).getImageData(Math.max(0, Math.round(x - n / 2)), Math.max(0, Math.round(y - n / 2)), n, n).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j] / (n * n);
  if (Math.min(...s) > 252) { msg("Chỗ này cháy trắng rồi, chọn chỗ có chi tiết hơn"); return gradePanel(); }
  const p = current(); remember(p); p.grade ??= newGrade(); p.grade.on = true; Object.assign(p.grade.global, wbFrom(...s)); paint(); gradePanel(); msg("Đã cân trắng");
}, true);
function autoTone() {
  if (!check()) return; const p = current(), c = stretch(base, 240, Math.max(20, Math.round((240 * base.height) / base.width))), d = pixels(c), Y = [], N = [];
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const r = d[i], g = d[i + 1], b = d[i + 2], y = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b); Y.push(y); if (mx < 250 && y > 90 && (mx - mn) / mx < 0.3) N.push([y, r, g, b]); }
  if (!Y.length) return; Y.sort((a, b) => a - b); const at = (q) => Y[Math.min(Y.length - 1, Math.floor(q * Y.length))], lim = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  remember(p); p.grade ??= newGrade(); p.grade.on = true; const g = p.grade.global, mid = at(0.5), hi = at(0.985), lo = at(0.02);
  // Ảnh tối hoặc sáng có chủ ý chỉ được kéo một nửa quãng đường
  const want = mid < 100 ? 112 : mid > 178 && hi > 250 ? 165 : mid; // ảnh sáng vừa thì giữ nguyên
  g.exposure = lim(Math.log2(lin1(want) / Math.max(0.004, lin1(mid))) * 50, -50, 90); const gain = 2 ** (g.exposure / 100), top = 255 * Math.min(1, (hi / 255) * gain ** 0.45);
  g.highlights = lim((top - 236) * -1.6, -45, 0); g.whites = lim((246 - top) * 0.7, -10, 28); g.shadows = lim((38 - lo) * 0.5 + (mid < 90 ? 12 : 0), 0, 32); g.blacks = lim((8 - lo) * 0.9, -22, 8); g.contrast = lim((150 - (hi - lo)) * 0.25, 0, 18); g.vibrance = 10;
  if (N.length > Y.length * 0.03) { N.sort((a, b) => b[0] - a[0]); const L = N.slice(0, Math.max(60, N.length >> 2)), m = [1, 2, 3].map((j) => L.reduce((s, v) => s + v[j], 0) / L.length); Object.assign(g, wbFrom(...m, 0.6)); g.temp = lim(g.temp, -45, 45); g.tint = lim(g.tint, -30, 30); }
  paint(); gradePanel(); msg("Đã cân tự động");
}
