"use strict";
// Synhon · Sửa 5 mục trong một lần bấm (ánh sáng, màu, da, trang phục, bối cảnh) và retouch da bằng thanh kéo
// ---- Năm mục ----
const FIVE = [
  ["sang", "Ánh sáng", "sun-medium", "ÁNH SÁNG", "ánh sáng và hướng bóng", ["Sáng mềm, đều", "Nâng sáng mặt", "Nắng sớm trong trẻo", "Nắng chiều vàng", "Đèn studio có khối", "Cứu cháy sáng ở váy"]],
  ["mau", "Màu sắc", "palette", "MÀU SẮC", "tông màu và cân bằng trắng", ["Bỏ ám vàng", "Trong trẻo kiểu Hàn", "Ấm nhẹ", "Kem sáng", "Phim trầm", "Cây xanh tươi"]],
  ["da", "Da người", "scan-face", "DA NGƯỜI", "da, lớp trang điểm và nét mặt", ["Đều màu da", "Xóa mụn, vết thâm", "Trắng hồng tự nhiên", "Bớt bóng dầu", "Makeup nhẹ trong trẻo", "Gọn tóc con"]],
  ["do", "Trang phục", "shirt", "TRANG PHỤC", "trang phục, phụ kiện: đúng kiểu, chất liệu, ren và hoa văn", ["Là phẳng nếp nhăn", "Tùng váy đầy, cân hai bên", "Vest gọn, phẳng", "Làm rõ ren", "Voan mềm, bay nhẹ", "Giày sạch"]],
  ["canh", "Bối cảnh", "mountain", "BỐI CẢNH", "bối cảnh, phông, đạo cụ và vị trí mọi vật", ["Dọn rác, vật thừa", "Xóa người phía sau", "Phông xám trơn", "Phông kem trơn", "Trời xanh trong", "Thêm hoa tươi"]],
];
const five = Object.fromEntries(FIVE.map(([k]) => [k, ""])); let fiveOpen = "";
// Mục Trang phục gồm cả chữ tự ghi lẫn các dòng sửa từng món, bộ đồ đã chọn (suado.js)
const fiveOf = (k) => [five[k].trim(), k === "do" && typeof fitText === "function" ? fitText() : ""].filter(Boolean).join("\n");
const fiveOn = () => FIVE.filter(([k]) => fiveOf(k));
function fiveText(other) {
  const on = fiveOn(); if (!on.length) return other;
  const off = FIVE.filter(([k]) => !fiveOf(k));
  return ["Làm tất cả các mục sau trong cùng một lần chỉnh, hòa hợp với nhau:", ...on.map(([k, , , t], i) => i + 1 + ". " + t + ": " + fiveOf(k)), other && "YÊU CẦU KHÁC: " + other,
    five.da.trim() && "Khi sửa da: giữ đúng nhận dạng, còn lỗ chân lông và vân da thật, không bệt như nhựa.",
    off.length && "KHÔNG yêu cầu sửa, giữ như ảnh gốc" + (other ? " trừ khi yêu cầu khác nhắc tới" : "") + ": " + off.map((x) => x[4]).join("; ") + "."].filter(Boolean).join("\n");
}
// Chỉ sửa sáng, màu, da: lấy ánh sáng từ AI, điểm ảnh vẫn là của ảnh gốc nên không mất đồ vật, không giả
let fiveKeep = true, fiveExtra = false; const REDRAW = /makeup|make up|trang điểm|tóc|son môi|lông mày|mi giả|xăm/i;
const fivePure = () => fiveKeep && !fiveExtra && !refs.some((f) => typeof fitOwn === "undefined" || !fitOwn.has(f)) && !+frameRatio && !(typeof loopsUse === "function" && loopsUse(current()).length);
const fiveNet = () => fivePure() && (five.sang + five.mau + five.da).trim() !== "" && !fiveOf("do") && !five.canh.trim() && !REDRAW.test(five.da);
const fiveDress = () => fivePure() && !!fiveOf("do") && !(five.sang + five.mau + five.da + five.canh).trim();
// Mục Da người được làm bằng bộ kéo da, tự chọn mức theo chữ đã ghi
function skinFrom(t) {
  if (!t.trim()) return null; const o = { ...newSkin(), min: 40, mun: 60, deu: 45, bong: 35, trang: 10, quang: 30 }; const has = (r) => r.test(t);
  if (has(/mụn|thâm|vết|nám|tàn nhang/i)) o.mun = 82; if (has(/bóng|dầu/i)) o.bong = 60; if (has(/đều/i)) o.deu = 62; if (has(/trắng|sáng/i)) o.trang = 20; if (has(/hồng/i)) o.hong = 12; if (has(/mịn/i)) o.min = 60; if (has(/quầng|mắt/i)) o.quang = 55; return o;
}
function fiveNote() {
  const e = $("fiveNote"); if (!e) return; fiveExtra = !!prompts[3]?.trim(); const any = fiveOn().length;
  e.textContent = !fiveKeep ? "AI vẽ lại cả ảnh, chi tiết nhỏ có thể đổi." : fiveNet() ? "AI chỉ chỉnh sáng và màu, da làm trên máy. Hoa, đồ vật, mặt giữ nguyên." : fiveDress() ? "Chỉ thay phần trang phục, ngoài ra giữ ảnh gốc." : any && REDRAW.test(five.da) ? "Makeup và tóc cần AI vẽ lại nên cả ảnh sẽ được vẽ lại." : any ? "Mục đã chọn cần AI vẽ lại cả ảnh, nhớ xem kỹ đồ vật nhỏ." : "Áp dụng khi sửa sáng, màu, da hoặc riêng trang phục.";
}
function fiveBox() {
  const box = document.createElement("div"); box.className = "five stay";
  const rows = FIVE.map(([k, name, icon, , , ideas]) => {
    const d = document.createElement("section"), h = document.createElement("div"), t = document.createElement("textarea"), x = btn("", () => { t.value = ""; if (k === "do" && typeof fitClear === "function") { fitClear(); fitDraw(); } put(); t.focus(); });
    h.className = "fh"; h.innerHTML = ic(icon) + "<b></b>"; h.children[1].textContent = name; x.innerHTML = ic("x"); x.className = "fx"; x.title = "Bỏ mục này"; x.setAttribute("aria-label", "Bỏ mục " + name);
    if (k === "da") { const s = btn(skinCount(current()?.retouch) ? "Kéo tay · " + skinCount(current().retouch) : "Kéo tay", () => openPage("da")); s.className = "fk"; s.title = "Retouch da bằng thanh kéo, miễn phí"; h.append(s); }
    h.append(x); t.rows = 1; t.value = five[k]; t.placeholder = "Để trống nếu không sửa"; t.setAttribute("aria-label", name); t.dataset.k = k;
    const c = chipsRow(...ideas.map((n) => btn(n, () => { const a = t.value.split(/[;\n]/).map((v) => v.trim()).filter(Boolean), i = a.indexOf(n); i < 0 ? a.push(n) : a.splice(i, 1); t.value = a.join("; "); put(); })));
    const put = () => { five[k] = t.value; t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; d.classList.toggle("on", !!fiveOf(k)); fiveNote(); const a = t.value.split(/[;\n]/).map((v) => v.trim()); for (const b of c.children) { const on = a.includes(b.textContent); b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); } };
    t.oninput = put; d.onclick = (e) => { if (fiveOpen === k) return; fiveOpen = k; rows.forEach((r) => r.classList.toggle("open", r === d)); if (!e.target.closest("button")) t.focus(); };
    t.onfocus = () => { if (fiveOpen !== k) { fiveOpen = k; rows.forEach((r) => r.classList.toggle("open", r === d)); } };
    d.classList.toggle("open", fiveOpen === k); d.append(h, t, c); if (k === "do" && typeof fitBox === "function") d.append(fitBox(() => { d.classList.toggle("on", !!fiveOf(k)); fiveNote(); })); requestAnimationFrame(put); return d;
  });
  const k = tick("Giữ nguyên nét ảnh gốc", fiveKeep, (v) => { fiveKeep = v; savePrefs(); fiveNote(); }, "Không lấy điểm ảnh do AI vẽ lại khi không cần"), n = document.createElement("small"); n.id = "fiveNote"; k.classList.add("fkeep");
  box.append(...rows, k, n); requestAnimationFrame(fiveNote); return box;
}
const panelFive = window.panel;
window.panel = function () {
  panelFive(); if (page !== "da" && spotOn) { spotOn = false; spotDots(); }
  if (mode !== 3 || group !== "sua" || !$("promptText")) return;
  const shelf = tools.querySelector(":scope > .lookShelf"), text = $("promptText"); shelf ? shelf.before(fiveBox()) : tools.prepend(fiveBox());
  text.placeholder = "Yêu cầu khác (nếu có)…"; text.classList.add("other"); tools.querySelector(":scope > .five").after(text); text.addEventListener("input", fiveNote);
};
const runFive = window.aiRun;
window.aiRun = function (list) {
  if (mode !== 3 || ($("region")?.checked && regionMode !== "yeucau")) return runFive(list);
  const other = prompts[3] || "", mine = current()?.retouch;
  if (!fiveOn().length && !other.trim() && !refs.length && !styleRefs.length && !+frameRatio) return msg(skinOn(current()) ? "Phần kéo da đã có sẵn trên ảnh, không cần chạy AI. Muốn AI sửa thêm thì điền một mục." : "Điền ít nhất một mục cần sửa");
  // Chạy cả bộ: ảnh nào chưa kéo da thì dùng mức của ảnh đang xem
  if (costOK && skinOn(current())) for (const p of list) if (!skinOn(p)) p.retouch = { ...structuredClone(mine), spots: [] };
  fiveExtra = !!other.trim(); if (costOK && five.da.trim()) for (const p of list) if (!skinOn(p)) skinAuto.set(p, skinFrom(five.da));
  prompts[3] = fiveText(other.trim());
  try { return runFive(list); } finally { prompts[3] = other; lastRun = () => window.aiRun(list); }
};
// ---- Retouch da ----
const SKIN = [
  ["Da", [["min", "Mịn da", 0], ["mun", "Xóa mụn, vết nhỏ", 0], ["deu", "Đều màu da", 0], ["bong", "Giảm bóng dầu", 0], ["van", "Vân da", 1]]],
  ["Màu da", [["trang", "Độ sáng", 1], ["hong", "Ấm, trắng hồng", 1]]],
  ["Mắt và răng", [["quang", "Bớt quầng mắt", 0], ["mat", "Mắt sáng trong", 0], ["rang", "Trắng răng", 0]]],
];
const SKEYS = SKIN.flatMap(([, a]) => a), SKINSET = { "Nhẹ": { min: 25, mun: 25, deu: 25, bong: 20, quang: 20, mat: 10 }, "Vừa": { min: 45, mun: 45, deu: 45, bong: 35, trang: 13, quang: 40, mat: 20, rang: 15 }, "Kỹ": { min: 70, mun: 70, deu: 65, bong: 50, van: 10, trang: 18, hong: 0, quang: 60, mat: 30, rang: 30 } };
const skinAuto = new WeakMap(); PREF.fiveKeep = [() => fiveKeep, (v) => (fiveKeep = v !== false)];
const newSkin = () => ({ on: true, zone: "skin", spots: [], ...Object.fromEntries(SKEYS.map(([k]) => [k, 0])) });
const skinCount = (r) => (r && r.on ? SKEYS.filter(([k]) => r[k]).length + (r.spots.length ? 1 : 0) : 0), skinOn = (p) => skinCount(p?.retouch) > 0;
function cleanSkin(r) {
  if (!r || typeof r !== "object") return undefined; const o = newSkin(); o.on = r.on !== false; o.zone = r.zone === "face" ? "face" : "skin";
  for (const [k, , two] of SKEYS) if (Number.isFinite(r[k])) o[k] = Math.max(two ? -100 : 0, Math.min(100, r[k]));
  if (Array.isArray(r.spots)) o.spots = r.spots.filter((s) => Array.isArray(s) && s.length === 3 && s.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)).slice(0, 400); return o;
}
const EYES = [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]], BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
const LIPO = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185], LIPI = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
const faceMaps = new WeakMap();
function mapsOf(p, c) {
  const l = topLayer(p); let m = faceMaps.get(l); if (m) return m;
  m = (async () => {
    const s = limit(c, 1600), W = s.width, H = s.height, out = { W, H, skin: null, face: null, faces: [] };
    for (const k of ["skin", "face"]) try { out[k] = await segment(s, k); } catch {}
    let F = []; try { F = await meshAll(s); } catch {}
    const L = { feat: make(W, H), bag: make(W, H), eye: make(W, H), teeth: make(W, H) }, g = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, ctx(v)])); for (const q of Object.values(g)) { q.fillStyle = q.strokeStyle = "#f00"; q.lineJoin = "round"; }
    const w = F.map((f) => f.w).sort((a, b) => a - b), size = w.length ? w[w.length >> 1] : Math.min(W, H) * 0.16;
    for (const f of F) {
      const P = (a) => a.map((i) => f.pts[i]), d = [f.pts[152][0] - f.pts[10][0], f.pts[152][1] - f.pts[10][1]], n = Math.hypot(...d) || 1, dn = d.map((v) => (v / n) * f.w), sh = (a, k) => a.map(([x, y]) => [x + dn[0] * k, y + dn[1] * k]);
      const ring = (q, a, k) => { fillPoly(q, a); q.lineWidth = f.w * k; q.stroke(); };
      for (const e of EYES) { const a = P(e), low = a.slice(0, 9); ring(g.feat, a, 0.045); fillPoly(g.eye, a); fillPoly(g.bag, [...sh(low, 0.035), ...sh(low, 0.135).reverse()]); }
      for (const b of BROWS) ring(g.feat, P(b), 0.03); ring(g.feat, P(LIPO), 0.03);
      for (const i of [98, 327]) { g.feat.beginPath(); g.feat.arc(...sh(P([i]), 0)[0], f.w * 0.035, 0, 7); g.feat.fill(); }
      const open = Math.hypot(f.pts[13][0] - f.pts[14][0], f.pts[13][1] - f.pts[14][1]); if (open > f.w * 0.018) fillPoly(g.teeth, P(LIPI));
      out.faces.push([f.x, f.y, f.w, ...f.pts[50], ...f.pts[280]]);
    }
    out.size = size; for (const [k, b] of [["feat", 0.012], ["bag", 0.028], ["eye", 0.006], ["teeth", 0.008]]) out[k] = blurMask(L[k], size * b); return out;
  })();
  faceMaps.set(l, m); m.catch(() => faceMaps.delete(l)); return m;
}
// Danh sách nốt tự dò, dùng chung cho xem trước và ảnh xuất
const spotMaps = new WeakMap();
function blemishOf(p, c) {
  const l = topLayer(p); let r = spotMaps.get(l); if (r) return r;
  r = (async () => { const src = await flatten(p), m = await mapsOf(p, src), k = Math.min(1, 2600 / Math.max(src.width, src.height), 420 / ((m.size / m.W) * src.width)), z = stretch(src, src.width * k, src.height * k), a = (x) => (m[x] ? alphaOf(m[x], z.width, z.height) : new Uint8Array(z.width * z.height)); return (await fx("blemish", { small: pixels(z), w: z.width, h: z.height, skin: a("skin"), feat: a("feat"), size: (m.size / m.W) * z.width })).spots; })();
  spotMaps.set(l, r); r.catch(() => spotMaps.delete(l)); return r;
}
// Kéo càng cao càng bắt nốt mờ. Nốt sẫm đậm như nốt ruồi được giữ tới mức 85
const pickSpots = (L, v) => (v ? L.filter((s) => s[3] >= 8.5 - (v / 100) * 7 && (!s[4] || v >= 85)) : []);
// Chấm xóa: lấy miếng da sạch bên cạnh, khớp màu theo viền rồi đắp vào
function healSpot(c, [sx, sy, sr], strict) {
  const W = c.width, H = c.height, R = Math.max(2, sr * W), X = sx * W, Y = sy * H, e = Math.ceil(R * 4.4), x0 = Math.max(0, Math.floor(X - e)), y0 = Math.max(0, Math.floor(Y - e)), w = Math.min(W, Math.ceil(X + e)) - x0, h = Math.min(H, Math.ceil(Y + e)) - y0;
  if (w < 4 || h < 4) return; const g = ctx(c), im = g.getImageData(x0, y0, w, h), d = im.data, o = new Uint8ClampedArray(d), cx = X - x0, cy = Y - y0;
  const at = (x, y, k) => { x = Math.max(0, Math.min(w - 1, Math.round(x))); y = Math.max(0, Math.min(h - 1, Math.round(y))); return o[(y * w + x) * 4 + k]; }, N = 28, ring = Array.from({ length: N }, (_, i) => [cx + Math.cos((i / N) * 6.2832) * R * 1.08, cy + Math.sin((i / N) * 6.2832) * R * 1.08]);
  let best = null;
  for (const dist of [2.3, 3.1]) for (let i = 0; i < 12; i++) {
    const u = Math.cos((i / 12) * 6.2832) * R * dist, v = Math.sin((i / 12) * 6.2832) * R * dist; if (cx + u - R * 1.1 < 0 || cy + v - R * 1.1 < 0 || cx + u + R * 1.1 > w - 1 || cy + v + R * 1.1 > h - 1) continue;
    const D = ring.map(([x, y]) => [0, 1, 2].map((k) => at(x, y, k) - at(x + u, y + v, k))), mean = [0, 1, 2].map((k) => D.reduce((s, q) => s + q[k], 0) / N); let score = mean.reduce((s, q) => s + Math.abs(q), 0) * 0.6 + D.reduce((s, q) => s + q.reduce((t, z, k) => t + Math.abs(z - mean[k]), 0), 0) / N;
    const flat = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) flat.push(at(cx + u + a * R * 0.38, cy + v + b * R * 0.38, 1)); const fm = flat.reduce((s, q) => s + q, 0) / 25; score += (flat.reduce((s, q) => s + Math.abs(q - fm), 0) / 25) * 2 + dist;
    if (!best || score < best.score) best = { score, u, v, D };
  }
  if (!best || (strict && best.score > 26)) return;
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(w - 1, cx + R); x++) {
    const q = Math.hypot(x - cx, y - cy) / R; if (q >= 1) continue; const t = Math.min(1, (1 - q) / 0.28), a = t * t * (3 - 2 * t), s = [0, 0, 0]; let n = 0;
    ring.forEach(([rx, ry], i) => { const z = 1 / ((x - rx) ** 2 + (y - ry) ** 2 + 0.5); n += z; for (let k = 0; k < 3; k++) s[k] += best.D[i][k] * z; });
    const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[i + k] = o[i + k] * (1 - a) + (at(x + best.u, y + best.v, k) + s[k] / n) * a;
  }
  g.putImageData(im, x0, y0);
}
async function retouch(c, p, r = p.retouch, quick = 0) {
  if (!r?.on) return c; for (const s of r.spots) healSpot(c, s);
  if (r.mun && !r.done) { const m = await mapsOf(p, c), zone = r.zone === "face" && m.face ? alphaOf(m.face) : null; for (const [n, s] of pickSpots(await blemishOf(p, c), r.mun).entries()) { if (zone && zone[Math.min(m.face.height - 1, (s[1] * m.face.height) | 0) * m.face.width + Math.min(m.face.width - 1, (s[0] * m.face.width) | 0)] < 128) continue; healSpot(c, s, true); if (n % 40 === 39) await new Promise((q) => setTimeout(q)); } }
  if (r.only || !SKEYS.some(([k]) => r[k])) return c;
  const m = await mapsOf(p, c), z = quick ? Math.min(1, Math.max(0.3, 110 / m.size)) : 1, w = Math.round(m.W * z), h = Math.round(m.H * z), store = (m.store ??= {}), a = (k) => (store[k + w] ??= m[k] ? alphaOf(m[k], w, h) : new Uint8Array(w * h)), small = pixels(stretch(c, w, h)), d = pixels(c);
  const q = await fx("skin", { data: d, W: c.width, H: c.height, small, w, h, skin: a(r.zone), feat: a("feat"), bag: a("bag"), eye: a("eye"), teeth: a("teeth"), faces: m.faces.map((q) => q.map((v) => v * z)), size: m.size * z, p: r }, [d.buffer, small.buffer]);
  ctx(c).putImageData(new ImageData(q.data, c.width, c.height), 0, 0); return c;
}
// Ảnh nền xem trước đã gồm phần da, nên màu chỉnh sau vẫn chạy tiếp trên đó
let baseRaw = null, skinRun = false, skinAgain = false, healed = null, skinFine = 0;
// Đang kéo thì tính bản nhanh, buông tay một chút thì tính lại bản đủ nét
const skinDrag = () => { clearTimeout(skinFine); skinFine = setTimeout(() => skinPreview(), 450); return skinPreview(1); };
async function skinPreview(quick) {
  if (!current() || !baseRaw) return; if (skinOn(current()) && !faceMaps.has(topLayer(current()))) msg("Đang đọc vùng da, lần đầu mất vài giây…"); if (skinRun) { skinAgain = true; return; } skinRun = true;
  try {
    do {
      skinAgain = false; const rev = revision, p = current(), r = p.retouch; let c;
      try {
        // Ảnh đã đắp nốt được giữ lại, kéo thanh khác không phải đắp lại
        const key = r?.on ? r.mun + r.zone + JSON.stringify(r.spots) : ""; if (healed?.raw !== baseRaw || healed.key !== key) { const h = stretch(baseRaw, baseRaw.width, baseRaw.height); if (r?.on) await retouch(h, p, { ...newSkin(), mun: r.mun, zone: r.zone, spots: r.spots, only: 1 }); healed = { raw: baseRaw, key, c: h }; }
        c = stretch(healed.c, baseRaw.width, baseRaw.height); if (r?.on) await retouch(c, p, { ...r, spots: [], done: 1 }, quick);
      } catch (e) { msg("Chưa retouch được: " + e.message); }
      if ($("notice").textContent.startsWith("Đang đọc vùng da")) msg("");
      if (rev === revision && p === current() && base.width === c.width) { const g = ctx(base); g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); paint(); } else if (p !== current() && skinOn(current())) skinAgain = true;
    } while (skinAgain);
  } finally { skinRun = false; }
}
const showSkin = window.show;
window.show = async function (i) {
  for (const p of photos) if (p.retouch) p.retouch = cleanSkin(p.retouch);
  const r = await showSkin(i), p = current(); if (p && index === i) { baseRaw = stretch(base, base.width, base.height); if (skinOn(p)) skinPreview(); spotDots(); } return r;
};
let skinSkip = null; const skinCarry = new Set(), fullSkin = window.full;
window.full = async function (p) {
  if (!skinOn(p) || skinSkip === p) return fullSkin(p);
  let img = await retouch(await flatten(p), p); if (p.tune.some(Boolean)) { const c = make(img.width, img.height); adjust(c, img, p.tune); img = c; } return gradeOn(p) ? gradeCanvas(img, p) : img;
};
const snapSkin = window.snapshot; window.snapshot = (p) => ({ ...snapSkin(p), retouch: p.retouch ? structuredClone(p.retouch) : undefined });
const layerSkin = window.layer; window.layer = function (p, t, s) { layerSkin(p, t, s); if (!skinCarry.has(p)) p.retouch = undefined; };
const addSkin = window.addLayer;
window.addLayer = async function (p, t, c, m) { const r = p.retouch, pos = p.pos; await addSkin(p, t, c, m); if (r && !p.retouch && p.pos === pos) p.retouch = r; };
// Gửi AI ảnh chưa kéo da, xong thì mức kéo nằm trên ảnh AI và vẫn chỉnh tiếp được
const editSkin = window.editJob;
window.editJob = async function (j, st, p, o) {
  const auto = o.title === modes[3] && !j.night ? skinAuto.get(p) : null; skinAuto.delete(p);
  if (j.night || !skinOn(p)) { const n = p.layers.length, r = await editSkin(j, st, p, o); if (auto && !skinOn(p) && p.layers.length > n) { p.retouch = structuredClone(auto); if (p === current()) { await skinPreview(); if (mode === 3 && group === "sua") panel(); } } return r; } skinCarry.add(p); skinSkip = p; let r;
  try { r = editSkin(j, st, p, o); } finally { skinSkip = null; }
  try { return await r; } finally { skinCarry.delete(p); if (p === current()) p.retouch && skinOn(p) && skinPreview(); }
};
// ---- Bảng kéo ----
let spotOn = false, spotSize = 0.012;
function spotDots() { frame.querySelectorAll(".sp").forEach((e) => e.remove()); if (page !== "da" || group !== "may" || !spotOn) return; for (const [x, y, r] of current()?.retouch?.spots || []) { const i = document.createElement("i"); i.className = "sp"; i.style.cssText = "left:" + x * 100 + "%;top:" + y * 100 + "%;width:" + r * 200 + "%"; frame.append(i); } }
frame.addEventListener("pointerdown", (e) => {
  if (page !== "da" || group !== "may" || !spotOn || e.button || busy || area.classList.contains("hand") || !current()) return; e.stopImmediatePropagation(); e.preventDefault();
  const b = frame.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, p = current(), k = b.height / b.width; remember(p); p.retouch ??= newSkin(); p.retouch.on = true;
  const S = p.retouch.spots, i = S.findIndex(([u, v, r]) => Math.hypot(u - x, (v - y) * k) < r); i >= 0 ? S.splice(i, 1) : S.push([Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)), spotSize]); spotDots(); skinPreview(); skinFoot();
}, true);
function skinFoot() { const n = current()?.retouch?.spots.length || 0, b = $("spotUndo"); if (b) { b.hidden = !n; b.textContent = "Bỏ " + n + " chấm"; } }
function skinPage() {
  const p = current(); if (!p) return [TIP("Thêm ảnh để retouch da.")]; p.retouch ??= newSkin(); const r = p.retouch, redo = () => { skinPreview(); mayPanel(); }, out = [];
  const seg = document.createElement("div"); seg.className = "seg"; for (const [k, n] of [["skin", "Cả da"], ["face", "Chỉ mặt"]]) seg.append(btn(n, () => { remember(p); r.zone = k; redo(); }, r.zone === k));
  const eye = btn("", () => { r.on = !r.on; redo(); }); eye.innerHTML = ic("eye"); eye.title = r.on ? "Tắt để xem ảnh chưa kéo" : "Bật lại"; eye.setAttribute("aria-label", eye.title); eye.classList.toggle("active", !r.on); eye.className += " sEye";
  const quick = document.createElement("div"); quick.className = "quick sQuick"; quick.append(...Object.entries(SKINSET).map(([n, v]) => btn(n, () => { remember(p); Object.assign(r, Object.fromEntries(SKEYS.map(([k]) => [k, v[k] || 0])), { on: true }); redo(); }, SKEYS.every(([k]) => r[k] === (v[k] || 0)))), eye); out.push(seg, quick);
  const head = (n) => { const d = document.createElement("div"); d.className = "gh"; d.append(Object.assign(document.createElement("b"), { textContent: n })); return d; };
  for (const [n, L] of SKIN) { out.push(head(n)); for (const [k, name, two] of L) { const e = gradeSlider(name, r[k], 100, (v) => { r[k] = two ? v : Math.max(0, v); r.on = true; skinDrag(); }); if (!two) e.querySelector("input").min = 0; e.dataset.s = k; if (k === "hong") e.classList.add("k-hong"); out.push(e); } }
  const t = btn(spotOn ? "Đang chấm: bấm vào nốt trên ảnh" : "Chấm xóa từng nốt", () => { spotOn = !spotOn; if (spotOn) r.on = true; mayPanel(); }); t.classList.toggle("active", spotOn); const u = btn("", () => { remember(p); r.spots = []; redo(); }); u.id = "spotUndo";
  out.push(head("Nốt, vết riêng"), t); if (spotOn) { const s = document.createElement("label"), i = document.createElement("input"); s.textContent = "Cỡ chấm"; i.type = "range"; i.min = 3; i.max = 45; i.value = spotSize * 1000; i.oninput = () => (spotSize = i.value / 1000); s.append(i); out.push(s, TIP("Bấm lại vào vòng tròn để bỏ chấm. Giữ Space rồi kéo để dời ảnh.")); } out.push(u);
  const foot = document.createElement("div"); foot.className = "gfoot"; const all = btn(selection.size ? "Áp " + selection.size + " ảnh đã chọn" : "Áp cả " + photos.length + " ảnh", () => { const L = targets().filter((q) => q !== p); for (const q of L) { remember(q); q.retouch = { ...structuredClone(r), spots: q.retouch?.spots || [] }; } autosaveSoon(); msg("Đã áp mức kéo da cho " + L.length + " ảnh"); }); all.className = "gold"; all.hidden = photos.length < 2;
  foot.append(all, btn("Đặt lại", () => { remember(p); p.retouch = newSkin(); redo(); }), btn("Chốt thành lớp", () => { if (!skinOn(p)) return msg("Chưa kéo gì"); run(async () => { const c = await full(p); result(p, "Retouch da", c); await show(index); }); })); out.push(foot);
  setTimeout(() => { skinFoot(); spotDots(); area.classList.toggle("picking", page === "da" && spotOn); });
  const box = document.createElement("div"); box.className = "skp"; box.append(...out); return [box];
}
PAGES.unshift(["da", "Retouch da", "scan-face", skinPage]);
const closeSkin = window.closePage; window.closePage = function () { spotOn = false; frame.querySelectorAll(".sp").forEach((e) => e.remove()); return closeSkin(); };
panel();
