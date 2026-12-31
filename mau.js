"use strict";
// Synhon · Đổi sáng màu bằng AI (mode 15): đổi ánh sáng, màu, phông theo gu mà giữ nguyên người và nét ảnh gốc
const LOOKS = {
  sach: ["Sạch ám", "linear-gradient(135deg,#e7a65a 0 38%,#f4f3ef 62%)", "Cân lại màu trung tính. Bỏ ám vàng, cam hoặc xanh, vải trắng ra đúng trắng, đen ra đúng đen. Mở nhẹ vùng tối để thấy chi tiết áo vest và tóc, giữ khối sáng tự nhiên của cảnh"],
  nang: ["Nắng trong", "radial-gradient(circle at 78% 20%,#fff6c9 0 16%,#0000 40%),linear-gradient(180deg,#bfe3ff,#e9f3d6)", "Biến trời âm u hoặc ánh sáng phẳng thành nắng sớm trong trẻo. Nắng mềm chiếu xiên một bên, bóng đổ nhẹ và sạch, trời sáng, màu tươi, da sáng ấm vừa phải"],
  kem: ["Kem sáng", "linear-gradient(135deg,#d8c3a4,#fbf4e8 60%,#fff)", "Chuyển cảnh tối ấm thành tông kem sáng cao cấp. Ánh sáng lớn, mềm và đều, nền và vải trong cảnh ngả kem nhạt, vùng tối nhẹ, váy trắng tách rõ khỏi nền"],
  xanh: ["Xanh tươi", "linear-gradient(135deg,#7f8a3e,#3f9c57 45%,#a9dfae)", "Làm cây cỏ xanh tươi và mát, bỏ xanh ngả vàng úa. Nâng sáng nhẹ toàn cảnh, váy trắng sạch không bị ám lá, da hồng tự nhiên"],
  den: ["Khử đèn", "linear-gradient(100deg,#7a5cff,#e05bd0 45%,#f5f1ec 62%)", "Khử màu đèn sân khấu tím, xanh, hồng đang hắt lên người, váy và hoa. Trả về ánh sáng trắng tự nhiên, váy trắng đúng màu, hoa đúng màu, da khỏe"],
  chieu: ["Nắng chiều", "linear-gradient(180deg,#ffd9a0,#f59f5b 60%,#8d5a4a)", "Chuyển thành nắng chiều vàng. Nắng thấp chiếu xiên từ phía sau, viền sáng mảnh ở tóc và vai, vùng sáng vàng mật, vùng tối hơi mát, mặt vẫn đủ sáng"],
  han: ["Hàn dịu", "linear-gradient(135deg,#dfe6ea,#f7e9e6)", "Tông studio Hàn Quốc dịu và sạch. Ánh sáng mềm từ phía trước, tương phản thấp, màu nhạt thanh, da trong, trắng hơi lạnh"],
  tram: ["Phim trầm", "linear-gradient(135deg,#1f2a2b,#5b4a3a 60%,#b99a74)", "Tông điện ảnh trầm. Ánh sáng có hướng rõ, vùng tối sâu nhưng còn chi tiết, màu tiết chế, da ấm nổi khỏi nền"],
  dem: ["Đêm ấm", "radial-gradient(circle at 25% 30%,#ffd27a 0 9%,#0000 22%),radial-gradient(circle at 70% 55%,#ffb95e 0 7%,#0000 20%),linear-gradient(180deg,#0f1b35,#2c2a45)", "Chuyển sang không khí buổi tối. Nền xanh đêm sâu, nguồn sáng ấm chiếu lên người, mặt và váy rõ, không bệt đen"],
  mau: ["Theo ảnh mẫu", "repeating-linear-gradient(135deg,#ffe269 0 10px,#ffd94a 10px 20px)", "Lấy đúng tông màu, độ tương phản và chất ánh sáng của ảnh mẫu"],
};
const WALLS = { "": ["Giữ phông", ""], xam: ["Xám đá", "#6d747c", "xám đá đậm, chuyển sáng êm"], kem: ["Kem", "#e9dcc6", "kem ấm nhạt"], trang: ["Trắng", "#fafafa", "trắng sạch, còn bóng chân rất nhẹ"], hong: ["Hồng đất", "#c99a8b", "hồng đất dịu"], reu: ["Xanh rêu", "#66735a", "xanh rêu trầm"], navy: ["Xanh đêm", "#27334d", "xanh navy sâu"], den: ["Đen", "#1b1b1c", "đen mềm, vẫn tách được tóc và vest"] };
const EXTRAS = { la: ["Bóng lá", "bóng lá cây loang nhẹ trên nền và mặt đất, tránh in lên mặt"], tia: ["Tia nắng", "tia nắng mỏng xuyên qua không khí"], bokeh: ["Đèn mờ", "đốm đèn mờ nhỏ ở hậu cảnh xa"], hoa: ["Cánh hoa", "vài cánh hoa mỏng rơi, không che mặt"], khoi: ["Khói mỏng", "lớp khói mỏng sát đất phía sau người"] };
const SKIN15 = { "": ["Giữ tông da", "Giữ tông da thật của từng người"], hong: ["Trắng hồng", "Da sáng hồng nhẹ, tự nhiên"], am: ["Ấm khỏe", "Da ấm khỏe, không ngả cam"] };
{ const i = modes.length; modes.push("Đổi sáng màu"); icons.push("◑"); prompts.push(""); examples[i] = ["Nâng sáng mặt cô dâu và chú rể.", "Giảm cháy sáng ở váy.", "Nền tối hơn một chút để người nổi bật."]; const b = btn("Đổi sáng màu", () => go(i)); b.innerHTML = "<b>◑</b>Đổi sáng màu"; nav.append(b); }
const SM = modes.length - 1;
pickd[SM] = { look: "sach", wall: "", fx: [], skin: "", muc: "Vừa", net: 1 };
const netOn = () => !!pickd[SM].net && !pickd[SM].fx.length;
const blockIn = window.toolBlock;
window.toolBlock = function () {
  if (mode !== SM) return blockIn();
  const o = pickd[SM], g = document.createElement("div"); g.className = "looks15 stay";
  for (const [k, [n, art]] of Object.entries(LOOKS)) { const b = btn("", () => { o.look = k; if (k === "mau" && !styleRefs.length) openLooks(); else panel(); }, o.look === k); b.innerHTML = "<i></i><span></span>"; b.children[0].style.background = art; b.children[1].textContent = n; b.setAttribute("aria-pressed", o.look === k); g.append(b); }
  const out = [g];
  if (o.look === "mau") { const b = btn(styleRefs.length ? "Đang theo " + styleRefs.length + " ảnh mẫu · đổi" : "Chọn ảnh mẫu", () => (styleRefs.length ? openSec("mau") : openLooks())); b.className = "stay"; out.push(b); }
  const w = document.createElement("div"); w.className = "walls stay"; for (const [k, [n, c]] of Object.entries(WALLS)) { const b = btn("", () => { o.wall = k; panel(); }, o.wall === k); b.title = n; b.setAttribute("aria-label", n); b.setAttribute("aria-pressed", o.wall === k); if (c) b.style.setProperty("--c", c); else b.classList.add("none"); w.append(b); }
  out.push(Object.assign(document.createElement("b"), { className: "stay", textContent: "Màu phông" + (o.wall ? " · " + WALLS[o.wall][0] : "") }), w);
  const fxr = chipsRow(...Object.entries(EXTRAS).map(([k, [n]]) => chip(n, o.fx.includes(k), () => { o.fx = o.fx.includes(k) ? o.fx.filter((x) => x !== k) : [...o.fx, k]; panel(); }))); fxr.classList.add("stay");
  out.push(Object.assign(document.createElement("b"), { className: "stay", textContent: "Hiệu ứng thêm" }), fxr);
  const op = document.createElement("div"); op.className = "opts stay"; op.append(picker("Mức đổi", ["Nhẹ", "Vừa", "Mạnh"].map((n) => [n, n]), o.muc, (v) => (o.muc = v)), picker("Da", Object.entries(SKIN15).map(([k, [n]]) => [k, n]), o.skin, (v) => (o.skin = v))); out.push(op);
  const t = tick("Giữ nguyên nét ảnh gốc", netOn(), (v) => { o.net = v ? 1 : 0; if (v) o.fx = []; panel(); }, "Chỉ lấy ánh sáng và màu từ AI rồi áp lên ảnh gốc: mặt, ren, vân vải không bị vẽ lại"); t.classList.add("stay"); out.push(t);
  const p = current();
  if (p?.pos && p.layers.length > 1 && photos.length > 1) { const b = btn("Lấy màu ảnh này áp cả bộ · miễn phí", spreadLook); b.className = "stay spread"; out.push(b); }
  return out;
};
const rulesIn = window.toolRules;
window.toolRules = function () {
  if (mode !== SM) return rulesIn();
  const o = pickd[SM], r = [LOOKS[o.look][2], { "Nhẹ": "Mức đổi nhẹ, gần ảnh gốc", "Vừa": "Mức đổi vừa phải, nhìn vẫn thật", "Mạnh": "Mức đổi rõ rệt như một bối cảnh ánh sáng khác, vẫn thật" }[o.muc], SKIN15[o.skin][1]];
  if (o.wall) r.push("Đổi màu phông hoặc tường phía sau thành " + WALLS[o.wall][2] + ", giữ chất liệu và nếp của phông, không để màu phông lem vào tóc, voan và váy");
  for (const k of o.fx) r.push("Thêm " + EXTRAS[k][1]);
  r.push("CHỈ đổi ánh sáng và màu sắc. Giữ nguyên từng người, nét mặt, dáng, trang phục, đạo cụ, cây cối, khung hình và vị trí mọi vật. Không di chuyển, không thêm bớt vật" + (o.fx.length ? " ngoài hiệu ứng nêu trên" : ""), "Hướng sáng và bóng đổ nhất quán trên cả người và nền. Không cháy mất chi tiết váy trắng, không bệt đen vest");
  return r.map((t) => "- " + t + ".").join("\n");
};
// Căn ảnh AI về đúng vị trí ảnh gốc, không đụng tới màu
async function alignTo(over, src) {
  const W = src.width, H = src.height, z = stretch(over, W, H);
  try {
    const F = await flowOf(z, src); let P = [], T;
    for (let y = 0; y < F.gh; y++) for (let x = 0; x < F.gw; x++) { const k = y * F.gw + x; if (F.tex[k] && F.cf[k] > 0.6) { const u = ((x + 0.5) / F.gw) * W, v = ((y + 0.5) / F.gh) * H; P.push([[u, v], [u + F.fx[k] * W, v + F.fy[k] * H]]); } }
    for (let n = 0; n < 4 && P.length > 20; n++) { T = fitSim(P.map((q) => q[0]), P.map((q) => q[1])); const e = P.map(([a, b]) => { const [x, y] = T.go(a); return Math.hypot(x - b[0], y - b[1]); }), lim = Math.max(W * 0.0015, [...e].sort((a, b) => a - b)[e.length >> 1] * 2.5); P = P.filter((_, i) => e[i] <= lim); }
    if (T && P.length > 20 && Math.abs(T.t[0] - 1) < 0.15 && Math.abs(T.t[1]) < 0.1) { const c = stretch(z, W, H), g = ctx(c); g.imageSmoothingQuality = "high"; g.setTransform(...T.t); g.drawImage(z, 0, 0); return c; }
  } catch {}
  return z;
}
async function lightOnto(base, pic, loose, safe) {
  const long = Math.max(base.width, base.height), k = Math.min(1, 1152 / long), small = stretch(base, base.width * k, base.height * k), ai = await alignTo(pic, small);
  const a = pixels(small), b = pixels(ai), d = pixels(base), r = await fx("relight", { src: a, ai: b, w: small.width, h: small.height, data: d, W: base.width, H: base.height, loose, safe }, [a.buffer, b.buffer, d.buffer]);
  ctx(base).putImageData(new ImageData(r.data, base.width, base.height), 0, 0); base.same = r.same; return base;
}
const finishIn = window.finishImage;
window.finishImage = async function (j, stage, p, src, pic, o) {
  if (!o.lightOnly || o.framed || pic.reframed) return finishIn(j, stage, p, src, pic, o);
  const long = Math.max(src.width, src.height), k = Math.min(8192, o.finish || long) / long; stage("3 · Áp sáng màu lên ảnh gốc");
  const c = await lightOnto(stretch(src, src.width * k, src.height * k), pic, o.title === modes[SM] && !!pickd[SM].wall, o.title === modes[3]); return [c, c.same < 0.6 ? ["AI vẽ khác ảnh gốc khá nhiều, app chỉ lấy ánh sáng và màu, mọi đồ vật giữ nguyên"] : []];
};
// ---- Chép y hệt: lấy ảnh đã ưng làm chuẩn, các ảnh khác mặc đúng bộ đồ, phụ kiện và đứng trước đúng phông đó ----
const LOOKASK = 'Đây là ảnh chuẩn của một bộ ảnh. Ghi lại để người khác dựng Y HỆT trang phục, phụ kiện và phông cho ảnh khác của cùng người mẫu. Chỉ tả điều nhìn thấy, không đoán, không tả gương mặt, kiểu tóc hay dáng. Viết tiếng Việt, mỗi mục một dòng:\nPhông: chất liệu, màu, vân, chỗ sáng chỗ tối, đạo cụ nền.\nÁnh sáng: hướng, độ gắt, bóng đổ ở đâu, tông màu.\nTrang phục: từng món từ trên xuống dưới, kiểu dáng, màu thật chính xác, chất vải, họa tiết (hình gì, cỡ, mật độ, màu), đường may, độ dài.\nPhụ kiện: từng món, hình dáng, màu, chất liệu, đeo ở đâu, bên nào của người mẫu.';
// ---- Bản ghép nháp: cắt điểm ảnh thật của đồ và phụ kiện từ ảnh chuẩn, ướm lên người trong ảnh cần làm ----
const maskArr = async (im, kind, w, h) => { try { return Float32Array.from(alphaOf(await segment(im, kind), w, h), (v) => (v > 127 ? 1 : 0)); } catch { return new Float32Array(w * h); } };
// Mặt nạ mảng số thành canvas, mép mềm theo phần của cạnh dài
function maskPic(a, w, h, soft = 0.0015) { const z = make(w, h), d = ctx(z).createImageData(w, h), b = soft ? floatBlur(a, w, h, soft) : a; for (let i = 0; i < b.length; i++) d.data[4 * i + 3] = 255 * sat(soft ? (b[i] - 0.25) * 2 : b[i]); ctx(z).putImageData(d, 0, 0); return z; }
const cutWith = (im, m) => { const z = stretch(im, im.width, im.height), g = ctx(z); g.globalCompositeOperation = "destination-in"; g.imageSmoothingQuality = "high"; g.drawImage(m, 0, 0, z.width, z.height); return z; };
// Vùng da mà tối hẳn so với mặt thường là tay áo bị nhận nhầm
async function layersOf(im, w, h, sleeve) {
  const [P, C, H, F, K] = [await maskArr(im, "person", w, h), await maskArr(im, "outfit", w, h), await maskArr(im, "hair", w, h), await maskArr(im, "face", w, h), await maskArr(im, "skin", w, h)], d = pixels(stretch(im, w, h)), lum = (i) => lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
  let s = 0, n = 0; for (let i = 0; i < w * h; i++) if (F[i]) { s += lum(i); n++; } if (sleeve && n) for (let i = 0; i < w * h; i++) if (K[i] && !F[i] && lum(i) < (s / n) * 0.42) { K[i] = 0; C[i] = 1; }
  return { P, C, H, F, S: K, X: P.map((v, i) => (v && !C[i] && !H[i] && !K[i] && !F[i] ? 1 : 0)), d };
}
// Tách ảnh chuẩn một lần: vùng đồ, phụ kiện, phông trống và tấm cắt gần từng món
async function kitOf(M) {
  const km = 640 / Math.max(M.width, M.height), mw = Math.round(M.width * km), mh = Math.round(M.height * km), sm = limit(M, 1600), F = await meshAll(sm); if (F.length !== 1) return null;
  const L = await layersOf(M, mw, mh); if (!L.C.some((v) => v)) return null;
  const clean = asCanvas(await decode(await read(await hideWho(await toBlob(limit(M, 2048), "image/jpeg"), "all"))));
  return await kitPlus({ M, km, mw, mh, face: F[0], sm: (mw / sm.width) , L, clean, sheet: await kitSheet(M, L, mw, mh, F[0], mw / sm.width) });
}
// Tấm chỉ có đồ và phụ kiện, phóng to, nền trắng. Mỗi phụ kiện một ô
async function kitSheet(M, L, w, h, f, s) {
  const cut = cutWith(M, maskPic(L.C.map((v, i) => (v || L.X[i] ? 1 : 0)), w, h, 0.0015)), k = M.width / w, fw = f.w * s, near = floatBlur(L.X, w, h, 0.008), { list } = await fx("parts", { mask: Uint8Array.from(near, (v) => (v > 0.12 ? 255 : 0)), w, h });
  const grow = (b, e) => [Math.max(0, b[0] - e), Math.max(0, b[1] - e), Math.min(w, b[2] + e), Math.min(h, b[3] + e)], big = (b) => Math.max(b[2] - b[0], b[3] - b[1]);
  const small = list.filter((p) => p.area > fw * fw * 0.012).sort((a, b) => b.area - a.area).slice(0, 5).map((p) => ({ b: grow(p.box, fw * 0.12), im: M })); let X = w, Y = h, U = 0, V = 0; for (let i = 0; i < w * h; i++) if (L.C[i]) { X = Math.min(X, i % w); U = Math.max(U, i % w); Y = Math.min(Y, (i / w) | 0); V = Math.max(V, (i / w) | 0); }
  const cells = [{ b: grow([X, Y, U + 1, V + 1], 3), im: cut }, ...small], z = make(1536, 1536), g = ctx(z); g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, 1536, 1536);
  const put = ({ b: [x, y, u, v], im }, X0, Y0, W0, H0) => { const r = Math.min((W0 - 16) / ((u - x) * k), (H0 - 16) / ((v - y) * k)), a = (u - x) * k * r, b = (v - y) * k * r; g.drawImage(im, x * k, y * k, (u - x) * k, (v - y) * k, X0 + (W0 - a) / 2, Y0 + (H0 - b) / 2, a, b); };
  if (small.length) { put(cells[0], 0, 0, 920, 1536); small.forEach((c, i) => put(c, 920, (1536 / small.length) * i, 616, 1536 / small.length)); } else put(cells[0], 0, 0, 1536, 1536);
  return z;
}
async function draftOf(kit, O, dbg = {}) {
  const { M, km, mw, mh, sm, clean, face: FM0 } = kit, { P: mP, C: mC, S: mS, F: mF, X: mX } = kit.L;
  const W = O.width, H = O.height, k = 640 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k);
  const os = limit(O, 1600), FO = await meshAll(os), FM = [FM0]; if (FO.length !== 1 || Math.abs(FO[0].yaw - FM[0].yaw) > 0.9) return null;
  const so = w / os.width;
  const pm = RIGID.map((i) => FM[0].pts[i].map((v) => v * sm)), po = RIGID.map((i) => FO[0].pts[i].map((v) => v * so)), T = fitSim(pm, po), tall = (L) => Math.hypot(L.pts[168][0] - L.pts[152][0], L.pts[168][1] - L.pts[152][1]), s0 = (tall(FO[0]) * so) / (tall(FM[0]) * sm), near = Math.abs(FO[0].yaw - FM[0].yaw) < 0.25;
  const { P: oP, C: oC, H: oH, F: oF, S: oS, d: od } = await layersOf(O, w, h, true);
  // Cổ dưới cằm làm chốt, dò tỉ lệ, độ nghiêng và vị trí sao cho phần thân trùng nhau nhất
  const chin = (L) => L.pts[152], cm = chin(FM[0]).map((v) => v * sm), co = chin(FO[0]).map((v) => v * so), fh = FO[0].h * so, P = [];
  for (let y = Math.round(cm[1] + (0.35 * fh) / s0); y < Math.min(mh, cm[1] + (5 * fh) / s0); y += 3) for (let x = 0; x < mw; x += 3) if (Math.abs(x - cm[0]) < (2.6 * fh) / s0) P.push([x - cm[0], y - cm[1], mP[y * mw + x]]);
  const score = (s, a, dx, dy) => { const c = Math.cos(a) * s, d = Math.sin(a) * s; let n = 0, u = 0; for (const [x, y, v] of P) { const X = Math.round(co[0] + dx + c * x - d * y), Y = Math.round(co[1] + dy + d * x + c * y); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = oP[Y * w + X]; if (v && q) n++; if (v || q) u++; } return u ? n / u : 0; };
  let best = [score(s0, 0, 0, 0), s0, 0, 0, 0];
  for (const [st, n] of [[[0.04, 0.035, fh * 0.12, fh * 0.12], 3], [[0.015, 0.012, fh * 0.04, fh * 0.04], 2]]) { const [, bs, ba, bx, by] = best; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let p = -n; p <= n; p++) for (let q = -1; q <= 1; q++) { const v = [bs * (1 + i * st[0]), ba + j * st[1], bx + p * st[2], by + q * st[3]], r = score(...v) - 0.02 * Math.abs(v[0] / s0 - 1) - 0.02 * Math.abs(v[1]); if (r > best[0]) best = [r, ...v]; } }
  const [fit, s, a, dx, dy] = best; Object.assign(dbg, { fit, s, s0, a, dx, dy, fh }); if (fit < 0.55) return null;
  const c = Math.cos(a) * s, d = Math.sin(a) * s, body = [c, d, -d, c, co[0] + dx - c * cm[0] + d * cm[1], co[1] + dy - d * cm[0] - c * cm[1]];
  // Từ điểm ảnh chuẩn cỡ thật sang điểm ảnh gốc cỡ thật
  const real = (t) => [t[0] * km / k, t[1] * km / k, t[2] * km / k, t[3] * km / k, t[4] / k, t[5] / k];
  const warp = (pic, t, small) => { const z = small ? make(w, h) : make(W, H), g = ctx(z); g.imageSmoothingQuality = "high"; g.setTransform(...(small ? t : real(t))); g.drawImage(pic, 0, 0); return z; };
  const aw = (arr, t) => { const x = alphaOf(warp(maskPic(arr, mw, mh, 0), t, true)); return Float32Array.from(x, (v) => (v > 127 ? 1 : 0)); };
  // Đồ của ảnh chuẩn, thêm vùng cổ và ngực có dây chuyền, chừa tóc và mặt
  const top = (() => { for (let y = 0; y < mh; y++) { let n = 0; for (let x = 0; x < mw; x++) n += mC[y * mw + x]; if (y > cm[1] && n > mw * 0.08) return y; } return mh; })();
  const neck = mS.map((v, i) => { const x = i % mw, y = (i / mw) | 0; return (v || mX[i]) && !mF[i] && y > cm[1] && y < top + 6 && Math.abs(x - cm[0]) < (0.75 * fh) / s0 ? 1 : 0; });
  const wear = aw(mC, body), chest = aw(neck, body);
  // Tay của ảnh gốc nằm trên áo
  const hands = make(w, h), q = ctx(hands); q.strokeStyle = q.fillStyle = "#000"; q.lineCap = q.lineJoin = "round";
  for (const l of await keypoints(O, true)) { const p = l.map((v) => [v.x * w, v.y * h]), e = Math.hypot(p[0][0] - p[9][0], p[0][1] - p[9][1]); q.lineWidth = e * 0.42; fillPoly(q, [0, 1, 5, 9, 13, 17].map((i) => p[i])); for (const f of [[0, 1, 5, 9, 13, 17, 0], [1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) { q.beginPath(); f.forEach((i, n) => (n ? q.lineTo(...p[i]) : q.moveTo(...p[i]))); q.stroke(); } }
  const hand = Float32Array.from(alphaOf(hands), (v, i) => (v > 100 && oS[i] ? 1 : 0)), front = oH.map((v, i) => (v || oF[i] || hand[i] ? 1 : 0));
  // Nền: phông của ảnh chuẩn đã xóa người, phủ kín khung
  const z = make(W, H), g = ctx(z), kb = Math.max(W / clean.width, H / clean.height); g.imageSmoothingQuality = "high"; g.drawImage(clean, (W - clean.width * kb) / 2, (H - clean.height * kb) / 2, clean.width * kb, clean.height * kb);
  // Người gốc: phần áo cũ đổi về màu da, chỗ lòi ra ngoài thân dưới thì bỏ
  const sk = [0, 0, 0]; let n = 0; for (let i = 0; i < w * h; i++) if (oS[i] && !oF[i]) { for (let e = 0; e < 3; e++) sk[e] += od[4 * i + e]; n++; } if (n) for (let e = 0; e < 3; e++) sk[e] /= n;
  let low = 0; for (let i = 0; i < w * h; i++) if (wear[i]) low = Math.max(low, (i / w) | 0);
  // Đồ cũ còn lòi ra: tay áo và cổ đổi về màu da, tà váy rộng hơn đồ mới thì trả về phông. Tà váy nhận ra bằng màu của phần váy cũ nằm dưới đồ mới
  let high = h; for (let i = 0; i < w * h; i++) if (wear[i]) { high = (i / w) | 0; break; }
  const mid = high + (low - high) * 0.5, old = oP.map((v, i) => (v && !wear[i] && !chest[i] && !oH[i] && !oF[i] && !oS[i] ? 1 : 0)), ch = [0, 1, 2].map((e) => { const b = floatBlur(oC.map((v, i) => v * od[4 * i + e]), w, h, 0.012); return b; }), cv = floatBlur(oC, w, h, 0.012), col = (i) => ch.map((b) => b[i] / Math.max(0.05, cv[i]));
  const sum = [0, 0, 0]; let sn = 0; for (let i = 0; i < w * h; i += 3) if (oC[i] && wear[i] && i / w > mid) { const p = col(i); for (let e = 0; e < 3; e++) sum[e] += p[e]; sn++; } const skirt = sum.map((v) => v / Math.max(1, sn));
  const leg = new Uint8Array(w); for (let x = 0; x < w; x++) for (let y = low; y < h; y++) if (oS[y * w + x]) { leg[x] = 1; break; }
  const drop = old.map((v, i) => { const y = (i / w) | 0; if (!v || !sn || y < mid) return 0; if (y >= low - 2 && leg[i % w]) return 0; const p = col(i); return y >= low - 2 || Math.hypot(p[0] - skirt[0], p[1] - skirt[1], p[2] - skirt[2]) < 42 ? 1 : 0; });
  const who = cutWith(O, maskPic(oP.map((v, i) => (v && !drop[i] ? 1 : 0)), w, h)); g.drawImage(who, 0, 0); for (let i = 0; i < old.length; i++) if (drop[i]) old[i] = 0;
  const tint = make(W, H), tg = ctx(tint); tg.fillStyle = "rgb(" + sk.map(Math.round).join() + ")"; tg.fillRect(0, 0, W, H); g.drawImage(cutWith(tint, maskPic(old, w, h)), 0, 0);
  g.drawImage(cutWith(warp(M, body), maskPic(chest.map((v, i) => (v && !front[i] ? 1 : 0)), w, h)), 0, 0);
  g.drawImage(cutWith(warp(M, body), maskPic(wear.map((v, i) => (v && !front[i] ? 1 : 0)), w, h, 0.001)), 0, 0);
  // Đồ đội trên đầu đi theo khuôn mặt, chỉ ướm khi hai mặt quay gần cùng góc. Khác góc thì để AI đặt theo ảnh cắt gần
  if (near) { const head = aw(mX.map((v, i) => (v && ((i / mw) | 0) < cm[1] ? 1 : 0)), T.t); g.drawImage(cutWith(warp(M, T.t), maskPic(head.map((v, i) => (v && !oF[i] && !hand[i] ? 1 : 0)), w, h, 0.001)), 0, 0); }
  return { pic: z, wear: maskPic(wear.map((v, i) => (v && !front[i] ? 1 : 0)), w, h), chest: maskPic(chest.map((v, i) => (v && !front[i] ? 1 : 0)), w, h), fit };
}
// ---- Dán cứng: đồ và dây chuyền là điểm ảnh của ảnh chuẩn, đầu và tay là điểm ảnh của ảnh gốc. AI chỉ còn da, bóng và chỗ nối ----
// Mép chính xác theo màu: ở dải sát mép, so màu từng điểm với màu trung bình hai bên
function colorEdge(im, inside, w, h, W, H, r = 0.012) {
  const d = pixels(stretch(im, W, H)), a = alphaOf(stretch(maskPic(inside, w, h, 0), W, H)), A = Float32Array.from(a, (v) => (v > 127 ? 1 : 0)), n = W * H;
  const core = floatBlur(A, W, H, 0.004), I = Float32Array.from(core, (v) => (v > 0.9 ? 1 : 0)), O = Float32Array.from(core, (v) => (v < 0.1 ? 1 : 0)), bi = floatBlur(I, W, H, r), bo = floatBlur(O, W, H, r), out = new Float32Array(n);
  const ci = [], co = []; for (let e = 0; e < 3; e++) { ci.push(floatBlur(I.map((v, i) => v * d[4 * i + e]), W, H, r)); co.push(floatBlur(O.map((v, i) => v * d[4 * i + e]), W, H, r)); }
  for (let i = 0; i < n; i++) {
    if (I[i]) { out[i] = 1; continue; } if (O[i]) continue; let p = 0, q = 0; if (bi[i] < 1e-3 || bo[i] < 1e-3) { out[i] = core[i]; continue; }
    for (let e = 0; e < 3; e++) { const x = ci[e][i] / bi[i], y = co[e][i] / bo[i]; p += (d[4 * i + e] - y) * (x - y); q += (x - y) ** 2; } out[i] = q < 300 ? core[i] : sat((sat(p / q) - 0.35) / 0.4);
  }
  return out;
}
// Biên trái phải của vùng đồ ở từng hàng, đã làm mượt. Hàng bị tóc hay tay che thì bỏ qua, lấy theo hàng gần đó
function sidesOf(m, block, w, h) {
  const L = new Float32Array(h), R = new Float32Array(h), l = new Float32Array(h), r = new Float32Array(h); let top = h, low = -1;
  for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (m[y * w + x]) { if (a < 0) a = x; b = x; } if (b - a < 6) continue; top = Math.min(top, y); low = y; L[y] = a; R[y] = b; const hid = (x, s) => { for (let k = 1; k < 5; k++) if (block[y * w + Math.min(w - 1, Math.max(0, x + s * k))]) return true; }; l[y] = hid(a, -1) ? 0 : 1; r[y] = hid(b, 1) ? 0 : 1; }
  return { L, R, l, r, top, low };
}
function smoothRow(v, k, h, s) { const o = new Float32Array(h); for (let y = 0; y < h; y++) { let a = 0, b = 1e-3; for (let j = -3 * s; j <= 3 * s; j++) { const i = y + j; if (i < 0 || i >= h || !k[i]) continue; const g = Math.exp(-(j * j) / (2 * s * s)); a += g * v[i]; b += g; } o[y] = a / b; } return o; }
async function handArr(rs, skin, w, h) {
  const hands = make(w, h), hg = ctx(hands); hg.strokeStyle = hg.fillStyle = "#000"; hg.lineCap = hg.lineJoin = "round";
  for (const L of await keypoints(rs, true)) { const p = L.map((v) => [v.x * w, v.y * h]); hg.lineWidth = Math.hypot(p[0][0] - p[9][0], p[0][1] - p[9][1]) * 0.42; fillPoly(hg, [0, 1, 5, 9, 13, 17].map((i) => p[i])); for (const q of [[0, 1, 5, 9, 13, 17, 0], [1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) { hg.beginPath(); q.forEach((i, n) => (n ? hg.lineTo(...p[i]) : hg.moveTo(...p[i]))); hg.stroke(); } }
  const ha = alphaOf(hands); return skin.map((v, i) => (v && ha[i] > 100 ? 1 : 0));
}
async function headTrue(res, orig, stage, got) {
  const W = res.width, H = res.height, k = 640 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), put = (pic, t) => { const z = make(W, H), g = ctx(z); g.imageSmoothingQuality = "high"; g.setTransform(...t); g.drawImage(pic, 0, 0); return z; };
  let { rs, R, FR, hand } = got || {}; if (!R) { rs = limit(res, 1600); FR = (await meshAll(rs)).filter((f) => f.h > rs.height * 0.03); if (FR.length !== 1) return false; R = await layersOf(res, w, h); hand = await handArr(rs, R.S, w, h); }
  // Đầu: gương mặt và tóc thật, đặt theo mốc mặt trong ảnh AI. Tai nghe, mũ do AI đội thì chừa ra
  stage("Dán đầu thật"); const os = limit(orig, 1600), FO = (await meshAll(os)).filter((f) => f.h > os.height * 0.03)[0]; if (FO) {
    const kO = W / rs.width, a = RIGID.map((i) => FO.pts[i].map((v) => (v * orig.width) / os.width)), b = RIGID.map((i) => FR[0].pts[i].map((v) => v * kO)), T = fitSim(a, b); 
    const O = await layersOf(orig, w, h, true), head = make(w, h), q = ctx(head), kk = w / orig.width; q.setTransform(T.t[0] * orig.width / W, T.t[1] * orig.width / W, T.t[2] * orig.width / W, T.t[3] * orig.width / W, T.t[4] * k, T.t[5] * k); q.drawImage(maskPic(O.H.map((v, i) => (v || O.F[i] ? 1 : 0)), w, h, 0), 0, 0);
    const wear = R.X, ha2 = alphaOf(head), gear = floatBlur(wear, w, h, 0.004), inR = R.H.map((v, i) => (v || R.F[i] ? 1 : 0)), hm = floatBlur(Float32Array.from(ha2, (v, i) => (v > 127 && inR[i] && !hand[i] ? 1 : 0)), w, h, 0.0055).map((v, i) => sat((v - 0.62) * 3.2) * (1 - sat(gear[i] * 3)));
    const pic = put(orig, T.t); await mergeZone(res, pic, maskPic(hm, w, h, 0), { mode: "replace", light: 0.8, strength: 1 });
  }
  return true;
}
async function pasteTrue(res, orig, kit, stage) {
  const W = res.width, H = res.height, k = 640 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), { M, mw, mh, sm, face: FM } = kit, notes = [];
  stage("Đo người trong ảnh AI"); const rs = limit(res, 1600), FR = (await meshAll(rs)).filter((f) => f.h > rs.height * 0.03); if (FR.length !== 1) return ["Không đo được người nên chưa dán đồ thật"];
  const R = await layersOf(res, w, h), so = w / rs.width, block = R.H.map((v, i) => (v || R.S[i] || R.F[i] ? 1 : 0)), hairR = floatBlur(R.H, w, h, 0.003);
  // Đồ chuẩn áp lên đồ AI: khớp thô bằng tỉ lệ, nghiêng, vị trí rồi nắn từng hàng cho khít hai bên thân
  const box = (m, a, b) => { let x0 = a, y0 = b, x1 = 0, y1 = 0; for (let i = 0; i < a * b; i++) if (m[i]) { const x = i % a, y = (i / a) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
  const A = box(kit.wear, mw, mh), B = box(R.C, w, h), P = []; for (let y = A[1] - 6; y <= A[3]; y += 3) for (let x = A[0] - 9; x <= A[2] + 9; x += 3) if (x >= 0 && y >= 0 && x < mw && !kit.L.H[y * mw + x]) P.push([x, y, kit.wear[y * mw + x]]);
  let all = 0; for (let i = 0; i < w * h; i++) if (R.C[i] && hairR[i] <= 0.5) all++;
  const cm = [(A[0] + A[2]) / 2, A[1]], fit = (sx, sy, a, X, Y) => { const c = Math.cos(a), s = Math.sin(a); let n = 0, m = 0; for (const [x, y, v] of P) { if (!v) continue; const p = (x - cm[0]) * sx, q = (y - cm[1]) * sy, i = Math.round(X + c * p - s * q), j = Math.round(Y + s * p + c * q); if (i < 0 || j < 0 || i >= w || j >= h || hairR[j * w + i] > 0.5) continue; m++; if (R.C[j * w + i]) n++; } const e = 9 * sx * sy; return m ? (n * e) / (m * e + all - n * e) : 0; };
  const s0 = (B[2] - B[0]) / (A[2] - A[0]), t0 = (B[3] - B[1]) / (A[3] - A[1]); let best = [fit(s0, t0, 0, (B[0] + B[2]) / 2, B[1]), s0, t0, 0, (B[0] + B[2]) / 2, B[1]];
  for (let st = 1; st > 0.06; st *= 0.6) for (let it = 0; it < 3; it++) for (const [i, d] of [[1, 0.08 * s0], [2, 0.08 * t0], [3, 0.09], [4, 9], [5, 9]]) for (const z of [-1, 1]) { const v = best.slice(1); v[i - 1] += z * d * st; const f = fit(...v); if (f > best[0]) best = [f, ...v]; }
   const [ok, sx, sy, an, X, Y] = best, c = Math.cos(an), s = Math.sin(an), body = [c * sx, s * sx, -s * sy, c * sy, X - c * sx * cm[0] + s * sy * cm[1], Y - s * sx * cm[0] - c * sy * cm[1]];
  const real = (t) => { const a = kit.km / k; return [t[0] * a, t[1] * a, t[2] * a, t[3] * a, t[4] / k, t[5] / k]; }, put = (pic, t) => { const z = make(W, H), g = ctx(z); g.imageSmoothingQuality = "high"; g.setTransform(...t); g.drawImage(pic, 0, 0); return z; };
  const small = (arr, t) => { const z = make(w, h), g = ctx(z); g.setTransform(...t); g.drawImage(maskPic(arr, mw, mh, 0), 0, 0); return Float32Array.from(alphaOf(z), (v) => (v > 127 ? 1 : 0)); };
  if (ok < 0.6) return ["AI vẽ bộ đồ khác hẳn dáng đồ chuẩn (khớp " + Math.round(ok * 100) + "%), hãy chạy lại ảnh này"];
  stage("Dán trang phục thật"); const hot = small(kit.wear, body), hid = small(kit.L.H, body), SA = sidesOf(hot, hid.map((v, i) => v || block[i]), w, h), SB = sidesOf(R.C, block, w, h), top = Math.max(SA.top, SB.top), low = Math.min(SA.low, SB.low), both = (a, b) => a.map((v, y) => (v && b[y] && y >= top && y <= low ? 1 : 0));
  const dl = smoothRow(SB.L.map((v, y) => Math.max(-16, Math.min(16, v - SA.L[y]))), both(SA.l, SB.l), h, 26), dr = smoothRow(SB.R.map((v, y) => Math.max(-16, Math.min(16, v - SA.R[y]))), both(SA.r, SB.r), h, 26), mx = smoothRow(SA.L, SA.L.map((v) => (v ? 1 : 0)), h, 5), nx = smoothRow(SA.R, SA.R.map((v) => (v ? 1 : 0)), h, 5);
  const cloth = put(cutWith(M, kit.wearFine), real(body)), bent = make(W, H), g = ctx(bent), n = Math.ceil(H / 2); g.imageSmoothingQuality = "high";
  // Mỗi dải 2 điểm ảnh co giãn quanh hai biên
  for (let i = 0; i < n; i++) { const y = i * 2, r = Math.min(h - 1, y * k), j = Math.max(SA.top, Math.min(SA.low, r)), a = Math.floor(j), f = j - a, b = Math.min(h - 1, a + 1), at = (v) => v[a] * (1 - f) + v[b] * f, L = at(mx) / k, Q = at(nx) / k; if (Q - L < 8) { g.drawImage(cloth, 0, y, W, 2, 0, y, W, 2); continue; } const l2 = L + (at(dl) - 2.2) / k, q2 = Q + (at(dr) + 2.2) / k, z = (q2 - l2) / (Q - L); g.drawImage(cloth, 0, y, W, 2, l2 - L * z, y, W * z, 2); }
  // Tóc và tay nằm trên áo
  const hand = await handArr(rs, R.S, w, h), HW = Math.round(w * 2), HH = Math.round(h * 2), over = colorEdge(res, R.H.map((v, i) => (v || hand[i] ? 1 : 0)), w, h, HW, HH), hole = (c) => { const q = ctx(c); q.globalCompositeOperation = "destination-out"; q.imageSmoothingQuality = "high"; q.drawImage(maskPic(over, HW, HH, 0), 0, 0, W, H); q.globalCompositeOperation = "source-over"; };
  hole(bent); const rim = colorEdge(res, R.C, w, h, HW, HH); { const q = ctx(bent), e = floatBlur(rim, HW, HH, 0.0028).map((v) => sat((v - 0.6) * 3)); q.globalCompositeOperation = "destination-in"; q.imageSmoothingQuality = "high"; q.drawImage(maskPic(e, HW, HH, 0), 0, 0, W, H); q.globalCompositeOperation = "source-over"; }
  // Vải AI còn hở quanh đồ thật (dưới lọn tóc, gấu váy) đổi về đúng màu vải thật ở gần đó
  { const bs = stretch(bent, w, h), bd = pixels(bs), rd = pixels(stretch(res, w, h)), on = Float32Array.from(R.C, (v, i) => (v && bd[4 * i + 3] > 250 ? 1 : 0)), wt = floatBlur(on, w, h, 0.03), df = [0, 1, 2].map((e) => floatBlur(on.map((v, i) => v * (bd[4 * i + e] - rd[4 * i + e])), w, h, 0.03)), cm2 = (() => { const a = alphaOf(maskPic(rim, HW, HH, 0), w, h); return Float32Array.from(a, (v) => v / 255); })();
    const own = [0, 1, 2].map((e) => floatBlur(on.map((v, i) => v * rd[4 * i + e]), w, h, 0.03)), like = cm2.map((v, i) => { if (wt[i] < 1e-3) return 0; let q = 0; for (let e = 0; e < 3; e++) q += (rd[4 * i + e] - own[e][i] / wt[i]) ** 2; return Math.exp(-q / 2500); }), soft = floatBlur(like, w, h, 0.0015);
    for (const [sign, op] of [[1, "lighter"], [-1, "difference"]]) { const z = make(w, h), q = ctx(z), im = q.createImageData(w, h); for (let i = 0; i < w * h; i++) { const a = wt[i] > 1e-3 ? cm2[i] * soft[i] : 0; for (let e = 0; e < 3; e++) im.data[4 * i + e] = a ? Math.max(0, (sign * df[e][i]) / wt[i]) * a : 0; im.data[4 * i + 3] = 255; } q.putImageData(im, 0, 0); const G = ctx(res); G.save(); G.imageSmoothingQuality = "high"; G.globalCompositeOperation = op; G.drawImage(z, 0, 0, W, H); G.restore(); } }
  // Cổ và ngực có dây chuyền: chỉ lấy phần da trống, đổi nhẹ sáng cho liền da mới
  stage("Dán dây chuyền thật"); const chest = small(kit.neck, body); let cs = floatBlur(chest.map((v, i) => (v && !R.H[i] && !R.F[i] && !hand[i] ? 1 : 0)), w, h, 0.006).map((v) => sat((v - 0.45) * 2)), dev = (im, zone) => { const d = pixels(stretch(im, w * 2, h * 2)), Z = alphaOf(stretch(maskPic(zone, w, h, 0), w * 2, h * 2)), z = Float32Array.from(Z, (v) => (v > 127 ? 1 : 0)), nz = floatBlur(z, w * 2, h * 2, 0.007), o = new Float32Array(w * h * 4); for (let e = 0; e < 3; e++) { const b = floatBlur(z.map((v, i) => v * d[4 * i + e]), w * 2, h * 2, 0.007); for (let i = 0; i < o.length; i++) if (z[i]) o[i] += Math.abs(d[4 * i + e] - b[i] / nz[i]); } const inner = floatBlur(z, w * 2, h * 2, 0.004); return floatBlur(o.map((v, i) => (inner[i] > 0.93 ? Math.min(1, Math.max(0, v - 14) / 60) : 0)), w * 2, h * 2, 0.0014); };
  const zoneR = R.S.map((v, i) => ((v || R.X[i]) && !hand[i] && !R.F[i] && cs[i] > 0.2 ? 1 : 0)), DR = dev(res, zoneR), warpM = put(M, real(body)), DM = dev(warpM, chest.map((v, i) => (v && !hid[i] ? 1 : 0))), pts = []; let ax = 0, ay = 0; for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) if (DM[y * w * 2 + x] > 0.3) { pts.push([x, y, DM[y * w * 2 + x]]); ax += x; ay += y; }
  let extra = [1, 0, 0, 1, 0, 0]; if (pts.length > 60) {
    ax /= pts.length; ay /= pts.length; const look = (z, a, X2, Y2) => { const c2 = Math.cos(a) * z, s2 = Math.sin(a) * z; let q = 0; for (const [x, y, v] of pts) { const i = Math.round(ax + X2 + c2 * (x - ax) - s2 * (y - ay)), j = Math.round(ay + Y2 + s2 * (x - ax) + c2 * (y - ay)); if (i >= 0 && j >= 0 && i < w * 2 && j < h * 2) q += v * DR[j * w * 2 + i]; } return q; };
    let b2 = [look(1, 0, 0, 0), 1, 0, 0, 0]; for (let y = -24; y <= 24; y += 2) for (let x = -20; x <= 20; x += 2) for (const a of [-0.05, 0, 0.05]) { const v = look(1, a, x, y) * (1 - (Math.abs(x) + Math.abs(y)) / 260); if (v > b2[0]) b2 = [v, 1, a, x, y]; } b2[0] = look(...b2.slice(1));
    for (let st = 1; st > 0.1; st *= 0.6) for (let it = 0; it < 3; it++) for (const [i, d] of [[1, 0.06], [2, 0.05], [3, 3], [4, 3]]) for (const z of [-1, 1]) { const v = b2.slice(1); v[i - 1] += z * d * st; v[0] = Math.max(0.95, Math.min(1.06, v[0])); v[1] = Math.max(-0.08, Math.min(0.08, v[1])); const q = look(...v); if (q > b2[0]) b2 = [q, ...v]; }
     const [, z, a, X2, Y2] = b2, c2 = Math.cos(a) * z, s2 = Math.sin(a) * z, u = W / (w * 2); extra = [c2, s2, -s2, c2, (ax + X2 - c2 * ax + s2 * ay) * u, (ay + Y2 - s2 * ax - c2 * ay) * u];
  }
  const neckPic = put(warpM, extra);
  { const z = make(w, h), q = ctx(z), t = extra; q.setTransform(t[0], t[1], t[2], t[3], t[4] * k, t[5] * k); q.drawImage(maskPic(chest.map((v, i) => (v && !hid[i] ? 1 : 0)), w, h, 0), 0, 0); const a = alphaOf(z); cs = floatBlur(Float32Array.from(a, (v, i) => (v > 127 && !R.H[i] && !R.F[i] && !hand[i] && (R.S[i] || R.X[i]) ? 1 : 0)), w, h, 0.005).map((v) => sat((v - 0.5) * 2.2)); }
  const nm = maskPic(cs, w, h, 0);
  await mergeZone(res, neckPic, nm, { mode: "replace", light: 1, strength: 1 }); ctx(res).drawImage(bent, 0, 0);
  await headTrue(res, orig, stage, { rs, R, FR, hand });
  return notes;
}
async function kitPlus(kit) {
  const { M, mw, mh, L, face, sm } = kit, big = floatBlur(L.C, mw, mh, 0.006), { list } = await fx("parts", { mask: Uint8Array.from(L.C, (v, i) => (v && big[i] > 0.45 ? 255 : 0)), w: mw, h: mh }), keep = new Uint8Array(mw * mh), most = Math.max(...list.map((p) => p.area)); for (const p of list) if (p.area > most * 0.04) for (let y = p.box[1]; y <= p.box[3]; y++) for (let x = p.box[0]; x <= p.box[2]; x++) keep[y * mw + x] = 1;
  kit.wear = L.C.map((v, i) => (v && keep[i] && big[i] > 0.45 ? 1 : 0)); const W = Math.min(M.width, mw * 3), H = Math.round((W * mh) / mw); const fine = floatBlur(colorEdge(M, kit.wear, mw, mh, W, H), W, H, 0.0035).map((v) => sat((v - 0.6) * 3)); let cutLow = 0; for (let x = 0; x < mw; x++) cutLow += kit.wear[(mh - 3) * mw + x]; if (cutLow > mw * 0.05) for (let y = Math.floor(H * 0.965); y < H; y++) { const t = sat((H - y) / (H * 0.035)); for (let x = 0; x < W; x++) fine[y * W + x] *= t; } kit.wearFine = maskPic(fine, W, H, 0);
  const cx = face.pts[152][0] * sm, cy = face.pts[152][1] * sm, fh = face.h * sm; let top = mh; for (let i = 0; i < mw * mh; i++) if (kit.wear[i]) { top = (i / mw) | 0; break; }
  kit.neck = L.S.map((v, i) => { const x = i % mw, y = (i / mw) | 0; return (v || L.X[i]) && !L.F[i] && y > cy && y < top + 12 && Math.abs(x - cx) < fh * 0.8 ? 1 : 0; }); return kit;
}
// ---- Đầu và tay thật, phụ kiện cận cảnh, phông chung cho cả bộ ----
const sameFrame = (t) => { const [a, b, c, d, e, f] = t, D = a * d - b * c; return (x, y) => [(d * (x - e) - c * (y - f)) / D, (a * (y - f) - b * (x - e)) / D]; };
// Kéo một vùng ảnh theo hai phép đặt: sát mặt theo Ta, ra xa dần sang Tb, nên ngón tay chạm má không lệch
function bendTwo(src, Ta, Tb, c, r0, r1, [X, Y, U, V]) {
  const w = U - X, h = V - Y, A = sameFrame(Ta), B = sameFrame(Tb), ends = [[X, Y], [U, Y], [X, V], [U, V]].flatMap(([x, y]) => [A(x, y), B(x, y)]), x0 = Math.max(0, Math.floor(Math.min(...ends.map((p) => p[0]))) - 2), y0 = Math.max(0, Math.floor(Math.min(...ends.map((p) => p[1]))) - 2), x1 = Math.min(src.width, Math.ceil(Math.max(...ends.map((p) => p[0]))) + 2), y1 = Math.min(src.height, Math.ceil(Math.max(...ends.map((p) => p[1]))) + 2), sw = x1 - x0, sh = y1 - y0, z = make(w, h), im = ctx(z).createImageData(w, h);
  if (sw < 2 || sh < 2) return z; const s = pixels(src, x0, y0, sw, sh), o = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = sat((Math.hypot(x + X - c[0], y + Y - c[1]) - r0) / (r1 - r0)), t = q * q * (3 - 2 * q), a = A(x + X, y + Y), b = B(x + X, y + Y), u = a[0] + (b[0] - a[0]) * t - x0, v = a[1] + (b[1] - a[1]) * t - y0, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= sw - 1 || j >= sh - 1) continue;
    const f = u - i, g = v - j, p = 4 * (j * sw + i), n = 4 * (y * w + x); for (let e = 0; e < 4; e++) o[n + e] = (s[p + e] * (1 - f) + s[p + 4 + e] * f) * (1 - g) + (s[p + 4 * sw + e] * (1 - f) + s[p + 4 * sw + 4 + e] * f) * g;
  }
  ctx(z).putImageData(im, 0, 0); return z;
}
const FINGERS = [[0, 1, 5, 9, 13, 17, 0], [1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
function drawHand(g, p, wide) { g.fillStyle = g.strokeStyle = "#000"; g.lineCap = g.lineJoin = "round"; g.lineWidth = wide; fillPoly(g, [0, 1, 5, 9, 13, 17].map((i) => p[i])); for (const s of FINGERS) { g.beginPath(); s.forEach((i, n) => (n ? g.lineTo(...p[i]) : g.moveTo(...p[i]))); g.stroke(); } }
// Đo một lần: chỗ đặt đầu thật, bàn tay nào chạm mặt
async function headPlan(res, orig) {
  const big = async (im) => { const s = limit(im, 1600), k = im.width / s.width, F = (await meshAll(s)).filter((f) => f.h > s.height * 0.03); return F.length === 1 ? { yaw: F[0].yaw, x: F[0].x * k, y: F[0].y * k, h: F[0].h * k, pts: F[0].pts.map((p) => [p[0] * k, p[1] * k]) } : null; };
  const FO = await big(orig), FR = await big(res); if (!FO || !FR) return null;
  const T = fitSim(RIGID.map((i) => FO.pts[i]), RIGID.map((i) => FR.pts[i])), HA = await handsOf(orig), HB = await handsDrawn(res, orig, HA), touch = [];
  for (const a of HA) { let near = null; for (const i of [4, 8, 12, 16, 20]) for (const q of OVAL) { const d = Math.hypot(a[i][0] - FO.pts[q][0], a[i][1] - FO.pts[q][1]); if (!near || d < near.d) near = { d, i }; } const inside = [4, 8, 12, 16, 20].some((i) => Math.hypot(a[i][0] - FO.x, a[i][1] - FO.y) < FO.h * 0.45); if (near.d > FO.h * 0.12 && !inside) continue;
    const go = a.map(T.go), s = Math.hypot(go[0][0] - go[9][0], go[0][1] - go[9][1]) || 1; let best = null; for (const b of HB) { const e = fitSim(a, b), far = Math.hypot(go[9][0] - b[9][0], go[9][1] - b[9][1]) / s; if (far < 1.5 && e.err / s < 0.25 && (!best || e.err < best.err)) best = Object.assign(e, { b }); }
    touch.push({ a, b: go, s, tip: T.go(a[near.i]), T: best || T, old: best?.b }); }
  return { T, touch, FO, skin: await segment(orig, "skin"), hair: await segment(orig, "hair"), face: await segment(orig, "face") };
}
// Dán tóc, mặt và bàn tay chạm mặt thành một khối. Tai nghe, mũ nằm trên đầu thì chừa ra
// Phóng to từng phụ kiện trong ảnh tách đồ để AI thấy rõ mặt dây, mắt xích, mặt đồng hồ
async function partSheet(blob) {
  const c = asCanvas(await decode(await read(blob))), k = Math.min(1, 700 / Math.max(c.width, c.height)), w = Math.round(c.width * k), h = Math.round(c.height * k), d = pixels(stretch(c, w, h)), on = Float32Array.from({ length: w * h }, (_, i) => (Math.min(d[4 * i], d[4 * i + 1], d[4 * i + 2]) < 238 || Math.max(d[4 * i], d[4 * i + 1], d[4 * i + 2]) - Math.min(d[4 * i], d[4 * i + 1], d[4 * i + 2]) > 14 ? 1 : 0)), fat = floatBlur(on, w, h, 0.006), { list } = await fx("parts", { mask: Uint8Array.from(fat, (v) => (v > 0.08 ? 255 : 0)), w, h });
  const box = (p) => (p.box[2] - p.box[0]) * (p.box[3] - p.box[1]), all = list.filter((p) => box(p) > w * h * 0.002).sort((a, b) => b.area - a.area); if (all.length < 2) return null; const small = all.filter((p) => p.area < all[0].area * 0.42).slice(0, 6); if (!small.length) return null;
  const n = small.length, cols = n < 3 ? n : n < 5 ? 2 : 3, rows = Math.ceil(n / cols), z = make(1536, 1536), g = ctx(z); g.fillStyle = "#fff"; g.fillRect(0, 0, 1536, 1536); g.imageSmoothingQuality = "high"; small.forEach((p, i) => { const [x, y, u, v] = p.box, cw = 1536 / cols, ch = 1536 / rows, r = Math.min((cw - 40) / (u - x), (ch - 40) / (v - y)), a = (u - x) * r, b = (v - y) * r; g.drawImage(c, x / k, y / k, (u - x) / k, (v - y) / k, (i % cols) * cw + (cw - a) / 2, Math.floor(i / cols) * ch + (ch - b) / 2, a, b); });
  return toBlob(z, "image/jpeg");
}
// Kèm ảnh cận đồng hồ thật của ảnh chuẩn, vì trong ảnh tách đồ món này hay bị nhỏ quá hoặc vẽ sai
async function watchPics(wrist, parts) {
  const w = asCanvas(await decode(await read(wrist))), p = parts && asCanvas(await decode(await read(parts))), c = w.width * 0.58, o = (w.width - c) / 2;
  const one = make(p ? 2048 : 1024, 1024), g = ctx(one); g.fillStyle = "#fff"; g.fillRect(0, 0, one.width, 1024); g.imageSmoothingQuality = "high"; g.drawImage(w, o, o, c, c, 0, 0, 1024, 1024); if (p) g.drawImage(p, 1044, 10, 1004, 1004);
  let two = parts; if (p) { const z = make(2048, 1536), q = ctx(z); q.fillStyle = "#fff"; q.fillRect(0, 0, 2048, 1536); q.imageSmoothingQuality = "high"; q.drawImage(p, 0, 0, 1536, 1536); q.drawImage(w, o, o, c, c, 1546, 10, 492, 492); two = await toBlob(z, "image/jpeg"); }
  return { hand: await toBlob(one, "image/jpeg"), wear: two };
}
// Nắn cẳng tay AI cho cổ tay về đúng chỗ cổ tay thật, khuỷu tay đứng yên
async function meetWrist(res, plan) {
  const J = plan.touch.some((t) => t.old) ? await bodyJoints(res) : null; if (!J) return;
  for (const t of plan.touch) { if (!t.old) continue; const a = t.old[0], c = t.old[9], b = t.b[0], D = [b[0] - a[0], b[1] - a[1]], d = t.s, len = Math.hypot(...D); if (len < d * 0.05 || len > d * 1.3) continue;
    const near = [15, 16].map((i) => Math.hypot(J[i].x - a[0], J[i].y - a[1])), q = near[0] < near[1] ? J[13] : J[14], ax = a[0] - q.x, ay = a[1] - q.y, L2 = ax * ax + ay * ay; if (L2 < d * d) continue;
    const top = 1.7 * d + len, xs = [a[0], c[0], q.x, b[0]], ys = [a[1], c[1], q.y, b[1]], X = Math.max(0, Math.floor(Math.min(...xs) - top)), Y = Math.max(0, Math.floor(Math.min(...ys) - top)), W = Math.min(res.width, Math.ceil(Math.max(...xs) + top)) - X, H = Math.min(res.height, Math.ceil(Math.max(...ys) + top)) - Y;
    const g = ctx(res), src = g.getImageData(X, Y, W, H), S = src.data, out = g.createImageData(W, H), O = out.data, ease = (v) => v * v * (3 - 2 * v), seg = (x, y, p, r) => { const ux = r[0] - p[0], uy = r[1] - p[1], k = sat(((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy || 1)); return Math.hypot(x - p[0] - k * ux, y - p[1] - k * uy); };
    const w = (x, y) => { const s = sat(((x - q.x) * ax + (y - q.y) * ay) / L2); if (!s) return 0; const r = Math.min(seg(x, y, [q.x, q.y], a), seg(x, y, a, c)); return ease(s) * (1 - ease(sat((r / d - 0.55) / 1.15))); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = 4 * (y * W + x); let k = w(x + X, y + Y); if (k > 0) k = w(x + X - k * D[0], y + Y - k * D[1]); if (k > 0) k = w(x + X - k * D[0], y + Y - k * D[1]); const u = Math.min(W - 1.001, Math.max(0, x - k * D[0])), v = Math.min(H - 1.001, Math.max(0, y - k * D[1])), u0 = u | 0, v0 = v | 0, fu = u - u0, fv = v - v0, j = 4 * (v0 * W + u0); if (!k) { O[i] = S[i]; O[i + 1] = S[i + 1]; O[i + 2] = S[i + 2]; O[i + 3] = 255; continue; } for (let e = 0; e < 3; e++) O[i + e] = (S[j + e] * (1 - fu) + S[j + 4 + e] * fu) * (1 - fv) + (S[j + 4 * W + e] * (1 - fu) + S[j + 4 * W + 4 + e] * fu) * fv; O[i + 3] = 255; }
    g.putImageData(out, X, Y); t.old = t.old.map((p) => [p[0] + D[0], p[1] + D[1]]); console.log("nắn cổ tay", Math.round(len), "px"); }
}
// Xóa phần ngón AI thò ra ngoài bàn tay thật vừa dán, không thì thừa ngón và nhẫn
async function wipeHands(res, plan, put) {
  for (const t of plan.touch) { if (!t.old) continue; const l = [...t.old, ...t.b], xs = l.map((p) => p[0]), ys = l.map((p) => p[1]), e = t.s * 0.8, X = Math.max(0, Math.floor(Math.min(...xs) - e)), Y = Math.max(0, Math.floor(Math.min(...ys) - e)), W = Math.min(res.width, Math.ceil(Math.max(...xs) + e)) - X, H = Math.min(res.height, Math.ceil(Math.max(...ys) + e)) - Y, k = Math.min(1, 900 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), n = w * h, z = make(w, h); ctx(z).drawImage(res, X, Y, W, H, 0, 0, w, h);
    const ink = (p, wide, all) => { const m = make(w, h), g = ctx(m), at = (i) => [(p[i][0] - X) * k, (p[i][1] - Y) * k]; g.lineCap = g.lineJoin = "round"; g.lineWidth = t.s * k * wide; for (const c of [[2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) { g.beginPath(); c.forEach((i, j) => g[j ? "lineTo" : "moveTo"](...at(i))); g.stroke(); } if (all) { g.beginPath(); [0, 1, 5, 9, 13, 17].forEach((i, j) => g[j ? "lineTo" : "moveTo"](...at(i))); g.closePath(); g.fill(); g.lineWidth *= 0.5; g.stroke(); } return alphaOf(m); };
    const palm = (p) => { const m = make(w, h), g = ctx(m); g.beginPath(); [0, 1, 5, 9, 13, 17].forEach((i, j) => g[j ? "lineTo" : "moveTo"]((p[i][0] - X) * k, (p[i][1] - Y) * k)); g.closePath(); g.fill(); return alphaOf(m); };
    const pm = make(w, h); ctx(pm).drawImage(put, (X / res.width) * put.width, (Y / res.height) * put.height, (W / res.width) * put.width, (H / res.height) * put.height, 0, 0, w, h);
    const old = ink(t.old, 0.4), po = palm(t.old), pn = palm(t.b), neu = ink(t.b, 0.3, true), on = alphaOf(pm), d = pixels(z), F = await maskArr(z, "face", w, h);
    const hole = Float32Array.from(old, (v, i) => (v > 100 && po[i] < 100 && pn[i] < 100 && on[i] < 90 && !F[i] ? 1 : 0)), wide = floatBlur(hole, w, h, 0.004), free = Float32Array.from(hole, (v, i) => (wide[i] > 0.05 || on[i] > 20 || neu[i] > 60 || po[i] > 60 || F[i] ? 0 : 1));
    const from = new Int32Array(n).fill(-1), run = []; for (let i = 0; i < n; i++) if (free[i]) { from[i] = i; run.push(i); }
    for (let q = 0; q < run.length; q++) { const i = run[q], x = i % w, y = (i / w) | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X1 = x + u, Y1 = y + v, j = Y1 * w + X1; if (X1 < 0 || Y1 < 0 || X1 >= w || Y1 >= h || from[j] >= 0) continue; from[j] = from[i]; run.push(j); } }
    const fill = new Float32Array(n * 3); for (let q = 0; q < 3; q++) { const l = floatBlur(Float32Array.from(from, (j) => (j < 0 ? 0 : d[4 * j + q])), w, h, 0.006); for (let i = 0; i < n; i++) fill[3 * i + q] = l[i]; }
    const P = make(w, h), im = ctx(P).createImageData(w, h); for (let i = 0; i < n; i++) if (wide[i] > 0.02) im.data.set([fill[3 * i], fill[3 * i + 1], fill[3 * i + 2], 255 * sat(wide[i] * 1.6) * (1 - on[i] / 255)], 4 * i); ctx(P).putImageData(im, 0, 0); const g = ctx(res); g.imageSmoothingQuality = "high"; g.drawImage(P, X, Y, W, H); }
}
async function headOne(res, orig, plan, wear, noHand) {
  const first = !plan.wiped; plan.wiped = true; if (first) try { await meetWrist(res, plan); } catch (e) { console.warn(e); }
  const W = res.width, H = res.height, k = 1200 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), { T, touch } = plan, at = (t) => t.map((v) => v * k);
  const pic = make(W, H), pg = ctx(pic); pg.imageSmoothingQuality = "high"; pg.setTransform(...T.t); pg.drawImage(orig, 0, 0); pg.setTransform(1, 0, 0, 1, 0, 0);
  const zone = (seg, t) => { const z = make(w, h), g = ctx(z); g.setTransform(...at(t)); g.drawImage(seg, 0, 0, orig.width, orig.height); return alphaOf(z); }, hr = zone(plan.hair, T.t), fc = zone(plan.face, T.t), s1 = 640 / Math.max(W, H), lw = Math.round(W * s1), lh = Math.round(H * s1), R = await layersOf(res, lw, lh), up = (a) => alphaOf(stretch(maskPic(Float32Array.from(a), lw, lh, 0), w, h));
  const inR = up(R.H.map((v, i) => (v || R.F[i] ? 1 : 0))), gear = floatBlur(Float32Array.from(up(wear || R.X), (v) => (v > 127 ? 1 : 0)), w, h, 0.0035), fist = make(w, h);
  for (const t of noHand ? [] : touch) {
    const xs = t.b.map((p) => p[0]), ys = t.b.map((p) => p[1]), m = t.s * 0.5, box = [Math.max(0, Math.floor(Math.min(...xs) - m)), Math.max(0, Math.floor(Math.min(...ys) - m)), Math.min(W, Math.ceil(Math.max(...xs) + m)), Math.min(H, Math.ceil(Math.max(...ys) + m))], r1 = Math.hypot(t.b[0][0] - t.tip[0], t.b[0][1] - t.tip[1]);
    const only = make(orig.width, orig.height), g = ctx(only); const so = Math.hypot(t.a[0][0] - t.a[9][0], t.a[0][1] - t.a[9][1]); const bones = (wide) => { g.lineWidth = so * wide; g.lineCap = g.lineJoin = "round"; for (const c of [[2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) { g.beginPath(); c.forEach((i, j) => g[j ? "lineTo" : "moveTo"](...t.a[i])); g.stroke(); } };
    // Mặt nạ da của máy quá thô, hay ăn lẹm ngón tay nằm trước tóc. Cắt tay chính xác trước, không cắt được mới dùng mặt nạ da
    if (t.cut === undefined) t.cut = await cutHand(orig, t.a).catch(() => null); const R = t.cut; if (R) bones(0.15); else drawHand(g, t.a, so * 0.42); g.globalCompositeOperation = "destination-in"; g.drawImage(plan.skin, 0, 0, orig.width, orig.height); g.globalCompositeOperation = "source-over";
    if (R) { const m = make(R.w, R.h), q = ctx(m); drawHand(q, t.a.map((v) => [(v[0] - R.X) * R.k, (v[1] - R.Y) * R.k]), so * R.k * 0.42); q.globalCompositeOperation = "source-in"; q.drawImage(maskPic(R.a, R.w, R.h, 0), 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(m, R.X, R.Y, R.W, R.H); } bones(0.1);
    pg.drawImage(bendTwo(orig, T.t, t.T.t, t.tip, r1 * 0.25, r1, box), box[0], box[1]); const hm = bendTwo(only, T.t, t.T.t, t.tip, r1 * 0.25, r1, box); ctx(fist).drawImage(hm, box[0] * k, box[1] * k, (box[2] - box[0]) * k, (box[3] - box[1]) * k); only.width = 1;
  }
  const fr = floatBlur(Float32Array.from(alphaOf(fist), (v) => (v > 127 ? 1 : 0)), w, h, 0.003).map((v) => (v > 0.42 ? 1 : 0)), fa = floatBlur(fr, w, h, 0.0025).map((v) => (v > 0.7 ? 255 : 0)), core = Float32Array.from(hr, (v, i) => (fa[i] > 127 || fc[i] > 127 || (v > 127 && inR[i] > 127) ? 1 : 0)), soft = floatBlur(core, w, h, 0.0028).map((v, i) => sat((v - 0.55) * 3) * (fa[i] > 127 ? 1 : 1 - sat((gear[i] - 0.05) * 3)));
  const put = maskPic(soft, w, h, 0); await mergeZone(res, pic, put, { mode: "replace", light: 0.8, strength: 1 }); pic.width = 1; if (first) try { await wipeHands(res, plan, put); } catch (e) { console.warn(e); } return true;
}
const CLOSEASK = (list) => "Ảnh đầu tiên là ảnh cận của người mẫu thật, chỉ có PHỤ KIỆN đang đeo lệch, méo, kém nét. Giữ y nguyên từng nét mặt, biểu cảm, da, tóc, ngón tay, nhẫn, áo, phông, ánh sáng, khung hình và vị trí. CHỈ LÀM LẠI PHỤ KIỆN cho đúng mẫu và đeo khớp cơ thể thật:\n- Tai nghe chụp đầu (nếu có): vòng đầu ôm sát đỉnh tóc, cân hai bên theo đúng độ nghiêng của đầu, tay vòng nối thẳng vào hai chụp, chụp tai úp trọn lên tai, tóc bị ép nhẹ tự nhiên quanh vòng và chụp. Không hở, không lơ lửng, không méo.\n- Vòng cổ, dây chuyền: từng mắt xích liền mạch, ôm theo cổ và ngực, mặt dây ở ảnh đầu tiên có thể đang gãy, méo hoặc cụt: bỏ hình méo đó, vẽ lại mặt dây nguyên vẹn, cân đối, đúng y mẫu phóng to.\n- Đồng hồ, vòng tay (nếu có): ôm tròn cổ tay, đúng phối cảnh, đúng kiểu mặt và dây.\n- Số dây chuyền đúng bằng trong ảnh mẫu. Dây mảnh mờ thừa, mặt dây mờ còn sót thì xóa sạch.\n- Bàn tay: đúng năm ngón, nhẫn chỉ giữ những chiếc đang đeo trọn trên ngón, xóa ngón mờ, mảnh nhẫn thừa và vết nhòe quanh tay.\nMẫu phụ kiện: ảnh thứ hai phóng to từng món (nếu có ô ảnh chụp ở góc trên bên phải thì đó là đồng hồ thật, lấy đúng màu dây, kiểu dây, không đổi màu theo quần áo), ảnh thứ ba là ảnh chuẩn cho thấy cách đeo, mặt trong đó làm mờ có chủ ý. Lấy đúng hình dáng, màu, chất liệu từ hai ảnh này. Không thêm món mới, không thêm lại món đã mất ở ngoài khung. Ảnh chụp thật, nét căng, thấy rõ chất liệu." + (list || "");
const HANDTOO = (on, watch) => "\n\nLÀM LẠI CẢ BÀN TAY ĐANG CHẠM MẶT. Ảnh cuối cùng là ẢNH CHỤP THẬT của người này khi mặc áo cũ, là chuẩn về bàn tay: đúng số ngón đang thấy, đúng độ cong, khớp, móng, nếp da và nhẫn, đúng vị trí. Không thêm ngón nào phía sau, ngón bị che thì vẫn che. Bàn tay trong ảnh đầu tiên vừa ghép vào nên còn vết: xóa ngón mờ, viền đôi, vệt xám ở gốc bàn tay, mảng loang quanh ngón, vẽ lại tóc, da cổ, ngực, phông sạch ở đó. Gốc bàn tay, cổ tay, cẳng tay nối liền tự nhiên tới khuỷu, da cùng màu cùng ánh sáng, khuỷu tay và cánh tay giữ nguyên chỗ. Không lấy áo cũ, dây chuyền cũ hay nền cũ của ảnh chụp thật." + (on ? "\nCổ tay đang quấn một DẢI MÀU XANH LÁ đánh dấu chỗ đeo: THAY HẲN bằng chiếc ĐỒNG HỒ ĐEO TAY trong ảnh phụ kiện. Bắt buộc thấy đồng hồ, không còn chút xanh lá nào. Mặt đồng hồ ở phía mu bàn tay, dây trơn là một vòng kín ôm sát cổ tay, không đầu dây chìa ra, cỡ vừa cổ tay nữ." : watch ? "\nCổ tay này để TRẦN, không đồng hồ, không vòng." : "");
// Cho AI đeo lại phụ kiện trên ảnh cận của đầu thật: nét hơn và khớp đúng đầu
async function closeWear(res, plan, flat, near, o, signal) {
  const W = res.width, H = res.height, f = { h: plan.FO.h * Math.hypot(plan.T.t[0], plan.T.t[1]) }, c = plan.T.go([plan.FO.x, plan.FO.y]), S = Math.min(W, H, Math.round(f.h * 3.2)), X = Math.round(Math.max(0, Math.min(W - S, c[0] - S / 2))), Y = Math.round(Math.max(0, Math.min(H - S, c[1] - f.h * 1.3)));
  const cut = make(S, S); ctx(cut).drawImage(res, X, Y, S, S, 0, 0, S, S); const E = o.hand, sent = make(S, S); ctx(sent).drawImage(cut, 0, 0); let marked = false;
  if (E?.watch) { const J = await bodyJoints(res), HR = [...plan.touch.map((v) => v.b), ...(await handPts(res)).filter((h) => !plan.touch.some((v) => gapOf(v.b[9], h[9]) < palmOf(h) * 0.5))]; for (const t of plan.touch) { const at = (p) => [p[0] - X, p[1] - Y], w = t.b[0], el = J && (Math.hypot(J[15].x - w[0], J[15].y - w[1]) < Math.hypot(J[16].x - w[0], J[16].y - w[1]) ? J[13] : J[14]), e = el && at([el.x, el.y]); const B = await bareWrist(sent, at(w), at(t.b[9]), e); if (E.on.includes(t) && !B.sleeve && !wristHid(t.b, HR, J) && !wristHid(t.a, await handsOf(E.orig), await jointsOf(E.orig))) marked = (await markWrist(sent, at(w), at(t.b[9]), B.el ? [(B.el[0] * S) / 512, (B.el[1] * S) / 512] : e)) || marked; } }
  let real = null; if (E) { const r = make(S, S), g = ctx(r), t = plan.touch[0].T.t; g.imageSmoothingQuality = "high"; g.setTransform(t[0], t[1], t[2], t[3], t[4] - X, t[5] - Y); g.drawImage(E.orig, 0, 0); real = await toBlob(limit(r, 1536), "image/jpeg"); r.width = 1; }
  const got = asCanvas(await paintAI(sent, { model: o.model, grade: o.grade, res: 2048, prompt: CLOSEASK(E ? HANDTOO(marked, E.watch) : ""), samples: [flat, near, real].filter(Boolean), rules: "", free: true, raw: true }, signal));
  const one = async (im) => { const s = limit(im, 1400), F = (await meshAll(s)).filter((v) => v.h > s.height * 0.1)[0]; return F && F.pts.map((p) => [(p[0] * S) / s.width, (p[1] * S) / s.height]); }, A = await one(got), B = await one(cut); if (!A || !B || (marked && greenLeft(got) > 25)) return null;
  const t = fitSim(RIGID.map((i) => A[i]), RIGID.map((i) => B[i])), turn = Math.hypot(t.t[0], t.t[1]); if (t.err > (f.h * 0.05) || Math.abs(turn - 1) > 0.12) return null;
  const m = 640, z = make(S, S), g = ctx(z); g.drawImage(cut, 0, 0); g.imageSmoothingQuality = "high"; g.setTransform(...t.t); g.drawImage(got, 0, 0, S, S); g.setTransform(1, 0, 0, 1, 0, 0);
  const LN = await layersOf(z, m, m), LO = await layersOf(cut, m, m), okay = (() => { const z = new Float32Array(m * m), cx = ((c[0] - X) / S) * m, cy = ((c[1] - Y) / S) * m, fw = (f.h / S) * m; for (let i = 0; i < m * m; i++) z[i] = LN.X[i] || LO.X[i] || LN.H[i] || LO.H[i] || LN.F[i] || (E && (LN.S[i] || LO.S[i])) || (Math.abs((i % m) - cx) < fw * 0.8 && i / m > cy) ? 1 : 0; return floatBlur(z, m, m, 0.018); })(), wear = floatBlur(Float32Array.from(LN.C, (v, i) => (v || LO.C[i] ? 1 : 0)), m, m, 0.004), a = new Float32Array(m * m); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const e = Math.min(x + (X ? 0 : m), y + (Y ? 0 : m), (X + S < W ? 0 : m) + m - 1 - x, (Y + S < H ? 0 : m) + m - 1 - y) / m; a[y * m + x] = sat((e - 0.01) / 0.07) * (1 - sat((wear[y * m + x] - 0.1) * 2)) * sat((okay[y * m + x] - 0.12) * 3); }
  let hand = !!E; if (E) { const H = await keypoints(z, true); for (const v of plan.touch) { const d = Math.hypot(v.b[0][0] - v.b[9][0], v.b[0][1] - v.b[9][1]), off = Math.min(9, ...H.map((l) => l.reduce((t, q, i) => t + Math.hypot(q.x * S + X - v.b[i][0], q.y * S + Y - v.b[i][1]), 0) / 21 / d)); console.log("tay chạm mặt lệch", off); if (off > 0.35) hand = false; }
    // Đeo thiếu hoặc thừa đồng hồ thì để bước làm tay riêng xử lý lại
    if (hand && marked) { const J = await bodyJoints(res); for (const v of E.on) { const at = (p) => [p[0] - X, p[1] - Y], w = v.b[0], el = J && at(gapOf([J[15].x, J[15].y], w) < gapOf([J[16].x, J[16].y], w) ? [J[13].x, J[13].y] : [J[14].x, J[14].y]), Q = await wristBands(z, at(w), at(v.b[9]), el); console.log("đồng hồ tay chạm mặt", Q.bands.length); if (!Q.sleeve && Q.bands.length !== 1) hand = false; } } }
  g.globalCompositeOperation = "destination-in"; g.drawImage(maskPic(a, m, m, 0), 0, 0, S, S); ctx(res).drawImage(z, X, Y); return { X, Y, S, hand, worn: hand && marked };
}
// Bóng đổ đo ngay trên ảnh chuẩn: hình người dời đi bao xa, đậm bao nhiêu. So với phông trống cùng vân nên số đo sạch
async function shadowOf(master, plate) {
  const W = master.width, H = master.height, k = 300 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), s = asCanvas(limit(master, 1600)), F = (await meshAll(s)).filter((v) => v.h > s.height * 0.03); if (F.length !== 1) return null;
  const e = (w / s.width), fh = F[0].h * e, cx = F[0].x * e, cy = F[0].y * e, who = Float32Array.from(alphaOf(await segment(master, "person"), w, h), (v) => (v > 60 ? 1 : 0)), fat = floatBlur(who, w, h, 0.008), a = pixels(stretch(master, w, h)), b = pixels(stretch(plate, w, h)), lum = (d, i) => lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]), bg = [], q = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) if (fat[i] < 0.03 && lum(b, i) > 6) { q[i] = lum(a, i) / lum(b, i); bg.push(i); } if (bg.length < 200) return null;
  const mid = bg.map((i) => q[i]).sort((x, y) => x - y)[Math.floor(bg.length * 0.6)], D = q.map((v) => Math.max(0, Math.min(1, 1 - v / mid)));
  const score = (dx, dy, z) => { let n = 0, m = 0, p = 0, r = 0, t = 0; for (const i of bg) { const x = i % w, y = (i / w) | 0, u = Math.round((x - dx - cx) / z + cx), v = Math.min(h - 1, Math.round((y - dy - cy) / z + cy)), on = u >= 0 && u < w && v >= 0 && who[v * w + u] ? 1 : 0, d = D[i]; n++; m += on; p += d; r += on * d; t += d * d; } const c = (r - (m * p) / n) / Math.sqrt(Math.max(1e-6, (m - (m * m) / n) * (t - (p * p) / n))); return m > n * 0.004 ? c : -1; };
  let best = { c: -1 }; for (const z of [1, 1.06, 1.12]) for (let x = -1.2; x <= 1.21; x += 0.12) for (let y = -0.4; y <= 1.01; y += 0.12) { const c = score(x * fh, y * fh, z); if (c > best.c) best = { c, x, y, z }; }
  for (let st = 0.06; st > 0.01; st /= 2) for (let n = 0; n < 2; n++) for (const [x, y, z] of [[st, 0, 0], [-st, 0, 0], [0, st, 0], [0, -st, 0], [0, 0, st / 3], [0, 0, -st / 3]]) { const v = { x: best.x + x, y: best.y + y, z: best.z + z }, c = score(v.x * fh, v.y * fh, v.z); if (c > best.c) best = { c, ...v }; }
  const inside = bg.filter((i) => { const x = i % w, y = (i / w) | 0, u = Math.round((x - best.x * fh - cx) / best.z + cx), v = Math.min(h - 1, Math.round((y - best.y * fh - cy) / best.z + cy)); return u >= 0 && u < w && v >= 0 && who[v * w + u]; }).map((i) => D[i]).sort((a, b) => a - b), deep = inside.length ? inside[Math.floor(inside.length * 0.55)] : 0;
  return { ...best, deep: best.c > 0.3 && deep > 0.07 ? deep : 0, fh: F[0].h / s.height };
}
// Phông trống của ảnh chuẩn trải kín khung, phần ảnh chuẩn bị dải mờ thì soi gương vân phông
function wholePlate(plate, w, full, top, h) {
  const z = make(w, full), g = ctx(z); g.imageSmoothingQuality = "high"; g.drawImage(plate, 0, top, w, h);
  for (const [n, at, y] of [[top, 0, 2 * top], [full - top - h, top + h, 2 * (top + h)]]) if (n > 0) { g.save(); g.beginPath(); g.rect(0, at, w, n); g.clip(); g.translate(0, y); g.scale(1, -1); g.drawImage(plate, 0, top, w, h); g.restore(); }
  return z;
}
// Trải tấm phông chung của cả bộ rồi đổ bóng theo dáng mới
async function layPlate(res, plate, shade, face) {
  const W = res.width, H = res.height, k = 800 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), z0 = Math.max(W / plate.width, H / plate.height), base = make(W, H), g = ctx(base); g.imageSmoothingQuality = "high"; g.drawImage(plate, (W - plate.width * z0) / 2, (H - plate.height * z0) / 2, plate.width * z0, plate.height * z0);
  const pm = await segment(res, "person"), pa = alphaOf(pm, w, h), who = Float32Array.from(pa, (v) => (v > 90 ? 1 : 0));
  if (shade?.deep) {
    const fh = face.h * k, cx = face.x * k, cy = face.y * k, on = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.round((x - shade.x * fh - cx) / shade.z + cx), v = Math.min(h - 1, Math.round((y - shade.y * fh - cy) / shade.z + cy)); if (u >= 0 && u < w && v >= 0) on[y * w + x] = who[v * w + u]; }
    const s1 = floatBlur(on, w, h, 0.007), s2 = floatBlur(on, w, h, 0.02), map = make(w, h), im = ctx(map).createImageData(w, h); for (let i = 0; i < w * h; i++) { const c = 255 * (1 - shade.deep * (0.65 * s1[i] + 0.35 * s2[i])); im.data.set([c, c, c, 255], 4 * i); } ctx(map).putImageData(im, 0, 0); g.globalCompositeOperation = "multiply"; g.drawImage(map, 0, 0, W, H); g.globalCompositeOperation = "source-over";
  }
  const m = await fineWho(res, pm, matteBox(W, H), alphaOf(pm, 640 * Math.min(1, W / H) | 0, 640 * Math.min(1, H / W) | 0), 640 * Math.min(1, W / H) | 0, 640 * Math.min(1, H / W) | 0), up = make(W, H), u = ctx(up); u.drawImage(res, 0, 0); u.globalCompositeOperation = "destination-in"; u.imageSmoothingQuality = "high"; u.drawImage(m, 0, 0, W, H); g.drawImage(up, 0, 0); ctx(res).drawImage(base, 0, 0); base.width = up.width = 1; return true;
}
// ---- Đo tỉ lệ cơ thể theo khớp người, không theo viền quần áo ----
const BONES = [["vai", 11, 12], ["bắp tay trái", 11, 13], ["bắp tay phải", 12, 14], ["cẳng tay trái", 13, 15], ["cẳng tay phải", 14, 16], ["thân trái", 11, 23], ["thân phải", 12, 24], ["đùi trái", 23, 25], ["đùi phải", 24, 26], ["ống chân trái", 25, 27], ["ống chân phải", 26, 28]];
// Đo ba lần ở ba cỡ ảnh rồi lấy giữa cho đỡ rung
async function bodyJoints(im) {
  const runs = []; for (const s of [1280, 1000, 800]) { const c = asCanvas(limit(asCanvas(im), s)), L = await soi("pose", c); if (L.length) runs.push(L.sort((a, b) => Math.hypot(b[11].x - b[12].x, b[11].y - b[12].y) - Math.hypot(a[11].x - a[12].x, a[11].y - a[12].y))[0].map((p) => ({ x: p.x * im.width, y: p.y * im.height, v: p.visibility ?? 1, in: p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.985 }))); }
  // Ảnh nhiễu hạt, đen trắng hay mờ: thu nhỏ thêm cho hạt nhiễu tan đi rồi đo lại
  for (const s of [640, 520, 420]) { if (runs.length > 1) break; const c = asCanvas(limit(asCanvas(im), s)), L = await soi("pose", c); if (L.length) runs.push(L.sort((a, b) => Math.hypot(b[11].x - b[12].x, b[11].y - b[12].y) - Math.hypot(a[11].x - a[12].x, a[11].y - a[12].y))[0].map((p) => ({ x: p.x * im.width, y: p.y * im.height, v: p.visibility ?? 1, in: p.x > 0.01 && p.x < 0.99 && p.y > 0.01 && p.y < 0.985 }))); }
  if (runs.length < 2) return null; const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  return runs[0].map((_, i) => { const l = runs.map((r) => r[i]), x = mid(l.map((p) => p.x)), y = mid(l.map((p) => p.y)); return { x, y, v: mid(l.map((p) => p.v)), in: l.every((p) => p.in), ok: l.every((p) => p.v > 0.5 && p.in), shake: Math.max(...l.map((p) => Math.hypot(p.x - x, p.y - y))) }; });
}
// Tỉ lệ từng đoạn xương so với đầu: 1 là khớp ảnh gốc. A là ảnh gốc, B là ảnh AI
async function bodyScale(pic, src) {
  const face = async (im) => { const s = asCanvas(limit(asCanvas(im), 1600)), F = (await meshAll(s)).filter((f) => f.h > s.height * 0.02), k = im.width / s.width; return F.length === 1 ? { h: F[0].h * k, pts: RIGID.map((i) => F[0].pts[i].map((v) => v * k)) } : null; };
  const fa = await face(src), fb = await face(pic); if (!fa || !fb) return null; const A = await bodyJoints(src), B = await bodyJoints(pic); if (!A || !B) return null;
  const T = fitSim(fa.pts, fb.pts), s = Math.hypot(T.t[0], T.t[1]), bones = [];
  for (const [name, i, j] of BONES) { if (![A[i], A[j], B[i], B[j]].every((p) => p.ok)) continue; const a = Math.hypot(A[i].x - A[j].x, A[i].y - A[j].y) * s, b = Math.hypot(B[i].x - B[j].x, B[i].y - B[j].y); if (a < fb.h * 0.35) continue; bones.push({ name, r: b / a, sure: Math.max(A[i].shake * s, A[j].shake * s, B[i].shake, B[j].shake) / a }); }
  const joints = [11, 12, 13, 14, 15, 16, 25, 26].filter((i) => A[i].ok && B[i].ok).map((i) => ({ i, to: T.go([A[i].x, A[i].y]), at: [B[i].x, B[i].y] }));
  return { bones, joints, fh: fb.h, T, face: fa.pts.map((p, n) => [T.go(p), fb.pts[n]]) };
}
const bodyWorst = (m) => m ? m.bones.reduce((w, b) => { const d = Math.max(0, Math.abs(b.r - 1) - b.sure); return d > w.d ? { d, b } : w; }, { d: 0, b: null }) : { d: 0, b: null };
// Nắn vai, tay, hông của ảnh AI về đúng tỉ lệ ảnh gốc, gương mặt đứng yên
async function bodyFix(pic, src, m) {
  const K = [...m.face.map(([a, b]) => [b, b, 1 / m.face.length]), ...m.joints.map((j) => { const far = Math.hypot(j.to[0] - j.at[0], j.to[1] - j.at[1]), soft = j.i > 22 ? 0.6 : 1, d = Math.min(1, (m.fh * 0.45) / (far || 1)) * soft; return [[j.at[0] + (j.to[0] - j.at[0]) * d, j.at[1] + (j.to[1] - j.at[1]) * d], j.at, 1]; })];
  return K.length > m.face.length + 1 ? warpTo(asCanvas(pic), K, m.fh) : pic;
}
const HANDASK = (on, bare) => { const real = on ? "ảnh thứ ba" : "ảnh thứ hai"; return "Ảnh đầu tiên là ảnh cận bàn tay người mẫu vừa được ghép nên còn VẾT GHÉP. " + real[0].toUpperCase() + real.slice(1) + " là BÀN TAY THẬT đó tách riêng trên nền trắng, phóng to, chỉ dùng để xem dáng ngón, nhẫn và nếp da. Kết quả phải là chính ảnh đầu tiên đã làm sạch: đúng khung, đúng áo, đúng phông, đúng màu da của ảnh đầu tiên. Khe hở giữa các ngón phải thấy đúng phông hoặc váy của ảnh đầu tiên, không để trắng, không để màu nền khác." + "\n\nVIỆC 1, LÀM SẠCH BÀN TAY trong ảnh đầu tiên:\n- Từng ngón đúng y ảnh chụp thật: đúng số ngón đang thấy, đúng độ cong, đúng khớp, móng, nếp da và nhẫn. Ngón nào bị che trong ảnh thật thì vẫn che, không vẽ thêm ngón.\n- Xóa mọi ngón mờ, viền đôi, bóng ngón thừa lòi ra sau các ngón. Xóa viền nâu hoặc sáng chạy quanh mép tay, vệt xám tối ở gốc bàn tay và cổ tay, mảng đục nhòe quanh đầu ngón.\n- Gốc bàn tay nối liền cổ tay, da cùng màu, cùng ánh sáng, chuyển mềm. Mép tay gọn nét, phía sau là da, tóc, váy hoặc phông sạch, bóng đổ của tay mềm và đúng hướng.\n- Không lấy tay áo, váy cũ hay nền cũ trong ảnh chụp thật.\n\nVIỆC 2, CỔ TAY: " + (on ? "cổ tay đang quấn một DẢI MÀU XANH LÁ đánh dấu chỗ đeo. THAY HẲN DẢI XANH ĐÓ BẰNG CHIẾC ĐỒNG HỒ ĐEO TAY trong ảnh thứ hai. Ảnh thứ hai có hai nửa: NỬA TRÁI là ảnh chụp cận chiếc đồng hồ thật đang đeo trên cổ tay, là chuẩn tuyệt đối về MÀU DÂY, chất dây, bề rộng dây và khóa; nửa phải (nếu có) là các phụ kiện trên nền trắng, chỉ dùng để xem mặt đồng hồ nếu có đồng hồ ở đó. Không lấy vòng cổ, dây chuyền, mặt thánh giá làm đồng hồ hay vòng tay, không đổi màu dây theo quần áo. Kết quả bắt buộc thấy đồng hồ trên cổ tay, không còn chút xanh lá nào. Đúng hình mặt, viền gọn, dây trơn sạch, đúng độ rộng, đúng màu. Mặt đồng hồ nằm phía mu bàn tay, nghiêng theo góc nhìn của cổ tay. Dây vuông góc với cẳng tay, một vòng kín ôm sát cổ tay tròn, hai bên khuất dần ra sau, không đầu dây chìa ra, không cục khóa lồi, có bóng tiếp xúc nhẹ. Cỡ vừa cổ tay nữ. Cả cánh tay chỉ có MỘT chiếc đồng hồ này: phía dưới nó cẳng tay trần, hai mép thẳng mượt liền tới khuỷu, xóa mọi mảnh dây, mặt đồng hồ cũ, vệt kéo và chỗ gãy khấc còn sót." : bare ? "để TRẦN, không đồng hồ, không vòng. Da cổ tay và cẳng tay liền mạch, không vệt kéo, không loang." : "giữ như đang có, da liền mạch.") + "\n\nPhần còn lại giữ y nguyên: khung hình, vị trí, cỡ và hướng của tay, mặt, tóc, dây chuyền, váy áo, phông. Ảnh chụp thật, nét căng, thấy vân da."; };
const jointsKept = new WeakMap(), handsKept = new WeakMap(), jointsOf = (im) => { if (!jointsKept.has(im)) jointsKept.set(im, bodyJoints(im).catch((e) => { jointsKept.delete(im); throw e; })); return jointsKept.get(im); };
const gapOf = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), palmOf = (h) => Math.max(gapOf(h[0], h[9]), gapOf(h[5], h[17]) * 1.1) || 1;
// Một bàn tay có thể bị đếm hai lần ở hai ô quét
function oneEach(l) { const out = []; for (const h of l) if (!out.some((o) => { const m = Math.min(palmOf(o), palmOf(h)); return h.reduce((t, p, i) => t + gapOf(p, o[i]), 0) / 21 < m * 0.5 || (gapOf(o[9], h[9]) < m * 0.32 && gapOf(o[0], h[0]) < m * 0.6); })) out.push(h); return out; }
const handPts = async (im) => oneEach((await keypoints(im, true)).map((l) => l.map((p) => [p.x * im.width, p.y * im.height])));
// Tìm bàn tay trong một ô vuông của ảnh, xoay ô theo góc rồi đổi điểm về ảnh gốc
// Bàn chân trần hay bị nhận nhầm là bàn tay
const onFoot = (h, J) => { const c = h[9], m = palmOf(h), d = (i) => gapOf(c, [J[i].x, J[i].y]), foot = Math.min(...[27, 28, 29, 30, 31, 32].map((i) => (J[i].v > 0.4 && J[i].in ? d(i) : 1e9))); return foot < m * 1.6 && foot < Math.min(d(15), d(16)); };
async function handsIn(im, [cx, cy], side, turn, soft) {
  const n = 448, z = make(n, n), g = ctx(z), k = n / side, c = Math.cos(turn), s = Math.sin(turn); g.fillStyle = "#808080"; g.fillRect(0, 0, n, n); if (soft) g.filter = "blur(1.6px) contrast(1.15)"; g.imageSmoothingQuality = "high"; g.setTransform(c * k, s * k, -s * k, c * k, n / 2 - k * (c * cx - s * cy), n / 2 - k * (s * cx + c * cy)); g.drawImage(im, 0, 0);
  return (await soi("hand", z)).map((l) => l.map((p) => { const x = (p.x * n - n / 2) / k, y = (p.y * n - n / 2) / k; return [cx + c * x + s * y, cy - s * x + c * y]; }));
}
// Cổ tay thấy rõ mà chưa nhận ra bàn tay thì phóng to đúng chỗ đó, xoay vài góc nhìn lại
async function lookAgain(im, w, e, unit, had) {
  const len = gapOf(w, e) || 1, u = [(w[0] - e[0]) / len, (w[1] - e[1]) / len], at = [w[0] + u[0] * unit * 0.32, w[1] + u[1] * unit * 0.32], up = -Math.PI / 2 - Math.atan2(u[1], u[0]); let best = null;
  for (const size of [1.7, 1.15]) { for (const [t, soft] of [[up, 0], [up + 0.8, 0], [up - 0.8, 0], [0, 0], [up, 1]]) for (const h of await handsIn(im, at, unit * size, t, soft)) { const m = palmOf(h), d = gapOf(h[0], w) / m; if (m < unit * 0.16 || m > unit * 0.85 || d > 0.85 || had.some((o) => gapOf(o[9], h[9]) < Math.min(m, palmOf(o)) * 0.5)) continue; if (!best || d < best.d) best = { d, h }; } if (best) break; }
  // Tay cầm đồ hay bị che một phần: lấy cổ tay làm tâm, nhìn rộng hơn và xoay đủ vòng
  if (!best) for (const size of [2.2, 1.6]) { for (let q = 0; q < 8; q++) for (const h of await handsIn(im, w, unit * size, (q * Math.PI) / 4, 0)) { const m = palmOf(h), d = gapOf(h[0], w) / m; if (m < unit * 0.18 || m > unit * 0.7 || d > 0.6 || had.some((o) => gapOf(o[9], h[9]) < Math.min(m, palmOf(o)) * 0.5)) continue; if (!best || d < best.d) best = { d, h }; } if (best) break; }
  return best?.h || null;
}
// Bàn tay của ảnh gốc: mỗi cổ tay trên khung xương chỉ nhận một bàn tay, chỗ nhận nhầm (mắt, tai, hoa) thì bỏ. h.side là tay trái hay phải của người mẫu
async function handsOf(im) {
  if (!handsKept.has(im)) handsKept.set(im, findHands(im, jointsOf).catch((e) => { handsKept.delete(im); throw e; }));
  return handsKept.get(im);
}
// Tay trong ảnh AI vẽ (ảnh còn thay đổi nên không nhớ lại). Tay thật nào chưa thấy bản AI thì tìm thẳng quanh chỗ tay thật, so dáng rồi mới nhận
async function handsDrawn(im, orig, A) {
  const l = await handPts(im), sx = im.width / orig.width, sy = im.height / orig.height;
  for (const a of A) { const at = [a[9][0] * sx, a[9][1] * sy], m = palmOf(a) * sx, like = (b) => (gapOf(at, b[9]) < palmOf(b) * 3 ? fitSim(a, b).err / palmOf(b) : 9); if (l.some((b) => like(b) < 0.3 && gapOf(at, b[9]) < m * 1.5)) continue;
    const up = Math.atan2(a[9][1] - a[0][1], a[9][0] - a[0][0]), turn = -Math.PI / 2 - up; let best = null; for (const size of [4.4, 3.2, 6]) { for (const r of [turn, 0, turn + 0.7, turn - 0.7, turn + Math.PI]) for (const h of await handsIn(im, at, m * size, r, 0)) { const e = like(h); if (e < 0.35 && palmOf(h) > m * 0.55 && palmOf(h) < m * 1.8 && (!best || e < best.e)) best = { e, h }; } if (best) break; }
    if (best && !l.some((b) => gapOf(b[9], best.h[9]) < m * 0.3 && like(b) <= best.e)) l.push(best.h); }
  return l;
}
async function findHands(im, bones) {
    const l = oneEach((await keypoints(im, true)).map((h) => h.map((p) => [p.x * im.width, p.y * im.height]))), J = await bones(im), s = limit(im, 1600), z = im.width / s.width, F = (await meshAll(s)).filter((f) => f.h > s.height * 0.03).sort((a, b) => b.h - a.h)[0];
    if (!l.length && F) for (const [r, soft] of [[0, 1], [0.8, 0], [-0.8, 0], [0.8, 1], [-0.8, 1]]) { for (const at of [[F.x * z, (F.y + F.h * 0.45) * z], [F.x * z, (F.y + F.h * 1.3) * z]]) l.push(...await handsIn(im, at, F.h * z * 2.6, r, soft)); if (l.length) { l.splice(0, l.length, ...oneEach(l)); break; } }
    // Mọi khớp đều nằm trong mặt thì đó là mắt, mũi bị nhận nhầm
    const real = l.filter((h) => !F || h.some((p) => Math.abs(p[0] - F.x * z) > F.h * z * 0.42 || Math.abs(p[1] - F.y * z) > F.h * z * 0.55)).filter((h) => !J || !onFoot(h, J)); if (!J && real.length > 2) return real.slice(0, 2);
    const bySpot = (out, rest) => { const free = ["phải", "trái"].filter((v) => !out.some((h) => h.side === v)), mid = F ? F.x * z : im.width / 2; rest = rest.slice(0, free.length).sort((a, b) => a[0][0] - b[0][0]); rest.forEach((h, i) => { h.side = free.length === 1 ? free[0] : rest.length === 2 ? free[i] : h[0][0] < mid ? "phải" : "trái"; out.push(h); }); return out; };
    if (!J) return bySpot([], real);
    const cost = (h, k) => (h ? Math.min(2.2, gapOf(h[0], [J[k].x, J[k].y]) / palmOf(h)) : 2.2), all = [null, ...real]; let best = null;
    for (const a of all) for (const b of all) { if (a && a === b) continue; const c = cost(a, 15) + cost(b, 16); if (!best || c < best.c - 1e-6) best = { c, a, b }; }
    const out = []; for (const [h, k, side] of [[best.a, 15, "trái"], [best.b, 16, "phải"]]) if (h && cost(h, k) < 1.8) { h.side = side; out.push(h); }
    for (const [k, e, side] of [[15, 13, "trái"], [16, 14, "phải"]]) if (J[k].v > 0.5 && J[k].in && !out.some((h) => h.side === side)) { const w = [J[k].x, J[k].y], q = [J[e].x, J[e].y], h = await lookAgain(im, w, q, Math.max(gapOf(w, q), F ? F.h * z * 0.85 : 0, gapOf([J[11].x, J[11].y], [J[12].x, J[12].y]) * 0.5), real); if (h) { h.side = side; h.late = true; out.push(h); real.push(h); } }
    // Bàn tay lẻ chỉ gán cho cổ tay nằm ngoài khung hoặc bị che; cổ tay thấy rõ ở chỗ khác thì đó không phải bàn tay của người này
    return bySpot(out, real.filter((h) => !out.includes(h) && [15, 16].some((k) => (!J[k].in || J[k].v < 0.5 || gapOf(h[0], [J[k].x, J[k].y]) < palmOf(h) * 2.6) && !out.some((o) => o.side === (k === 15 ? "trái" : "phải")))));
}
// Cổ tay có thật sự lộ ra không: bị tay kia đè lên, hoặc khung xương thấy cổ tay ở chỗ khác, thì không đeo đồng hồ lên đó
function wristHid(h, all, J) {
  const w = h[0], m = palmOf(h), ln = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], k = sat(((w[0] - p[0]) * x + (w[1] - p[1]) * y) / (x * x + y * y || 1)); return Math.hypot(w[0] - p[0] - k * x, w[1] - p[1] - k * y); };
  if (all.some((o) => o !== h && gapOf(o[9], h[9]) > m * 0.25 && FINGERS.some((f) => f.slice(1).some((j, i) => ln(o[f[i]], o[j]) < palmOf(o) * 0.4)))) return true;
  /* bàn tay chĩa về máy ảnh: cổ tay nằm khuất sau nắm tay */ if (gapOf(h[5], h[17]) > m * 1.3) return true;
  if (!J) return false; const near = Math.min(...[15, 16].map((i) => gapOf(w, [J[i].x, J[i].y]))); return near > m * 1.1;
}
const armOf = (J, p) => { const d = [15, 16].map((i) => Math.hypot(J[i].x - p[0], J[i].y - p[1])); return d[0] < d[1] ? "trái" : "phải"; };
// Gỡ đồng hồ cũ khỏi ô ảnh: mỗi điểm lấy màu da ngay trên và dưới theo dọc cẳng tay, cổ tay giữ nguyên bề ngang
async function wristBands(z, a, c, el) {
  let w = 512, k = w / z.width, L = await layersOf(z, w, w), d = gapOf(a, c) * k, q0 = el || [2 * a[0] - c[0], 2 * a[1] - c[1]], qd = Math.hypot(q0[0] - a[0], q0[1] - a[1]) || 1, ux = (q0[0] - a[0]) / qd, uy = (q0[1] - a[1]) / qd, x0 = a[0] * k + ux * d * 0.3, y0 = a[1] * k + uy * d * 0.3, skin = await maskArr(z, "skin", w, w), end = el ? Math.max(0.95 * d, Math.min(2.2 * d, qd * k * 0.8)) : 1.3 * d, run = []; let cur = null, seen = 0, off = 0;
  // Khuỷu trên khung xương hay lệch nên trục không nằm giữa cẳng tay. Đo giữa phần da ở nhiều chỗ rồi xoay trục lại cho đúng
  if (el) { const l = []; for (let t = 0.15 * d; t < Math.min(1.5 * d, qd * k * 0.7); t += 2) { const p = (s) => { const x = Math.round(x0 + ux * t - uy * s), y = Math.round(y0 + uy * t + ux * s); return x >= 0 && y >= 0 && x < w && y < w && skin[y * w + x] ? 1 : 0; }; let c = null; for (let s = 0; s < d * 0.55 && c === null; s++) for (const v of [s, -s]) if (p(v) && c === null) c = v; if (c === null) continue; let lo = c, hi = c; while (hi < d * 1.2 && (p(hi + 1) || p(hi + 3))) hi++; while (lo > -d * 1.2 && (p(lo - 1) || p(lo - 3))) lo--; if (hi - lo > d * 0.2 && hi - lo < d * 0.95) l.push([t, (hi + lo) / 2]); }
    if (l.length > 7) { let st = 0, sc = 0, tt = 0, tc = 0; const n = l.length; for (const [t, c] of l) { st += t; sc += c; tt += t * t; tc += t * c; } const g = Math.max(-0.45, Math.min(0.45, (n * tc - st * sc) / (n * tt - st * st || 1))), m = Math.max(-0.3 * d, Math.min(0.3 * d, (sc - g * st) / n)), off = l.reduce((v, [t, c]) => v + Math.abs(c - m - g * t), 0) / n; if (off < d * 0.08 && (Math.abs(g) > 0.06 || Math.abs(m) > d * 0.05)) { const r = Math.hypot(1, g), nx = (ux - uy * g) / r, ny = (uy + ux * g) / r, X0 = x0 - uy * m, Y0 = y0 + ux * m, on = (ax, ay, vx, vy) => { let c = 0, a = 0; for (let t = 0.1 * d; t < Math.min(1.5 * d, qd * k * 0.7); t += 2) { const x = Math.round(ax + vx * t), y = Math.round(ay + vy * t); if (x < 0 || y < 0 || x >= w || y >= w) break; a++; c += skin[y * w + x] ? 1 : 0; } return a ? c / a : 0; }; const O1 = on(x0, y0, ux, uy), O2 = on(X0, Y0, nx, ny); if (O2 > O1 + 0.12) { x0 = X0; y0 = Y0; ux = nx; uy = ny; } } } }
  for (let t = -0.55 * d; t < end; t++) { let n = 0, m = 0; for (let r = -0.14 * d; r <= 0.14 * d; r++) { const x = Math.round(x0 + ux * t - uy * r), y = Math.round(y0 + uy * t + ux * r); if (x < 0 || y < 0 || x >= w || y >= w) continue; m++; if (!skin[y * w + x] || L.X[y * w + x]) n++; } if (!m) break; seen = t; if (n > m * 0.5) { off = 0; cur ? (cur.b = t) : run.push((cur = { a: t, b: t })); } else if (++off > d * 0.05) cur = null; }
  // Dải chạy tới tận khuỷu mà không gặp lại da là tay áo, không phải đồng hồ
  const last = run[run.length - 1], sleeve = last && last.b > seen - d * 0.06 && last.b - last.a > d * 0.45 ? run.pop() : null; // Mép cẳng tay thật thì trơn. Có khấc nhỏ là còn sót mẩu đồng hồ cũ; mép dính vào người hay tay kia thì không xét
  let notch = 0; if (el && !sleeve) for (const q of [1, -1]) { const l = []; for (let t = 0.5 * d; t < Math.min(1.9 * d, qd * k * 0.75); t++) { let e = 0, gap = 0; for (let i = 0; i < d * 0.9 && gap < 3; i += 0.5) { const x = Math.round(x0 + ux * t - uy * i * q), y = Math.round(y0 + uy * t + ux * i * q); if (x < 0 || y < 0 || x >= w || y >= w) break; if (skin[y * w + x]) { e = i; gap = 0; } else gap += 0.5; } l.push(e / d); }
    const n = l.length; if (n < d * 0.5 || l.some((v) => v > 0.75)) continue; let sx = 0, sy = 0, xx = 0, xy = 0; l.forEach((v, i) => { sx += i; sy += v; xx += i * i; xy += i * v; }); const g = (n * xy - sx * sy) / (n * xx - sx * sx), h = (sy - g * sx) / n, r = l.map((v, i) => Math.abs(v - h - g * i)).sort((x, y) => y - x)[Math.floor(n * 0.05)]; if (r < 0.12) notch = Math.max(notch, r); }
  return { el: el && [(x0 + ux * (qd * k - d * 0.3)) / k, (y0 + uy * (qd * k - d * 0.3)) / k], at: [(x0 - ux * d * 0.3) / k, (y0 - uy * d * 0.3) / k], notch, bands: run.filter((r) => r.b - r.a > d * 0.06 && r.b - r.a < d * 1.1), sleeve: !!sleeve && sleeve.a < d * 0.12, from: sleeve ? sleeve.a : 1e9, d, ux, uy, x0, y0 };
}
// Xóa đồng hồ cũ: trong tay thì nối da theo đúng hai mép cẳng tay, ngoài tay chỉ thay phần đồng hồ lòi ra bằng nền ngay cạnh
async function bareWrist(cell, a, c, el) {
  const w = 512, z = stretch(cell, w, w), k = w / cell.width, s2 = (p) => p && [p[0] * k, p[1] * k], B = await wristBands(z, s2(a), s2(c), s2(el)), { d, ux, uy, x0, y0 } = B; if (!B.bands.length) return B;
  const px = pixels(z), skin = await maskArr(z, "skin", w, w), X = (await layersOf(z, w, w)).X, lo = B.bands[0].a - d * 0.2, hi = Math.min(B.from - 1, B.bands[B.bands.length - 1].b + d * 0.16), top = d * 0.62;
  const spot = (t, s) => { const x = Math.round(x0 + ux * t - uy * s), y = Math.round(y0 + uy * t + ux * s); return x < 0 || y < 0 || x >= w || y >= w ? -1 : y * w + x; };
  const wide = (t, q) => { let e = 0; for (let s = 0, gap = 0; s < top && gap < 4; s++) { const j = spot(t, s * q); if (j < 0) break; if (skin[j] && !X[j]) { e = s; gap = 0; } else gap++; } return e; };
  const edge = (t0, step, q) => { const l = []; for (let i = 1; i < d * 0.07 + 2; i++) l.push(wide(t0 + i * step, q)); return l.sort((p, r) => p - r)[l.length >> 1] || 0; };
  const E = [1, -1].map((q) => { const l = [edge(lo, -1, q), edge(hi, 1, q)], ok = l.map((v) => v > d * 0.1); return ok[0] && ok[1] ? l : ok[0] ? [l[0], l[0]] : ok[1] ? [l[1], l[1]] : [d * 0.3, d * 0.3]; });
  const ends = (t0, step, q, e) => { let n = 0, c = 0; for (let i = 1; i < d * 0.07 + 2; i++) for (let s = e + 3; s < e + d * 0.18; s += 2) { const j = spot(t0 + i * step, s * q); if (j < 0) continue; n++; c += skin[j] ? 0 : 1; } return n > 0 && c / n > 0.8; };
  // Bên dính vào ngực hay váy cùng màu da thì không thấy mép, lấy theo bề rộng bên kia
  for (const n of [0, 1]) for (const q of [0, 1]) if (E[q][n] > d * 0.5 && E[1 - q][n] <= d * 0.5 && !ends(n ? hi : lo, n ? 1 : -1, q ? -1 : 1, E[q][n])) E[q][n] = Math.min(E[q][n], E[1 - q][n] * 1.1);
  const tone = [0, 0, 0]; let tn = 0; for (const b of B.bands) for (let t = b.a; t <= b.b; t++) for (let s = -d * 0.1; s <= d * 0.1; s++) { const j = spot(t, s); if (j >= 0 && (X[j] || !skin[j])) { tn++; for (let e = 0; e < 3; e++) tone[e] += px[4 * j + e]; } } for (let e = 0; e < 3; e++) tone[e] /= tn || 1;
  const far = (i, v) => Math.hypot(px[4 * i] - v[0], px[4 * i + 1] - v[1], px[4 * i + 2] - v[2]), at = (j) => [px[4 * j], px[4 * j + 1], px[4 * j + 2]], out = new Uint8ClampedArray(px), hole = new Float32Array(w * w);
  const skinAt = (t0, step, s) => { for (let i = 1; i < d * 0.5; i++) { const j = spot(t0 + i * step, s); if (j < 0) return null; if (skin[j] && !X[j]) return at(j); } return null; };
  for (let i = 0; i < w * w; i++) {
    const x = (i % w) - x0, y = ((i / w) | 0) - y0, t = x * ux + y * uy, s = y * ux - x * uy; if (t <= lo || t >= hi || Math.abs(s) > top * 1.3) continue;
    const e = E[s >= 0 ? 0 : 1], f = (t - lo) / (hi - lo), v = e[0] * (1 - f) + e[1] * f, r = s / v; let to = null;
    if (Math.abs(r) <= 1) { const p = skinAt(lo, -1, r * e[0] * 0.94), q = skinAt(hi, 1, r * e[1] * 0.94); to = p && q ? p.map((n, m) => n * (1 - f) + q[m] * f) : p || q; }
    else if ((!skin[i] || X[i]) && Math.abs(s) - v < d * 0.24) { const o = spot(t, Math.sign(s) * (Math.abs(s) + d * 0.3)), n = o < 0 ? null : at(o); if (n && !X[o] && (X[i] || (far(i, tone) < 48 && far(i, n) > 26) || Math.abs(s) - v < 2)) to = n; }
    if (to) { hole[i] = 1; for (let m = 0; m < 3; m++) out[4 * i + m] = to[m]; }
  }
  const m = make(w, w), g = ctx(m), im = g.createImageData(w, w), so = floatBlur(hole, w, w, 0.003); im.data.set(out); for (let i = 0; i < w * w; i++) im.data[4 * i + 3] = 255 * sat(so[i] * 2.2); g.putImageData(im, 0, 0); const h = ctx(cell); h.imageSmoothingQuality = "high"; h.drawImage(m, 0, 0, cell.width, cell.height); return B;
}
// Quấn dải xanh lá quanh cổ tay để AI biết đúng chỗ đeo
async function markWrist(cell, a, c, el) {
  const w = 512, k = w / cell.width, d = Math.hypot(a[0] - c[0], a[1] - c[1]) * k, q0 = el || [2 * a[0] - c[0], 2 * a[1] - c[1]], qd = Math.hypot(q0[0] - a[0], q0[1] - a[1]) || 1, ux = (q0[0] - a[0]) / qd, uy = (q0[1] - a[1]) / qd, x0 = a[0] * k + ux * d * 0.28, y0 = a[1] * k + uy * d * 0.28, skin = await maskArr(cell, "skin", w, w), m = new Float32Array(w * w); let n = 0;
  // Đi từ giữa cổ tay ra hai mép, dừng khi hết da. Bên nào dính vào ngực hay mặt thì lấy bằng bên kia
  const walk = (t, q, top, put) => { let end = 0; for (let r = 0, gap = 0; r < top && gap < 5; r += 0.5) { const x = Math.round(x0 + ux * t - uy * r * q), y = Math.round(y0 + uy * t + ux * r * q); if (x < 0 || y < 0 || x >= w || y >= w) break; if (skin[y * w + x]) { gap = 0; end = r; if (put) { m[y * w + x] = 1; n++; } } else gap++; } return end; };
  const far = [1, -1].map((q) => { const l = []; for (let t = -0.15 * d; t <= 0.15 * d; t++) l.push(walk(t, q, d * 0.8)); return l.sort((p, q) => p - q)[l.length >> 1]; }), low = Math.max(d * 0.15, Math.min(...far)), cap = far.map((v) => Math.min(d * 0.45, v > low * 1.5 ? low * 0.75 : v + 3));
  for (let t = -0.15 * d; t <= 0.15 * d; t += 0.5) [1, -1].forEach((q, i) => walk(t, q, cap[i], true));
  if (n < d * d * 0.2) return false; const z = maskPic(floatBlur(m, w, w, 0.003).map((v) => sat(v * 1.8)), w, w, 0), g = ctx(z); g.globalCompositeOperation = "source-in"; g.fillStyle = "#19d419"; g.fillRect(0, 0, w, w); const h = ctx(cell); h.imageSmoothingQuality = "high"; h.drawImage(z, 0, 0, cell.width, cell.height); return true;
}
const greenLeft = (c) => { const d = pixels(stretch(c, 256, 256)); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 90 && d[i + 1] > d[i] * 1.5 && d[i + 1] > d[i + 2] * 1.5) n++; return n; };
// Căn ảnh AI trùng khung ảnh gửi đi bằng cách so từng điểm ảnh, bỏ qua vòng tròn quanh cổ tay. Trả về phép dời và độ lệch còn lại
function lineUp(got, sent, hx, hy, hr) {
  const w = 192, lum = (c) => { const d = pixels(stretch(c, w, w)), l = new Float32Array(w * w); for (let i = 0; i < w * w; i++) l[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); const m = floatBlur(l, w, w, 0.06); return floatBlur(l.map((v, i) => v - m[i]), w, w, 0.004); }, A = lum(got), B = lum(sent), use = [];
  for (let y = 6; y < w - 6; y++) for (let x = 6; x < w - 6; x++) if (Math.hypot(x - hx * w, y - hy * w) > hr * w) use.push(y * w + x);
  const score = (dx, dy, z) => { let e = 0, n = 0; for (const j of use) { const x = ((j % w) - w / 2 - dx) / z + w / 2, y = (((j / w) | 0) - w / 2 - dy) / z + w / 2, u = x | 0, v = y | 0; if (u < 0 || v < 0 || u >= w - 1 || v >= w - 1) continue; const p = x - u, q = y - v, k = v * w + u; e += Math.min(40, Math.abs((A[k] * (1 - p) + A[k + 1] * p) * (1 - q) + (A[k + w] * (1 - p) + A[k + w + 1] * p) * q - B[j])); n++; } return n > use.length * 0.7 ? e / n : 1e9; };
  let b = { x: 0, y: 0, z: 1, e: score(0, 0, 1) }; const raw = b.e; for (let x = -12; x <= 12; x += 3) for (let y = -12; y <= 12; y += 3) for (const z of [0.94, 0.97, 1, 1.03, 1.06]) { const e = score(x, y, z); if (e < b.e) b = { x, y, z, e }; }
  for (let st = 1.5; st > 0.08; st /= 2) for (let r = 0; r < 3; r++) for (const [x, y, z] of [[st, 0, 0], [-st, 0, 0], [0, st, 0], [0, -st, 0], [0, 0, st * 0.008], [0, 0, -st * 0.008]]) { const e = score(b.x + x, b.y + y, b.z + z); if (e < b.e) b = { x: b.x + x, y: b.y + y, z: b.z + z, e }; }
  let base = 0; for (const j of use) base += Math.min(40, Math.abs(B[j])); return { x: b.x / w, y: b.y / w, z: b.z, e: b.e / (base / use.length || 1), raw };
}
// Cho AI vẽ lại bàn tay và cổ tay trên ảnh cận, lấy tay thật của ảnh gốc làm chuẩn
// Màu da trung bình dọc các đốt ngón và lòng tay, p là 21 khớp theo điểm ảnh của c
function handTone(c, p) {
  const w = c.width, d = pixels(c), s = [[], [], []]; for (const f of FINGERS) for (let j = 1; j < f.length; j++) for (let e = 0; e < 1; e += 0.04) { const x = Math.round(p[f[j - 1]][0] * (1 - e) + p[f[j]][0] * e), y = Math.round(p[f[j - 1]][1] * (1 - e) + p[f[j]][1] * e), i = (y * w + x) * 4; if (x >= 0 && y >= 0 && x < w && y < c.height && d[i + 3] > 200) for (let q = 0; q < 3; q++) s[q].push(d[i + q]); }
  return s[0].length < 40 ? null : s.map((l) => l.sort((a, b) => a - b)[l.length >> 1] || 1);
}
// Nhân màu từng kênh, only: chỉ ở vùng có mặt nạ (0..1)
function tint(c, g, only) { const x = ctx(c), im = x.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const e = only ? only[i >> 2] : 1; if (e) for (let q = 0; q < 3; q++) d[i + q] *= 1 + (g[q] - 1) * e; } x.putImageData(im, 0, 0); }
async function closeHands(res, orig, watch, o, signal) {
  const W = res.width, H = res.height, A = await handsOf(orig), B = await handsDrawn(res, orig, A), list = [], used = new Set(), sx = W / orig.width, sy = H / orig.height;
  for (const a of A) { let best = null; B.forEach((b, j) => { if (used.has(j)) return; const t = fitSim(a, b), z = Math.hypot(b[0][0] - b[9][0], b[0][1] - b[9][1]) || 1, far = Math.hypot(a[9][0] * sx - b[9][0], a[9][1] * sy - b[9][1]) / z; if (far < 3 && t.err / z < 0.45 && (!best || t.err / z < best.e)) best = { e: t.err / z, t, b, j, a }; }); if (best) { used.add(best.j); list.push(best); } }
  // Đeo đúng tay như ảnh chuẩn. Đồng hồ nằm nhầm tay kia thì gửi cả hai ô để gỡ ra
  if (watch && list.length) { const mw = Math.round((W * 900) / Math.max(W, H)), mh = Math.round((H * 900) / Math.max(W, H)), L = await layersOf(res, mw, mh), k = mw / W; for (const v of list) { const a = v.b[0], c = v.b[9], d = Math.hypot(a[0] - c[0], a[1] - c[1]) * k, x0 = (a[0] + (a[0] - c[0]) * 0.3) * k, y0 = (a[1] + (a[1] - c[1]) * 0.3) * k; v.n = 0; for (let y = Math.max(0, (y0 - d) | 0); y < Math.min(mh, y0 + d); y++) for (let x = Math.max(0, (x0 - d) | 0); x < Math.min(mw, x0 + d); x++) if (L.X[y * mw + x] && Math.hypot(x - x0, y - y0) < d * 0.65) v.n++; v.n /= d * d; }
    const known = o.wristSide && A.some((a) => a.side); if (known) for (const v of list) v.on = v.a.side === o.wristSide; else { list.sort((a, b) => b.n - a.n); list.forEach((v, i) => (v.on = i === 0 && v.n > 0.04)); }  }
  list.forEach((v, i) => { v.on = !!v.on; v.i = i; }); if (o.one === undefined) {
    const l = list.filter((v) => !(o.drawn || []).some((p) => gapOf(p, v.a[0]) < gapOf(v.a[0], v.a[9]) * 0.5)).sort((a, b) => b.on - a.on).slice(0, 2).filter((v, i, l) => !i || gapOf(v.b[9], l[0].b[9]) > (palmOf(v.b) + palmOf(l[0].b)) * 0.28), lost = A.filter((a) => !list.some((v) => v.a === a) && !(o.drawn || []).some((p) => gapOf(p, a[0]) < palmOf(a) * 0.5)).map((a) => a.side), go = (v) => closeHands(res, orig, watch, { ...o, one: v.a[0], mates: l.length > 1 }, signal), t = [];
    // Hai tay sát nhau thì làm lần lượt: tay sau nhìn thấy tay trước đã sạch, không dán đè lên nhau
    if (l.length > 1 && gapOf(l[0].b[9], l[1].b[9]) < (palmOf(l[0].b) + palmOf(l[1].b)) * 1.3) for (const v of l) t.push(await go(v)); else t.push(...(await Promise.all(l.map(go))));
    return { all: l.length, done: t.reduce((x, y) => x + (y ? 1 : 0), 0), watch: !watch || o.worn || l.some((v, i) => v.on && t[i]), faults: [...t.map((v) => v?.fault), lost.length && "không đối chiếu được bàn tay " + lost.join(", ") + " với ảnh gốc nên giữ bản AI vẽ"].filter(Boolean) };
  } list.splice(0, list.length, ...list.filter((v) => gapOf(v.a[0], o.one) < 1));
  if (!list.length) return 0; list.splice(2); const JR = watch ? await bodyJoints(res) : null, N = 1024, n = list.length, one = make(N * n, N), two = make(N * n, N), g = ctx(one), q = ctx(two); g.imageSmoothingQuality = q.imageSmoothingQuality = "high";
  for (const [i, v] of list.entries()) {
    const wr0 = v.b[0], el = JR && (([a, b]) => (Math.hypot(JR[15].x - wr0[0], JR[15].y - wr0[1]) < Math.hypot(JR[16].x - wr0[0], JR[16].y - wr0[1]) ? a : b))([13, 14].map((i) => [JR[i].x, JR[i].y])); v.el = watch && el;
    const xs = v.b.map((p) => p[0]), ys = v.b.map((p) => p[1]), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), wr = v.b[0], mid = v.b[9]; let S = Math.min(W, H, Math.round(span * 2.1)), cx = (Math.max(...xs) + Math.min(...xs)) / 2 + (wr[0] - mid[0]) * 0.55, cy = (Math.max(...ys) + Math.min(...ys)) / 2 + (wr[1] - mid[1]) * 0.55;
    // Tay đeo đồng hồ: ô gửi đi phải thấy cả đoạn cẳng tay, không thì đồng hồ cũ nằm thấp bị cắt ngang và còn sót
    if (v.on && v.el) { const l = Math.hypot(v.el[0] - wr[0], v.el[1] - wr[1]) || 1, far = Math.min(l * 0.85, Math.hypot(wr[0] - mid[0], wr[1] - mid[1]) * 1.9), X2 = [...xs, wr[0] + ((v.el[0] - wr[0]) * far) / l], Y2 = [...ys, wr[1] + ((v.el[1] - wr[1]) * far) / l], x0 = Math.min(...X2), x1 = Math.max(...X2), y0 = Math.min(...Y2), y1 = Math.max(...Y2); S = Math.min(W, H, Math.max(S, Math.round(Math.max(x1 - x0, y1 - y0) * 1.35))); cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; }
    v.S = S; v.X = Math.round(Math.max(0, Math.min(W - S, cx - S / 2))); v.Y = Math.round(Math.max(0, Math.min(H - S, cy - S / 2))); { const t = make(N, N), e = ctx(t); e.imageSmoothingQuality = "high"; e.drawImage(res, v.X, v.Y, S, S, 0, 0, N, N); if (watch) { const at = (p) => [((p[0] - v.X) * N) / S, ((p[1] - v.Y) * N) / S]; v.at = [at(wr), at(mid), el && at(el)]; const Q = await bareWrist(t, ...v.at); v.sleeve = Q.sleeve || wristHid(v.b, B, JR) || wristHid(v.a, A, await jointsOf(orig)); v.mark = v.on && !v.sleeve && (await markWrist(t, v.at[0], v.at[1], Q.el ? [Q.el[0] * 2, Q.el[1] * 2] : v.at[2])); } g.drawImage(t, i * N, 0); }
    const k = N / S; q.save(); q.beginPath(); q.rect(i * N, 0, N, N); q.clip(); q.setTransform(...v.t.t.map((c) => c * k)); q.setTransform(v.t.t[0] * k, v.t.t[1] * k, v.t.t[2] * k, v.t.t[3] * k, (v.t.t[4] - v.X) * k + i * N, (v.t.t[5] - v.Y) * k); q.drawImage(orig, 0, 0); q.restore();
    // Ảnh mẫu chỉ chừa bàn tay trên nền trắng, để cả cảnh thì AI dễ chép nhầm áo, nền và màu da cũ
    { const h = make(N, N), r = ctx(h), d = Math.hypot(wr[0] - mid[0], wr[1] - mid[1]), box = Math.max(span * 1.45, d * 1.9), z = N / box, bx = (Math.max(...xs) + Math.min(...xs)) / 2 - box / 2, by = (Math.max(...ys) + Math.min(...ys)) / 2 - box / 2, at = (p) => [(p[0] - bx) * z, (p[1] - by) * z], m = v.t.t; r.lineCap = r.lineJoin = "round"; r.lineWidth = d * z * 0.36; for (const f of FINGERS) { r.beginPath(); f.forEach((j, n) => r[n ? "lineTo" : "moveTo"](...at(v.b[j]))); r.stroke(); } fillPoly(r, [0, 1, 5, 9, 13, 17].map((j) => at(v.b[j]))); r.stroke();
      const R = await cutHand(orig, v.a), near = R && !R.stuck; if (near) { const f = maskPic(R.a, R.w, R.h, 0); r.clearRect(0, 0, N, N); r.imageSmoothingQuality = "high"; r.setTransform(m[0] * z, m[1] * z, m[2] * z, m[3] * z, (m[4] - bx) * z, (m[5] - by) * z); r.drawImage(f, R.X, R.Y, R.W, R.H); r.setTransform(1, 0, 0, 1, 0, 0); /* nhẫn nằm trên đốt ngón, đừng để bị khoét mất */ r.lineWidth = d * z * 0.17; for (const f of FINGERS.slice(1)) { r.beginPath(); f.forEach((j, n) => r[n ? "lineTo" : "moveTo"](...at(v.b[j]))); r.stroke(); } }
      const soft = near ? stretch(h, N, N) : maskPic(floatBlur(Float32Array.from(alphaOf(stretch(h, 512, 512)), (e) => e / 255), 512, 512, 0.012), 512, 512, 0); r.clearRect(0, 0, N, N); r.imageSmoothingQuality = "high"; r.setTransform(m[0] * z, m[1] * z, m[2] * z, m[3] * z, (m[4] - bx) * z, (m[5] - by) * z); r.drawImage(orig, 0, 0); r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = "destination-in"; r.drawImage(soft, 0, 0, N, N); r.globalCompositeOperation = "source-over"; { const tone = (c, X, Y, w) => handTone(c, v.b.map((p) => [(p[0] - X) * w, (p[1] - Y) * w])), A = tone(h, bx, by, z), B = tone(stretch(res, W, H), 0, 0, 1); if (A && B) tint(h, A.map((e, j) => Math.max(0.75, Math.min(1.35, B[j] / e)))); } q.fillStyle = "#fff"; q.fillRect(i * N, 0, N, N); q.drawImage(h, i * N, 0); }
  }
  const v = list[0], i = 0, ask = async (why) => asCanvas(await paintAI(one, { model: o.model, grade: o.grade, res: 2048, prompt: HANDASK(!!v.mark, !!watch && !v.on && !v.sleeve) + (why ? "\n\nLẦN TRƯỚC BỊ LỖI: " + why + ". Lần này phải tránh đúng lỗi đó." : ""), samples: [v.mark && watch, await toBlob(two, "image/jpeg")].filter(Boolean), rules: "", free: true, raw: true }, signal));
  const judge = async (got) => {
    if (v.mark && greenLeft(got) > 25) return { bad: "dải xanh trên cổ tay chưa được thay bằng đồng hồ" };
    const S = v.S, m = 512, cell = make(S, S), cg = ctx(cell); cg.imageSmoothingQuality = "high"; cg.drawImage(got, (i * got.width) / n, 0, got.width / n, got.height, 0, 0, S, S);
    const p = v.b[0], c = v.b[9], d = Math.hypot(p[0] - c[0], p[1] - c[1]) / S, x0 = (p[0] + (p[0] - c[0]) * 0.3 - v.X) / S, y0 = (p[1] + (p[1] - c[1]) * 0.3 - v.Y) / S, L = lineUp(cell, one, x0, y0, d * 0.75); if (L.e > 0.75) return { bad: "lệch khung hình so với ảnh đầu tiên" };
    // Khớp ngón của ảnh AI phải trùng tay thật đã dán, lệch thì bỏ
    const go = (x) => (x - 0.5) * L.z + 0.5, to = v.b.map((q) => [(q[0] - v.X) / S, (q[1] - v.Y) / S]), off = (await keypoints(cell, true)).map((l) => l.reduce((t, q, i) => t + Math.hypot(go(q.x) + L.x - to[i][0], go(q.y) + L.y - to[i][1]), 0) / 21 / d).sort((x, y) => x - y)[0]; console.log("tay", v.on, JSON.stringify(L), off); if (!(off <= 0.3)) { const w = one.width, dev = (h, r) => h.reduce((t, q, i) => t + gapOf(q, r[i]), 0) / 21 / (d * w), want = to.map((q) => [q[0] * w, q[1] * w]), seen = (await handPts(one)).filter((h) => dev(h, want) < 0.9), made = (await handPts(cell)).map((h) => h.map((q) => [(go(q[0] / S) + L.x) * w, (go(q[1] / S) + L.y) * w])); /* máy đo đọc ô gửi đi còn không ra dáng này thì không lấy nó để chê ảnh AI */ if (seen.length && !made.some((h) => seen.some((r) => dev(h, r) < 0.3))) return { bad: "bàn tay sai dáng, sai vị trí ngón" }; }

    { const at = (w) => to.map((q) => [q[0] * w, q[1] * w]), c = stretch(cell, 1024, 1024), A = handTone(c, to.map((q) => [((q[0] - 0.5 - L.x) / L.z + 0.5) * 1024, ((q[1] - 0.5 - L.y) / L.z + 0.5) * 1024])), B = handTone(one.width === 1024 ? one : stretch(one, 1024, 1024), at(1024)); if (A && B) { const g = A.map((e, j) => Math.max(0.75, Math.min(1.35, B[j] / e))); if (Math.max(...g.map((e) => Math.abs(e - 1))) > 0.03) { const M = maskPic(floatBlur(await maskArr(c, "skin", 512, 512), 512, 512, 0.006), 512, 512, 0); tint(cell, g, Float32Array.from(alphaOf(stretch(M, S, S), S, S), (e) => e / 255)); } } }
    const z = make(S, S), u = ctx(z), F = await layersOf(one, m, m), fc = floatBlur(Float32Array.from(F.F, (e, j) => (e || F.H[j] ? 1 : 0)), m, m, 0.01), a = new Float32Array(m * m), ink = (wide) => { const t = make(m, m), g = ctx(t); g.lineCap = g.lineJoin = "round"; g.lineWidth = g.miterLimit = d * m * wide; for (const l of [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20]]) { g.beginPath(); l.forEach((q, j) => g[j ? "lineTo" : "moveTo"](to[q][0] * m, to[q][1] * m)); g.stroke(); } return floatBlur(Float32Array.from(alphaOf(t), (v) => v / 255), m, m, d * 0.05); }, near = ink(1.05), hand = ink(0.34);
    u.imageSmoothingQuality = "high"; 
    // Dọc cẳng tay từ cổ tay về khuỷu cũng lấy bản AI, để đồng hồ cũ và khấc nối không còn lộ ra dưới cổ tay
    const arm = (() => { if (!v.on || !v.el) return null; const l = Math.hypot(v.el[0] - p[0], v.el[1] - p[1]) || 1, ex = (v.el[0] - p[0]) / l, ey = (v.el[1] - p[1]) / l, top = l / S; return (x, y) => { const X = x - (p[0] - v.X) / S, Y = y - (p[1] - v.Y) / S, t = X * ex + Y * ey, r = Math.abs(X * ey - Y * ex); return t < 0 ? 0 : sat((top * 0.9 - t) / (d * 0.3)) * sat((1.15 - r / d) / 0.3); }; })();
    u.drawImage(res, v.X, v.Y, S, S, 0, 0, S, S); u.setTransform(L.z, 0, 0, L.z, (0.5 - L.z / 2 + L.x) * S, (0.5 - L.z / 2 + L.y) * S); u.drawImage(cell, 0, 0); u.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const e = Math.min(v.X ? x : m, v.Y ? y : m, v.X + S < W ? m - 1 - x : m, v.Y + S < H ? m - 1 - y : m) / m, j = y * m + x; a[j] = sat((e - 0.01) / 0.06) * Math.max(1 - sat(fc[j] * 2), hand[j]) * Math.max(near[j], sat((1.35 - Math.hypot(x / m - x0, y / m - y0) / d) / 0.6), arm ? arm(x / m, y / m) : 0); }
    const f = await handFaults(z, one, v, near, m); return { z, a, ...f };
  };
  // Vẽ xong thì chấm: sai dáng, sót nền cũ, thừa hay thiếu đồng hồ thì vẽ lại đúng một lần rồi lấy bản tốt hơn
  let best = await judge(await ask()); if (best.bad || best.fault) { signal?.throwIfAborted?.(); console.log("tay vẽ lại", best.bad || best.fault); let b = null; try { b = await judge(await ask(best.bad || best.fault)); } catch (e) { if (signal?.aborted) throw e; } if (b && !b.bad && (best.bad || b.score < best.score)) best = b; }
  if (best.bad || best.score > 6) return 0; const u = ctx(best.z);
  u.globalCompositeOperation = "destination-in"; u.drawImage(maskPic(best.a, 512, 512, 0), 0, 0, v.S, v.S); ctx(res).drawImage(best.z, v.X, v.Y); return { fault: best.fault };
}
// Chấm ô tay AI trả về. z: ô đã khớp khung, one: ô gửi đi
async function handFaults(z, one, v, near, m) {
  const A = pixels(stretch(one, m, m)), B = pixels(stretch(z, m, m)), k = m / one.width, wr = [(v.b[0][0] - v.X) * m / v.S, (v.b[0][1] - v.Y) * m / v.S], d = (gapOf(v.b[0], v.b[9]) * m) / v.S, sa = await maskArr(stretch(one, m, m), "skin", m, m), sb = await maskArr(stretch(z, m, m), "skin", m, m), pool = []; for (let j = 0; j < m * m; j += 5) if (!sa[j]) pool.push([A[4 * j], A[4 * j + 1], A[4 * j + 2]]);
  // Màu lạ: chỗ trước đó không phải da, khác hẳn ô gửi đi và không có trong phông, tóc, áo của ô đó
  const set = pool.length > 200 ? toneSet(pool, 10) : null, odd = new Float32Array(m * m); if (set) for (let j = 0; j < m * m; j++) { if (near[j] < 0.5 || (sb[j] && sa[j])) continue; const x = j % m, y = (j / m) | 0; if (v.on && Math.hypot(x - wr[0], y - wr[1]) < d * 1.1) continue; const r = B[4 * j], g = B[4 * j + 1], b = B[4 * j + 2]; if (Math.hypot(r - A[4 * j], g - A[4 * j + 1], b - A[4 * j + 2]) < 60) continue; if (Math.min(...set.map((c) => Math.hypot(r - c.m[0], g - c.m[1], b - c.m[2]))) > 40) odd[j] = 1; }
  const thick = floatBlur(odd, m, m, 0.008); let n = 0; for (let j = 0; j < m * m; j++) if (thick[j] > 0.6) n++; const leak = n / (d * d); let bands = null, notch = 0; if (v.at && !v.sleeve) { const s = m / one.width, f = (p) => p && [p[0] * s, p[1] * s]; const Q = await wristBands(stretch(z, 512, 512), ...v.at.map(f)); bands = Q.bands.length; notch = Q.notch; }
  let put = 1; if (v.mark) { const tone = [], spot = []; for (let j = 0; j < m * m; j++) { const r = A[4 * j], g = A[4 * j + 1], b = A[4 * j + 2]; if (g > 90 && g > r * 1.5 && g > b * 1.5) spot.push(j); else if (sa[j] && sb[j] && Math.hypot((j % m) - wr[0], ((j / m) | 0) - wr[1]) < d * 0.9) tone.push(j); } if (spot.length > 30 && tone.length > 60) { const hue = (j) => { const r = B[4 * j], g = B[4 * j + 1], b = B[4 * j + 2], l = r + g + b + 30; return [(r - b) / l, (r - g) / l, l / 765]; }, s = [0, 1, 2].map((q) => tone.map((j) => hue(j)[q]).sort((x, y) => x - y)[tone.length >> 1]); put = spot.filter((j) => { const h = hue(j); return Math.hypot((h[0] - s[0]) * 4, (h[1] - s[1]) * 4, h[2] - s[2]) > 0.16; }).length / spot.length; if (bands === 0 && put > 0.35) bands = 1; } }
  const want = v.mark ? 1 : 0, wrong = bands === null || (v.on && !v.mark) ? 0 : v.mark ? Math.abs(bands - want) : bands; console.log("chấm tay", v.on, leak.toFixed(3), bands, put.toFixed(2), notch.toFixed(3));
  const fault = leak > 0.03 ? "còn mảng nền cũ hoặc màu lạ quanh ngón tay" : wrong && v.mark ? (bands ? "có hơn một chiếc đồng hồ trên cánh tay" : "chưa thấy đồng hồ trên cổ tay") : wrong ? "cổ tay này phải để trần, không đeo gì" : v.mark && notch > 0.036 ? "mép cẳng tay còn khấc hoặc còn mẩu đồng hồ cũ phía dưới đồng hồ mới" : ""; return { fault, leak, bands, score: leak * 20 + wrong + notch * 5 };
}
// Ảnh cận đồng hồ, vòng tay trên ảnh chuẩn, không có thì trả về null
async function wristOf(c, kit) {
  if (!kit) return null; const w = kit.mw, h = kit.mh; let best = null; const k = c.width / w;
  for (const l of await handsOf(c)) { const a = [l[0][0] / k, l[0][1] / k], b = [l[9][0] / k, l[9][1] / k], d = Math.hypot(a[0] - b[0], a[1] - b[1]), z = [a[0] + (a[0] - b[0]) * 0.35, a[1] + (a[1] - b[1]) * 0.35]; let n = 0; for (let i = 0; i < w * h; i++) if (kit.L.X[i] && Math.hypot((i % w) - z[0], ((i / w) | 0) - z[1]) < d * 0.6) n++; if (n > d * d * 0.05 && (!best || n > best.n)) best = { n, z, d, side: l.side }; }
  if (!best) return null; const J = best.side ? null : await jointsOf(c), side = best.side || (J && armOf(J, [best.z[0] * k, best.z[1] * k])), S = Math.round(best.d * 3 * k), z = make(S, S); ctx(z).drawImage(c, best.z[0] * k - S / 2, best.z[1] * k - S / 2, S, S, 0, 0, S, S); return { side, pic: await toBlob(stretch(z, 1024, 1024), "image/jpeg") };
}
// Gom màu thành vài cụm để biết đâu là da, đâu là nền hay vải
function toneSet(list, k) {
  const c = Array.from({ length: k }, (_, i) => list[Math.floor(((i + 0.5) * list.length) / k)].slice()), n = new Int32Array(k), v = new Float32Array(k);
  for (let t = 0; t < 8; t++) { const s = c.map(() => [0, 0, 0]); n.fill(0); v.fill(0); for (const p of list) { let b = 0, e = 1e9; for (let i = 0; i < k; i++) { const d = (p[0] - c[i][0]) ** 2 + (p[1] - c[i][1]) ** 2 + (p[2] - c[i][2]) ** 2; if (d < e) { e = d; b = i; } } n[b]++; v[b] += e; for (let q = 0; q < 3; q++) s[b][q] += p[q]; } for (let i = 0; i < k; i++) if (n[i]) c[i] = s[i].map((x) => x / n[i]); }
  return c.map((m, i) => ({ m, w: n[i] / list.length, v: Math.max(20, v[i] / Math.max(1, n[i]) / 3) })).filter((x) => x.w > 0.004);
}
const toneOdds = (g, a, b, c) => { let s = 1e-9; for (const { m, w, v } of g) s += (w * Math.exp(-((a - m[0]) ** 2 + (b - m[1]) ** 2 + (c - m[2]) ** 2) / (2 * v))) / v ** 1.5; return s; };
// Tách một bàn tay: p là 21 khớp theo điểm ảnh của c. Trả về ô cắt và mặt nạ mịn, hở đúng kẽ ngón
async function cutHand(c, p, o = {}) {
  const pal = Math.hypot(p[0][0] - p[9][0], p[0][1] - p[9][1]) || 1, xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), e = pal * 0.75, X = Math.max(0, Math.floor(Math.min(...xs) - e)), Y = Math.max(0, Math.floor(Math.min(...ys) - e)), W = Math.min(c.width, Math.ceil(Math.max(...xs) + e)) - X, H = Math.min(c.height, Math.ceil(Math.max(...ys) + e)) - Y;
  const k = Math.min(1, 720 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), z = make(w, h), g = ctx(z); g.imageSmoothingQuality = "high"; g.drawImage(c, X, Y, W, H, 0, 0, w, h); const d = pixels(z), q = p.map((v) => [(v[0] - X) * k, (v[1] - Y) * k]), s = pal * k, n = w * h;
  const ink = (wide, palm) => { const m = make(w, h), t = ctx(m); t.fillStyle = t.strokeStyle = "#000"; t.lineCap = t.lineJoin = "round"; t.lineWidth = wide; if (palm) fillPoly(t, [0, 1, 5, 9, 13, 17].map((i) => q[i])); for (const f of FINGERS) { t.beginPath(); f.forEach((i, j) => (j ? t.lineTo(...q[i]) : t.moveTo(...q[i]))); t.stroke(); } return alphaOf(m, w, h); };
  let sk; try { sk = alphaOf(await segment(z, "skin"), w, h); } catch { sk = new Uint8Array(n); }
  // Mỗi điểm: độ sáng nén lại, hai trục màu giữ mạnh, vì tay có chỗ tối chỗ sáng nhưng sắc da ít đổi
  const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = d[4 * i], G = d[4 * i + 1], b = d[4 * i + 2], L = lumOf(r, G, b) + 12; col[3 * i] = L * 0.55; col[3 * i + 1] = ((r - G) / L) * 190; col[3 * i + 2] = ((G - b) / L) * 190; }
  const core = ink(s * 0.07, false), reach = ink(s * 0.62, true), seed = (i) => core[i] > 128 && sk[i] > 128, F = [], B = []; for (let i = 0; i < n; i += 3) { const v = [col[3 * i], col[3 * i + 1], col[3 * i + 2]]; if (seed(i)) F.push(v); else if (sk[i] < 50) B.push(v); }
  if (F.length < 80 || B.length < 80) return null; let a = new Float32Array(n), fg = toneSet(F, 5), bg = toneSet(B, 7);
  const wx = new Float32Array(n), wy = new Float32Array(n); let m2 = 0, mc = 0; const D = (i, j) => (col[3 * i] - col[3 * j]) ** 2 + (col[3 * i + 1] - col[3 * j + 1]) ** 2 + (col[3 * i + 2] - col[3 * j + 2]) ** 2; for (let i = 0; i < n - w; i += 7) { m2 += D(i, i + 1) + D(i, i + w); mc += 2; } const be = 1 / (2 * (m2 / mc) + 1); for (let i = 0; i < n; i++) { if ((i + 1) % w) wx[i] = Math.exp(-be * D(i, i + 1)) + 0.002; if (i + w < n) wy[i] = Math.exp(-be * D(i, i + w)) + 0.002; }
  for (let round = 0; round < 3; round++) {
    const pr = new Float32Array(n), cf = new Float32Array(n); for (let i = 0; i < n; i++) { if (reach[i] < 128) { cf[i] = 50; continue; } const f = toneOdds(fg, col[3 * i], col[3 * i + 1], col[3 * i + 2]), b = toneOdds(bg, col[3 * i], col[3 * i + 1], col[3 * i + 2]), t = f / (f + b); if (seed(i)) { pr[i] = 1; cf[i] = 6; continue; } pr[i] = 0.68 * t + 0.32 * (sk[i] / 255); cf[i] = 0.02 + 0.25 * Math.abs(pr[i] - 0.5); }
    if (!round) a.set(pr); for (let t = 0; t < 140; t++) for (let odd = 0; odd < 2; odd++) for (let y = 0; y < h; y++) for (let x = (y + odd) & 1; x < w; x += 2) { const i = y * w + x; let u = cf[i] * pr[i], v = cf[i]; if (x) { u += wx[i - 1] * a[i - 1]; v += wx[i - 1]; } if (x < w - 1) { u += wx[i] * a[i + 1]; v += wx[i]; } if (y) { u += wy[i - w] * a[i - w]; v += wy[i - w]; } if (y < h - 1) { u += wy[i] * a[i + w]; v += wy[i]; } a[i] += 1.6 * (u / v - a[i]); }
    const f = [], b = []; for (let i = 0; i < n; i += 3) if (reach[i] > 128) (a[i] > 0.75 ? f : a[i] < 0.25 ? b : []).push([col[3 * i], col[3 * i + 1], col[3 * i + 2]]); if (f.length > 200 && b.length > 200 && round < 2) { fg = toneSet(f, 5); bg = toneSet(b, 7); }
  }
  // Chỉ giữ mảng da liền với bàn tay
  const on = new Uint8Array(n), st = []; for (let i = 0; i < n; i++) if (seed(i) && a[i] > 0.5) { on[i] = 1; st.push(i); } while (st.length) { const i = st.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !on[j] && a[j] > 0.45) { on[j] = 1; st.push(j); } }
  // Da khác liền với tay (má, ngực, tay kia) tràn tới viền vùng cắt thì không cắt rời được
  let rimN = 0; for (let i = w; i < n - w; i++) if (on[i] && reach[i] > 127 && (reach[i - 1] < 128 || reach[i + 1] < 128 || reach[i - w] < 128 || reach[i + w] < 128) && (((i % w) - q[0][0]) * (q[0][0] - q[9][0]) + (((i / w) | 0) - q[0][1]) * (q[0][1] - q[9][1])) / s < s * 0.1) rimN++; const stuck = rimN > s * 0.45;
  // Lỗ kín nằm trên đường ngón là móng bóng hoặc nhẫn thì lấp, kẽ ngón thật thì giữ hở
  const likeBack = (l) => { let e = 0; for (const i of l) { const f = toneOdds(fg, col[3 * i], col[3 * i + 1], col[3 * i + 2]), b = toneOdds(bg, col[3 * i], col[3 * i + 1], col[3 * i + 2]); e += b / (f + b); } return e / l.length > 0.7; };
  const seen = new Uint8Array(n); for (let i = 0; i < n; i++) if (!on[i] && !seen[i]) { const l = [i]; let edge = false, bone = 0; seen[i] = 1; for (let t = 0; t < l.length; t++) { const j = l[t], x = j % w; if (!x || x === w - 1 || j < w || j >= n - w || reach[j] < 128) edge = true; if (core[j] > 128) bone++; for (const v of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (v >= 0 && v < n && !on[v] && !seen[v]) { seen[v] = 1; l.push(v); } } if (!edge && l.length < s * s * 0.06 && (bone > l.length * 0.28 || (bone && l.length < s * s * 0.02 && !likeBack(l)))) for (const j of l) { on[j] = 1; a[j] = 1; } }
  // Bỏ viền mảnh của tay áo và váy dính theo, bỏ phần vượt quá cổ tay
  const thin = floatBlur(on, w, h, (s * 0.022) / Math.max(w, h)), wide = floatBlur(Float32Array.from(thin, (v) => (v > 0.62 ? 1 : 0)), w, h, (s * 0.03) / Math.max(w, h)), ux = q[0][0] - q[9][0], uy = q[0][1] - q[9][1], ul = Math.hypot(ux, uy); for (let i = 0; i < n; i++) if (wide[i] < 0.12 || (((i % w) - q[0][0]) * ux + (((i / w) | 0) - q[0][1]) * uy) / ul > s * 0.55) on[i] = 0;
  // Đốm nền sáng lọt giữa các ngón: màu là nền, lại không nằm trên ngón nào
  let ls = 0, ln = 0; for (let i = 0; i < n; i += 3) if (on[i]) { ls += col[3 * i]; ln++; } ls /= ln || 1; const body = ink(s * 0.19, false); for (let i = 0; i < n; i++) if (on[i] && body[i] < 100 && col[3 * i] > ls * 1.15) { const v = toneOdds(fg, col[3 * i], col[3 * i + 1], col[3 * i + 2]), b = toneOdds(bg, col[3 * i], col[3 * i + 1], col[3 * i + 2]); if (v / (v + b) < 0.5) { on[i] = 0; a[i] = 0; } }
  const near = floatBlur(on, w, h, 0.003), full = floatBlur(on, w, h, 0.006), al = a.map((v, i) => (full[i] > 0.93 ? 1 : near[i] > 0.15 ? sat((v - 0.3) / 0.45) : 0)); return { X, Y, W, H, w, h, k, a: al, d, q, s, stuck };
}
// Sửa fill tại chỗ khuất (free = 0) khi quanh đó có cả vải lẫn phông. D: ảnh, free: điểm còn thấy thật
async function clothBehind(D, free, fill, w, h) {
  const n = w * h, z = make(w, h), im = ctx(z).createImageData(w, h); im.data.set(D); for (let i = 0; i < n; i++) im.data[4 * i + 3] = 255; ctx(z).putImageData(im, 0, 0);
  const cloth = await maskArr(z, "outfit", w, h), big = Math.max(w, h), bl = (m, r) => floatBlur(m, w, h, Math.max(1.01, r) / big); let c = 0, m = 0; for (let i = 0; i < n; i++) if (free[i]) { m++; if (cloth[i]) c++; } if (c < m * 0.04 || c > m * 0.96) return false;
  // Khoảng cách có dấu tới mép vải, chỉ tin ở chỗ còn thấy, rồi căng mượt qua chỗ khuất
  const st = 4, W = Math.ceil(w / st), H = Math.ceil(h / st), N = W * H, on = new Uint8Array(N), ok = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = Math.min(h - 1, y * st + 2) * w + Math.min(w - 1, x * st + 2); on[y * W + x] = cloth[i] ? 1 : 0; ok[y * W + x] = free[i] ? 1 : 0; }
  const reach = (v) => { const d = new Float32Array(N).fill(1e4); for (let i = 0; i < N; i++) if (ok[i] && on[i] === v) d[i] = 0; for (const e of [1, -1]) for (let k = 0; k < N; k++) { const i = e > 0 ? k : N - 1 - k, x = i % W, y = (i / W) | 0; for (const [dx, dy, l] of [[-e, 0, 1], [0, -e, 1], [-1, -e, 1.414], [1, -e, 1.414]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) d[i] = Math.min(d[i], d[Y * W + X] + l); } } return d; };
  const dc = reach(1), db = reach(0), u = new Float32Array(N); for (let i = 0; i < N; i++) u[i] = db[i] - dc[i]; for (let t = 0; t < 900; t++) for (let odd = 0; odd < 2; odd++) for (let y = 0; y < H; y++) for (let x = (y + odd) & 1; x < W; x += 2) { const i = y * W + x; if (ok[i]) continue; let q = 0, e = 0; if (x) { q += u[i - 1]; e++; } if (x < W - 1) { q += u[i + 1]; e++; } if (y) { q += u[i - W]; e++; } if (y < H - 1) { q += u[i + W]; e++; } u[i] += 1.85 * (q / e - u[i]); }
  const U = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = Math.max(0, Math.min(W - 1.01, (x - 2) / st)), Y = Math.max(0, Math.min(H - 1.01, (y - 2) / st)), i = (Y | 0) * W + (X | 0), p = X - (X | 0), q = Y - (Y | 0); U[y * w + x] = ((u[i] * (1 - p) + u[i + 1] * p) * (1 - q) + (u[i + W] * (1 - p) + u[i + W + 1] * p) * q) * st; }
  // Bỏ viền lẫn màu sát mép, lấy màu nền rồi mượn thớ vải, hạt phông của chỗ gần nhất cùng loại
  const parts = [1, 0].map((v) => { const own = Float32Array.from(free, (e, i) => (e && !!cloth[i] === !!v ? 1 : 0)), near = bl(own, 9), src = own.map((e, i) => (e && near[i] > 0.93 ? 1 : 0)), out = new Float32Array(n * 3), left = new Float32Array(n).fill(1);
    for (const r of [0.02, 0.05, 0.12, 0.3, 0.9]) { const V = bl(src, r * big), C = [0, 1, 2].map((q) => bl(Float32Array.from(src, (e, i) => e * D[4 * i + q]), r * big)); for (let i = 0; i < n; i++) if (left[i] > 0 && V[i] > 1e-5) { const e = r === 0.9 ? left[i] : left[i] * Math.min(1, V[i] * 5); for (let q = 0; q < 3; q++) out[3 * i + q] += (e * C[q][i]) / V[i]; left[i] -= e; } }
    const want = []; for (let i = 0; i < n; i += 7) if (!free[i] && (v ? U[i] > -2 : U[i] < 2)) want.push(i); let best = null; for (let r = 0.06; r < 0.75; r += 0.045) for (let t = 0; t < 24; t++) { const dx = Math.round(Math.cos((t * Math.PI) / 12) * r * big), dy = Math.round(Math.sin((t * Math.PI) / 12) * r * big); let g = 0; for (const i of want) { const x = (i % w) + dx, y = ((i / w) | 0) + dy; if (x >= 0 && y >= 0 && x < w && y < h && src[y * w + x]) g++; } g = g / (want.length || 1) - r * 0.12; if (!best || g > best.g) best = { g, dx, dy }; }
    if (best) { const lim = v ? 200 : 9, lo = 0.02 * big, V = bl(src, lo), L = [0, 1, 2].map((q) => bl(Float32Array.from(src, (e, i) => e * D[4 * i + q]), lo)), safe = bl(src, 8); for (let i = 0; i < n; i++) if (!free[i]) { const x = (i % w) + best.dx, y = ((i / w) | 0) + best.dy; if (x < 0 || y < 0 || x >= w || y >= h) continue; const j = y * w + x, e = src[j] ? sat((safe[j] - 0.7) * 4) : 0; if (e) for (let q = 0; q < 3; q++) out[3 * i + q] += e * Math.max(-lim, Math.min(lim, D[4 * j + q] - L[q][j] / V[j])); } }
    return out; });
  for (let i = 0; i < n; i++) if (!free[i]) { const e = sat(U[i] / 2.5 + 0.5); for (let q = 0; q < 3; q++) fill[3 * i + q] = parts[0][3 * i + q] * e + parts[1][3 * i + q] * (1 - e); }
  return true;
}
// Dán một bàn tay thật vào ảnh AI: a là khớp tay ở ảnh gốc, b là khớp tay ở ảnh AI
async function putHand(res, orig, a, b, wear) { // wear: AI vừa đeo đồng hồ, vòng mới nên mối nối lùi vào lòng bàn tay
  const seam = wear ? 0.16 : -0.06;
  const R = await cutHand(orig, a), A = await cutHand(res, b); if (!R || !A || R.stuck) return null;
  let T = fitSim(a, b); const pal = Math.hypot(b[0][0] - b[9][0], b[0][1] - b[9][1]) || 1, ax = (b[9][0] - b[0][0]) / pal, ay = (b[9][1] - b[0][1]) / pal;
  // Khớp lại theo viền lòng bàn tay và cổ tay để mối nối không gãy
  const pick = []; for (let y = 0; y < R.h; y += 5) for (let x = 0; x < R.w; x += 5) pick.push([x / R.k + R.X, y / R.k + R.Y, R.a[y * R.w + x] > 0.5 ? 1 : 0]);
  const cen = T.go([(a[0][0] + a[9][0]) / 2, (a[0][1] + a[9][1]) / 2]), mix = (s, r, dx, dy) => { const c = Math.cos(r) * s, d = Math.sin(r) * s, t = T.t, o = [t[4] - cen[0], t[5] - cen[1]]; return [c * t[0] - d * t[1], d * t[0] + c * t[1], c * t[2] - d * t[3], d * t[2] + c * t[3], c * o[0] - d * o[1] + cen[0] + dx, d * o[0] + c * o[1] + cen[1] + dy]; };
  const score = (t) => { let n = 0, u = 0; for (const [x, y, v] of pick) { const X = t[0] * x + t[2] * y + t[4], Y = t[1] * x + t[3] * y + t[5], e = ((X - b[0][0]) * ax + (Y - b[0][1]) * ay) / pal; if (e < 0.02 || e > 1.25) continue; const i = Math.round((X - A.X) * A.k), j = Math.round((Y - A.Y) * A.k), q = i >= 0 && j >= 0 && i < A.w && j < A.h && A.a[j * A.w + i] > 0.5 ? 1 : 0, f = e < 0.5 ? 2 : 1; if (v && q) n += f; if (v || q) u += f; } return u ? n / u : 0; };
  let v = [1, 0, 0, 0], best = score(T.t); for (let st = 1; st > 0.12; st /= 2) for (let go = 0; go < 8; go++) { let hit = false; for (const [i, d] of [[0, 0.04], [1, 0.05], [2, pal * 0.06], [3, pal * 0.06]]) for (const e of [-1, 1]) { const z = [...v]; z[i] += e * d * st; if (z[0] < 0.88 || z[0] > 1.14 || Math.abs(z[1]) > 0.2 || Math.hypot(z[2], z[3]) > pal * 0.3) continue; const c = score(mix(...z)); if (c > best + 1e-4) { best = c; v = z; hit = true; } } if (!hit) break; }
  const t = mix(...v), go = ([x, y]) => [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]];
  // Ô làm việc phủ cả hai bàn tay, làm ở cỡ thật của ảnh kết quả
  const up = [-1, 1].map((e) => [b[0][0] - ax * pal * 1.5 - ay * pal * 0.7 * e, b[0][1] - ay * pal * 1.5 + ax * pal * 0.7 * e]), cs = [[R.X, R.Y], [R.X + R.W, R.Y], [R.X, R.Y + R.H], [R.X + R.W, R.Y + R.H]].map(go).concat(up), X = Math.max(0, Math.floor(Math.min(A.X, ...cs.map((p) => p[0])))), Y = Math.max(0, Math.floor(Math.min(A.Y, ...cs.map((p) => p[1])))), W = Math.min(res.width, Math.ceil(Math.max(A.X + A.W, ...cs.map((p) => p[0])))) - X, H = Math.min(res.height, Math.ceil(Math.max(A.Y + A.H, ...cs.map((p) => p[1])))) - Y;
  const k = Math.min(1, 1400 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), n = w * h, frame = (r, src) => { const z = make(r.w, r.h), im = ctx(z).createImageData(r.w, r.h); for (let i = 0; i < r.a.length; i++) im.data[4 * i + 3] = 255 * r.a[i]; ctx(z).putImageData(im, 0, 0); return z; };
  const draw = (im, r, m) => { const z = make(w, h), g = ctx(z); g.imageSmoothingQuality = "high"; g.setTransform(m[0] * k, m[1] * k, m[2] * k, m[3] * k, (m[4] - X) * k, (m[5] - Y) * k); r ? g.drawImage(im, r.X, r.Y, r.W, r.H) : g.drawImage(im, 0, 0); return z; }, id = [1, 0, 0, 1, 0, 0];
  let aa; const ra0 = Float32Array.from(alphaOf(draw(frame(R), R, t), w, h), (z) => z / 255), aa0 = Float32Array.from(alphaOf(draw(frame(A), A, id), w, h), (z) => z / 255), rd = pixels(draw(orig, null, t)), D = pixels(draw(res, null, id)), px = pal * k, blur = (z, r) => floatBlur(z, w, h, Math.max(1.01, r * px) / Math.max(w, h));
  const rs = blur(ra0, 0.012), ra = ra0.map((z, i) => Math.min(z, sat((rs[i] - 0.38) / 0.4)));
  // Mối nối: từ cổ tay về phía ngón, chuyển dần từ cánh tay AI sang tay thật
  const wr = [(b[0][0] - X) * k, (b[0][1] - Y) * k]; let low = 1e9; const side = new Float32Array(n); for (let i = 0; i < n; i++) side[i] = (((i % w) - wr[0]) * ax + (((i / w) | 0) - wr[1]) * ay) / px; const cuff = []; for (let i = 0; i < n; i += 3) if (ra[i] > 0.9) cuff.push(side[i]); cuff.sort((x, y) => x - y); low = Math.max(seam, (cuff[Math.floor(cuff.length * 0.03)] ?? 0) + 0.04);
  // Mép tay áo thường cắt chéo: mối nối đi theo đúng đường chéo đó
  const cx = -ay, cy = ax, cro = new Float32Array(n), bin = Array(60).fill(9); for (let i = 0; i < n; i++) { cro[i] = (((i % w) - wr[0]) * cx + (((i / w) | 0) - wr[1]) * cy) / px; if (ra[i] > 0.9) { const j = Math.floor((cro[i] + 1) * 30); if (j >= 0 && j < 60) bin[j] = Math.min(bin[j], side[i]); } }
  const bs = bin.map((z, j) => [(j + 0.5) / 30 - 1, z]).filter((z) => z[1] < low + 0.45), mid = bs.slice(Math.floor(bs.length * 0.12), Math.ceil(bs.length * 0.88)); let p0 = low, p1 = 0; if (mid.length > 6) { const mx = mid.reduce((q, z) => q + z[0], 0) / mid.length, my = mid.reduce((q, z) => q + z[1], 0) / mid.length; let u = 0, v = 0; for (const [x, y] of mid) { u += (x - mx) * (y - my); v += (x - mx) ** 2; } p1 = Math.max(-0.7, Math.min(0.7, u / v)); p0 = my - p1 * mx + 0.05; }
  const lift = Float32Array.from(side, (z, i) => z - Math.max(seam, p0 + p1 * Math.max(-0.6, Math.min(0.6, cro[i])))), on = lift.map((s) => { const z = sat(s / 0.3); return z * z * (3 - 2 * z); });
  // Nắn cánh tay AI cho hai mép cổ tay gặp đúng hai mép tay thật, nhạt dần lên khuỷu
  const edge = (m, at) => { const run = []; for (let e = -1; e <= 1; e += 0.012) { const x = Math.round(wr[0] + (ax * at + cx * e) * px), y = Math.round(wr[1] + (ay * at + cy * e) * px); run.push([e, x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] > 0.5]); } let best = null, from = null; for (const [e, z] of [...run, [1.02, false]]) { if (z && from === null) from = e; if (!z && from !== null) { if (!best || e - from > best[1] - best[0]) best = [from, e]; from = null; } } return best; };
  const start = Math.max(seam, p0 + Math.abs(p1) * 0.3), gaps = []; aa = aa0; for (let z = start + 0.04; z < start + 0.3; z += 0.04) { const u = edge(ra, z), v = edge(aa0, z); if (u && v && u[1] - u[0] > 0.2 && v[1] - v[0] > 0.2) gaps.push([u[0] - v[0], u[1] - v[1], u[0], u[1]]); }
  const half = (j) => gaps.map((g) => g[j]).sort((x, y) => x - y)[gaps.length >> 1];
  if (gaps.length) { const [dl, dr, e0, e1] = [0, 1, 2, 3].map((j) => (j < 2 ? Math.max(-0.35, Math.min(0.35, half(j))) : half(j))), src = D.slice(), az = aa0.slice(), ref = aa0; aa = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0, s0 = side[i], c = ((x - wr[0]) * cx + (y - wr[1]) * cy) / px, f1 = s0 > start + 0.3 ? sat(1 - (s0 - start - 0.3) / 0.4) : s0 > start ? 1 : sat(1 - (start - s0) / 1.3), fall = f1 * f1 * (3 - 2 * f1), u = (c - e0) / (e1 - e0), far = sat(1 - Math.max(0, -u, u - 1) / 0.9), m = Math.max(0, Math.min(1, u)), sh = (dl * (1 - m) + dr * m) * fall * far * far * (3 - 2 * far) * px, X1 = Math.max(0, Math.min(w - 1.01, x - cx * sh)), Y1 = Math.max(0, Math.min(h - 1.01, y - cy * sh)), x0 = X1 | 0, y0 = Y1 | 0, p = X1 - x0, q = Y1 - y0, j = y0 * w + x0; for (let e = 0; e < 3; e++) D[4 * i + e] = (src[4 * j + e] * (1 - p) + src[4 * j + 4 + e] * p) * (1 - q) + (src[4 * (j + w) + e] * (1 - p) + src[4 * (j + w) + 4 + e] * p) * q; aa[i] = az[j]; }
    var bent = [dl, dr, p0, p1].map((z) => +z.toFixed(2)); }
  // Tay đang chạm má, cổ hay tay kia: quanh bàn tay vẫn là da, lấp nền ở đó sẽ thành viền xám. Trả null để ghép mềm
  try { const kk = await maskArr(draw(res, null, id), "skin", w, h), nb = blur(aa, 0.05); let c = 0, m = 0; for (let i = 0; i < n; i += 2) if (aa[i] < 0.04 && nb[i] > 0.05 && lift[i] > 0.3) { m++; if (kk[i]) c++; } putHand.touch = m ? c / m : 0; if (putHand.touch > 0.1) return null; } catch {}
  // Xóa tay AI: lấp bằng phông và váy quanh đó, thêm lại hạt cho khỏi bệt
  const hide = blur(aa, 0.014), pink = (i) => D[4 * i] > D[4 * i + 1] * 1.08 && D[4 * i] - D[4 * i + 2] > 12, close = blur(hide.map((z) => (z > 0.04 ? 1 : 0)), 0.18), hole = Float32Array.from(hide, (z, i) => (z > 0.04 && lift[i] > -0.02 ? 1 : 0)), stray = (() => { let c = 0, m = 0; const z = new Float32Array(n); for (let i = 0; i < n; i++) if (!hole[i] && hide[i] < 0.04) { if (close[i] > 0.02 && lift[i] > 0.3) z[i] = pink(i) ? 1 : 0; else if (lift[i] > 0.3) { m++; if (pink(i)) c++; } } return c < m * 0.015 ? blur(z, 0.03) : null; })(), busy = Float32Array.from(hole, (z, i) => (z || aa[i] > 0.05 ? 1 : 0)); if (stray) for (let i = 0; i < n; i++) if (stray[i] > 0.12 && lift[i] > 0.2) hole[i] = busy[i] = 1; let left = new Float32Array(n).fill(1); const free = busy.map((z) => 1 - z), fill = new Float32Array(n * 3);
  for (const r of [0.02, 0.05, 0.12, 0.3, 0.8]) { const V = blur(free, r), C = [0, 1, 2].map((q) => blur(Float32Array.from(free, (z, i) => z * D[4 * i + q]), r)); for (let i = 0; i < n; i++) if (left[i] > 0 && V[i] > 1e-4) { const z = r === 0.8 ? left[i] : left[i] * Math.min(1, V[i] * 5); for (let q = 0; q < 3; q++) fill[3 * i + q] += (z * C[q][i]) / V[i]; left[i] -= z; } }
  // Tay đè trên váy: nối tiếp mép váy qua chỗ tay AI, vải lấp bằng vải, phông lấp bằng phông
  try { await clothBehind(D, free, fill, w, h); } catch (e) { console.warn(e); }
  // Màu tay thật: bỏ màu nền cũ bám ở mép, rồi theo sáng và sắc da của tay AI
  const deep = blur(ra, 0.014), inn = deep.map((z) => (z > 0.96 ? 1 : 0)), iv = blur(inn, 0.03), ic = [0, 1, 2].map((q) => blur(Float32Array.from(inn, (z, i) => z * rd[4 * i + q]), 0.03)), both = Float32Array.from(ra, (z, i) => (z > 0.9 && aa[i] > 0.9 ? 1 : 0)), all = [0, 1, 2].map((q) => { let x = 0, y = 0; for (let i = 0; i < n; i += 2) if (both[i]) { x += D[4 * i + q]; y += rd[4 * i + q]; } return y ? x / y : 1; }), bv = blur(both, 0.22), gain = [0, 1, 2].map((q) => { const x = blur(Float32Array.from(both, (z, i) => z * D[4 * i + q]), 0.22), y = blur(Float32Array.from(both, (z, i) => z * rd[4 * i + q]), 0.22); return x.map((z, i) => { const c = sat(bv[i] * 4), l = y[i] > 1 ? z / y[i] : all[q]; return Math.max(0.7, Math.min(1.6, c * (0.65 * l + 0.35 * all[q]) + (1 - c) * all[q])); }); });
  // Trong đoạn nối, hình bao cổ tay chuyển dần từ cánh tay AI sang tay thật nên không có khấc
  const ab = blur(aa, 0.07), rb = blur(ra, 0.07), ai = aa.map((z) => (z > 0.97 ? 1 : 0)), av = blur(ai, 0.05), ac = [0, 1, 2].map((q) => blur(Float32Array.from(ai, (z, i) => z * D[4 * i + q]), 0.05)), join = Float32Array.from(on, (z, i) => sat((lift[i] - 0.04) / 0.26)), S = new Float32Array(n);
  for (let i = 0; i < n; i++) S[i] = join[i] >= 1 ? ra[i] : lift[i] <= 0 ? 0 : sat((ab[i] * (1 - join[i]) + rb[i] * join[i] - 0.5) * 7 + 0.5);
  // Đồng hồ, vòng tay AI đã đeo ở cổ tay thì chừa nguyên
  let acc = null; try { const [pp, cc, hh, kk] = await Promise.all(["person", "outfit", "hair", "skin"].map((z) => maskArr(draw(res, null, id), z, w, h))), sum = [0, 0, 0]; for (let i = 0; i < n; i += 3) if (aa[i] > 0.97) for (let q = 0; q < 3; q++) sum[q] += D[4 * i + q]; const tint = (r, g, b) => { const l = lumOf(r, g, b) + 6; return [(r - g) / l, (g - b) / l]; }, st = tint(...sum), like = (i) => { const c = tint(D[4 * i], D[4 * i + 1], D[4 * i + 2]); return Math.hypot(c[0] - st[0], c[1] - st[1]) < 0.12; }; /* mép cánh tay cũ sót cạnh đồng hồ không phải phụ kiện */ acc = blur(Float32Array.from(pp, (z, i) => (z && (!cc[i] || (wear && lift[i] < 0.3)) && !hh[i] && !kk[i] && !like(i) && aa[i] < 0.5 && lift[i] < 0.7 && Math.abs(cro[i]) < 0.6 ? 1 : 0)), 0.02).map((z) => sat((z - 0.3) * 3)); } catch {}
  const soft = blur(hole, 0.005), P = make(w, h), im = ctx(P).createImageData(w, h), roll = (v) => (v > 235 ? 235 + 20 * (1 - Math.exp(-(v - 235) / 20)) : v);
  for (let i = 0; i < n; i++) { const edge = sat(lift[i] / 0.05), keepA = acc ? 1 - acc[i] : 1, cl = keepA * sat(soft[i] * 2.4) * edge * (join[i] < 1 ? 1 - sat(S[i] * 1.3) : 1), mixR = on[i] * sat(deep[i] * 1.6 - 0.5), full = join[i] >= 1; for (let q = 0; q < 3; q++) {
    const e = iv[i] > 0.02 ? sat((0.96 - deep[i]) * 4) : 0, real = roll((rd[4 * i + q] * (1 - e) + (e ? (ic[q][i] / iv[i]) * e : 0)) * gain[q][i]), ea = av[i] > 0.02 ? sat((0.97 - aa[i]) * 8) : 0, fake = D[4 * i + q] * (1 - ea) + (ea ? (ac[q][i] / av[i]) * ea : 0), hand = full ? real : fake * (1 - mixR) + real * mixR, under = D[4 * i + q] * (1 - cl) + fill[3 * i + q] * cl, al = S[i] * edge * keepA; im.data[4 * i + q] = under * (1 - al) + hand * al; }
    im.data[4 * i + 3] = 255 * sat(Math.min(i % w, w - 1 - (i % w), (i / w) | 0, h - 1 - ((i / w) | 0)) / 12); }
  ctx(P).putImageData(im, 0, 0);
  const G = ctx(res); G.imageSmoothingQuality = "high"; G.drawImage(P, X, Y, W, H); return { iou: best, bent, X, Y, W, H, hand: a };
}
// Đo khớp, nắn nếu lệch, giữ bản nào sát ảnh gốc hơn
async function bodyTrue(pic, src, stage) {
  try {
    stage("Đo tỉ lệ cơ thể"); let m = await bodyScale(pic, src); if (!m || m.bones.length < 3) { pic.body = "Không đủ khớp để đo tỉ lệ cơ thể"; return pic; }
    let out = pic, w = bodyWorst(m); const all = (v) => v.bones.reduce((t, b) => t + Math.abs(b.r - 1), 0) / v.bones.length; for (let k = 0; k < 2 && w.d > 0.04 && w.d < 0.3; k++) { const z = await bodyFix(out, src, m), n = await bodyScale(z, src), v = n && n.bones.length >= m.bones.length - 1 ? bodyWorst(n) : null; if (v && v.d < w.d + 0.01 && all(n) < all(m)) { out = Object.assign(z, { shot: pic.shot, who: pic.who, ring: pic.ring, reframed: pic.reframed }); w = v; m = n; } else break; }
    const arm = m.joints.filter((j) => j.i > 12 && j.i < 17).reduce((t, j) => Math.max(t, gapOf(j.to, j.at) / m.fh), 0); if (arm > 0.7) { out.off = Math.max(w.d, 0.16 + arm / 100); out.body = "Cánh tay hoặc bàn tay sai dáng so với ảnh gốc"; return out; }
    out.off = w.d; out.body = w.d <= 0.04 ? "Tỉ lệ cơ thể khớp ảnh gốc (đo vai, tay, thân, sai số khoảng 4%)" : "Tỉ lệ cơ thể còn lệch " + Math.round(w.d * 100) + "% ở " + w.b.name; return out;
  } catch (e) { console.warn(e); return pic; }
}
// Dựng ảnh cuối: người do AI mặc đồ, đầu và tay thật, phụ kiện làm lại trên ảnh cận, phông chung của bộ
async function aiBack(res, orig, o, stage, signal) {
  const notes = [], stop = (e) => { if (signal?.aborted) throw e; };
  let plan = null; try { plan = await headPlan(res, orig); } catch (e) { stop(e); } if (!plan) { await headTrue(res, orig, stage); if (o.plate) try { stage("Trải phông chung của bộ ảnh"); await evenBack(res, o.plate); } catch (e) { stop(e); } return ["Không đo được một gương mặt rõ nên chỉ ghép đầu theo cách cũ"]; }
  stage("Dán mặt, tóc và tay thật"); await headOne(res, orig, plan);
  let near = null; if (o.flatPic) {
    try {
      stage("AI đeo lại phụ kiện cho khớp đầu thật"); let hand = null; if (plan.touch.length) { hand = { orig, watch: !!o.wristPic, on: o.wristPic && o.wristSide ? plan.touch.filter((t) => t.a.side === o.wristSide) : [] }; }
      near = await closeWear(res, plan, o.partPic || o.flatPic, o.nearPic, { ...o, hand }, signal); if (!near) notes.push("Ảnh cận phụ kiện lệch mặt nên giữ phụ kiện của lượt đầu");
    } catch (e) { stop(e); notes.push("Chưa làm được bước đeo lại phụ kiện: " + e.message); }
    await headOne(res, orig, plan, null, near?.hand);
  }
  stage("Thay bàn tay thật của ảnh gốc"); notes.push(...((await keepDetails(res, orig, ["tay"], { light: "vua", skip: plan.touch.map((t) => t.a[0]) }))?.notes || []));
  // Làm liền vết ghép quanh tay sau cùng, không dán đè gì lên nữa
  if (o.flatPic) try { stage("AI làm liền bàn tay, cổ tay"); const r = await closeHands(res, orig, o.wristPic, { ...o, drawn: near?.hand ? plan.touch.map((t) => t.a[0]) : [], worn: near?.worn }, signal); if (r?.faults?.length) notes.push((o.warn = "Nên phóng to xem bàn tay: " + r.faults.join("; "))); if (r && r.done < r.all) notes.push((o.warn = "Có bàn tay AI vẽ hai lần đều lệch dáng nên giữ bản ghép, nên phóng to xem")); if (r && !r.watch) notes.push("Chưa đeo lại được đồng hồ, giữ của lượt đầu"); } catch (e) { stop(e); notes.push("Chưa làm được bước tay, đồng hồ: " + e.message); }
  // Khung xương thấy rõ cổ tay mà không nhận ra bàn tay thì bước tay bỏ qua nó, phải nói cho người dùng biết
  try { const J = await jointsOf(orig), l = await handsOf(orig), miss = J ? [[15, "trái"], [16, "phải"]].filter(([i, side]) => J[i].ok && !l.some((h) => h.side === side)).map((v) => v[1]) : []; if (!l.length && !miss.length && !o.warn) notes.push((o.warn = "Máy không nhận ra bàn tay nào. Nếu trong ảnh có tay thì nên phóng to xem")); if (miss.length && !o.warn) notes.push((o.warn = "Không nhận rõ bàn tay " + miss.join(", ") + " của người mẫu nên giữ bản AI vẽ, nên phóng to xem")); } catch (e) { stop(e); }
  if (o.plate) try { const c = plan.T.go([plan.FO.x, plan.FO.y]), h = plan.FO.h * Math.hypot(plan.T.t[0], plan.T.t[1]), far = o.plate.shade ? h / res.height / o.plate.shade.fh : 1; if (far < 0.6 || far > 1.6) notes.push("Cỡ cảnh khác ảnh chuẩn nên giữ phông AI vẽ"); else { stage("Trải phông chung của bộ ảnh"); await layPlate(res, o.plate.pic, null, { x: c[0], y: c[1], h }); } } catch (e) { stop(e); notes.push("Chưa trải được phông chung: " + e.message); }
  return notes;
}
const PLATEASK = "Xóa hoàn toàn người mẫu, quần áo, phụ kiện và bóng đổ của người trong ảnh. Trả về đúng tấm phông studio trống đó, cùng khung hình, cùng góc máy. Phần phông và đồ dựng cảnh đang thấy phải giữ y nguyên từng vệt loang, vân, màu, độ sáng, chỗ tối ở góc và đúng vị trí. Chỗ người và bóng che thì nối tiếp vân loang tự nhiên, sáng đều theo phông quanh đó. Không người, không bóng người, không thêm đồ vật, không chữ.", plating = new WeakMap(), platePics = new WeakMap();
// Phông trống của ảnh chuẩn, làm một lần cho cả bộ
async function plateOf(l, M, o) {
  if (platePics.get(l)?.from === l.plate && l.plate) return platePics.get(l);
  if (!plating.has(l)) plating.set(l, (async () => {
    if (typeof l.plate !== "string") { const r = asCanvas(await paintAI(M.pic, { model: o.model, grade: o.grade, res: o.res, prompt: PLATEASK, samples: [], free: true, raw: true, rules: "" }, AbortSignal.timeout(360000))); l.plate = asCanvas(limit(r, 2048)).toDataURL("image/jpeg", 0.92); autosaveSoon(); }
    const p = asCanvas(await decode(l.plate)), k = Math.min(1, 3000 / M.fullH), r = p.width / p.height, all = M.h < M.fullH && Math.abs(r - M.w / M.fullH) < Math.abs(r - M.w / M.h); let part = p;
    // Phông lưu từ trước là cả khung, ảnh chuẩn nay đã cắt dải mờ: chỉ so phần chung
    if (all) { part = make(p.width, Math.round((p.height * M.h) / M.fullH)); ctx(part).drawImage(p, 0, -Math.round((p.height * M.top) / M.fullH)); }
    const v = { from: l.plate, shade: await shadowOf(M.pic, part), pic: all ? stretch(p, Math.round(M.w * k), Math.round(M.fullH * k)) : wholePlate(p, Math.round(M.w * k), Math.round(M.fullH * k), Math.round(M.top * k), Math.round(M.h * k)) }; platePics.set(l, v); return v; })());
  try { return await plating.get(l); } finally { plating.delete(l); }
}
// Tay lấy của ảnh gốc, chỉ phần da nên không kéo theo phông và vải cũ
async function exactBack(res, orig, kit, stage) {
  const notes = kit ? await pasteTrue(res, orig, kit, stage) : ["Chưa tách được đồ của ảnh chuẩn nên đồ là bản AI vẽ"];
  stage("Giữ nét tay của ảnh gốc"); await keepDetails(res, orig, ["tay"], { light: "vua" }); return notes;
}
// Nhờ AI bày riêng bộ đồ và phụ kiện trên nền trắng, một lần cho mỗi ảnh chuẩn, lưu theo dự án
const FLATASK = "Analyze the attached image in extreme detail and extract ALL visible clothing items and accessories worn by the main subject.\n\nFor each detected item:\n- Isolate it completely from the original subject and background.\n- Recreate it as a standalone product image.\n- Preserve exact color, fabric texture, stitching, seams, folds, logos (if any), material thickness, proportions, and structural details.\n- Preserve every print motif: same shape, size, density and position on the garment.\n- Keep the exact neckline, sleeve type, length and cut as worn. A strapless top stays strapless, an off-shoulder top stays off-shoulder. Never add a collar, straps, sleeves or buttons that are not visible.\n- Maintain accurate scale and garment construction.\n- Do not redesign or reinterpret the item.\n\nEach clothing item and accessory must be:\n- Fully visible, front view, laid flat, unfolded, positioned cleanly\n- Free of distortion, photorealistic, high resolution, studio-quality product photography\n\nLAYOUT:\nOne single image containing all items. Garments large, the accessories that are really visible on the subject beside them, each big enough to read its details. Nothing overlaps, nothing is cut off by the image edges.\n\nBACKGROUND:\nPure solid white background (#FFFFFF). No shadows unless soft natural grounding shadow directly beneath the item. No reflections, no gradients, no environmental elements.\n\nLIGHTING:\nSoft studio lighting, even exposure, no dramatic shadows, accurate color reproduction, true-to-life material rendering.\n\nSTRICT RULES:\n- Do NOT include the model or body parts.\n- Do NOT merge multiple items into one object. Separate each item individually.\n- Show each item exactly once. Before drawing an item, point to where it is worn in the image; if you cannot, leave it out. Never add glasses, bags, hats, belts, shoes or extra jewelry that the subject is not wearing. A pendant or chain appears only once.\n- Maintain 99% visual accuracy compared to the original image.\n- Do NOT stylize. No CGI look. No artistic reinterpretation. No texture smoothing. No text or labels.\n\nAVOID:\nblurry, distorted shape, warped fabric, incorrect color, missing details, artificial shine, over-smoothing, CGI, illustration, cartoon, rendering artifacts, merged objects, incomplete garment, cut-off edges.";
const flatting = new WeakMap();
function flatBox(l) {
  popup("Bộ đồ đã tách", '<img id="flatPic" alt="" style="display:block;max-width:100%;max-height:60vh;margin:auto"><small>Mọi ảnh trong bộ mặc theo ảnh này. Thấy sai thì bấm tách lại, lần chạy sau tốn thêm một lượt vẽ.</small><button id="flatNew">Tách lại ở lần chạy sau</button>');
  $("flatPic").src = l.flat; if (typeof l.plate === "string") { const b = btn("Lấy lại phông trống ở lần chạy sau", () => { l.plate = undefined; autosaveSoon(); modal.close(); }), i = new Image(); i.src = l.plate; i.style.cssText = "display:block;max-width:100%;max-height:30vh;margin:8px auto"; $("flatNew").after(i, b); }
  $("flatNew").onclick = () => { l.flat = undefined; autosaveSoon(); modal.close(); setPanel(); };
}
// Vẽ ảnh tách đồ trên nền trắng từ một ảnh có người mặc
async function flatPaint(im, near, o, signal) {
  const run = async (src, more) => {
    // Đưa về một trong ba khổ AI vẽ được, thiếu bao nhiêu thêm trắng bấy nhiêu
    const m0 = asCanvas(src), r = m0.width / m0.height, R = [1, 1.5, 1 / 1.5].reduce((p, q) => (Math.abs(Math.log(q / r)) < Math.abs(Math.log(p / r)) ? q : p)), W = Math.round(Math.max(m0.width, m0.height * R)), H = Math.round(W / R), c = make(W, H), g = ctx(c);
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(m0, ((W - m0.width) / 2) | 0, ((H - m0.height) / 2) | 0);
    return asCanvas(await paintAI(c, { model: o.model, grade: o.grade, res: o.res, prompt: "TASK: create a NEW image, a flat-lay product sheet of the clothes on a pure white background. The attached photo is only the source to look at. Do not return the photo, do not crop, zoom or retouch it. No person, no face, no hair, no hands, no photo backdrop anywhere in the output.\n\n" + FLATASK + "\n\nKeep a white margin of at least 6% on every side." + (near.length ? " The other images are close-up crops of the same outfit, use them only for detail." : "") + (o.more || "") + more, samples: near, free: true, raw: true, rules: "" }, signal || AbortSignal.timeout(360000)));
  };
  let pic = await run(im, ""), bad = await notSheet(pic);
  if (bad) { // Che mặt người mẫu, giữ nguyên phụ kiện, rồi vẽ lại một lần
    const src = scalePic(im); try { const g = ctx(src); g.fillStyle = "#c9c9c9"; for (const f of await meshAll(im)) { g.beginPath(); g.ellipse(f.x, f.y, f.w * 0.47, f.h * 0.5, 0, 0, 7); g.fill(); } } catch {}
    pic = await run(src, "\n\nThe previous attempt failed because it returned the photo itself. The output must be only separate garments and accessories laid on white."); bad = await notSheet(pic);
  }
  if (bad) throw Error("AI trả về " + bad + " chứ không phải bộ đồ tách rời, nên app không lưu. Bấm tách lại hoặc tải bộ đồ lên");
  return flatApart(asCanvas(limit(pic, 1536))).toDataURL("image/jpeg", 0.88);
}
// Ảnh tách đồ đúng: bốn mép gần như trắng, không có mặt người. Trả về lý do nếu sai
async function notSheet(im) {
  const w = 200, h = Math.max(20, Math.round((200 * im.height) / im.width)), d = pixels(scalePic(im, w, h)); let n = 0, ok = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 5 || y < 5 || x >= w - 5 || y >= h - 5) { const i = 4 * (y * w + x), a = Math.max(d[i], d[i + 1], d[i + 2]), b = Math.min(d[i], d[i + 1], d[i + 2]); n++; if (b > 222 && a - b < 16) ok++; }
  if (ok < n * 0.75) return "ảnh có phông nền"; try { if ((await meshAll(asCanvas(im))).some((f) => f.w > im.width * 0.08)) return "ảnh có người"; } catch {} return "";
}
// Phụ kiện vẽ dính vào áo, váy trong ảnh tách đồ thì cắt rời ra, để AI không coi nó là một phần của váy
function flatApart(c) {
  const k = 512 / Math.max(c.width, c.height), w = Math.round(c.width * k), h = Math.round(c.height * k), n = w * h, d = pixels(stretch(c, w, h)), on = new Uint8Array(n);
  for (let i = 0; i < n; i++) on[i] = Math.min(d[4 * i], d[4 * i + 1], d[4 * i + 2]) < 236 || Math.max(d[4 * i], d[4 * i + 1], d[4 * i + 2]) - Math.min(d[4 * i], d[4 * i + 1], d[4 * i + 2]) > 14 ? 1 : 0;
  const group = (a) => { const id = new Int32Array(n).fill(-1), L = []; for (let s = 0; s < n; s++) { if (!a[s] || id[s] >= 0) continue; const q = [s]; id[s] = L.length; for (let t = 0; t < q.length; t++) { const i = q[t], x = i % w; for (const v of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (v >= 0 && v < n && a[v] && id[v] < 0) { id[v] = L.length; q.push(v); } } L.push(q); } return { id, L }; };
  // Bào mòn rồi nở lại: phần thò ra mảnh hơn thân áo váy sẽ rụng
  const r = 13, pass = (a, want) => { let b = a; for (const [step, len, m] of [[1, h, w], [w, w, h]]) { const o = new Uint8Array(n).fill(want ? 0 : 1); for (let l = 0; l < len; l++) { const at = step === 1 ? l * w : l; let run = -1e9; for (let i = 0; i < m; i++) { if (b[at + i * step] === (want ? 1 : 0)) run = i; if (i - run <= r) o[at + i * step] = want ? 1 : 0; } run = 1e9; for (let i = m - 1; i >= 0; i--) { if (b[at + i * step] === (want ? 1 : 0)) run = i; if (run - i <= r) o[at + i * step] = want ? 1 : 0; } } b = o; } return b; };
  const body = pass(pass(on, 0), 1), all = group(on), big = Math.max(...all.L.map((q) => q.length), 1); let cut = null;
  for (const q of all.L) { if (q.length < big * 0.3) continue; const mean = [0, 0, 0]; let c0 = 0; for (const i of q) if (body[i]) { c0++; for (let t = 0; t < 3; t++) mean[t] += d[4 * i + t]; } if (!c0) continue; for (let t = 0; t < 3; t++) mean[t] /= c0;
    const gap = (i) => Math.hypot(d[4 * i] - mean[0], d[4 * i + 1] - mean[1], d[4 * i + 2] - mean[2]), far = (i) => gap(i) > 62, out = new Uint8Array(n); for (const i of q) if (!body[i]) out[i] = 1;
    for (const p of group(out).L) { const odd = p.filter(far).length; if (odd < n * 0.0008 || odd < p.length * 0.45) continue; cut ??= new Uint8Array(n); const by = (i) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const v = i + y * w + x; if (v >= 0 && v < n && !far(v) && on[v] && Math.abs((v % w) - (i % w)) <= 4) cut[v] = 1; } }; for (const i of p) if (!far(i)) by(i); } }
  if (!cut) return c;
  const z = scalePic(c), g = ctx(z), s = c.width / w; g.fillStyle = "#fff"; for (let i = 0; i < n; i++) if (cut[i]) g.fillRect((i % w) * s - s * 0.6, ((i / w) | 0) * s - s * 0.6, s * 2.2, s * 2.2); return z;
}
async function flatOf(l, master, near, o) {
  if (typeof l.flat === "string") return read2(l.flat);
  if (!flatting.has(l)) flatting.set(l, (async () => {
    l.flat = await flatPaint(await decode(await read(master)), near, o); autosaveSoon(); return l.flat; })());
  try { return await read2(await flatting.get(l)); } finally { flatting.delete(l); }
}
const read2 = async (u) => toBlob(flatApart(asCanvas(await decode(u))), "image/jpeg");
// Hai bên khung là phông: giống ảnh gốc hơn hẳn ảnh chuẩn thì AI chưa đổi phông
function oldScene(src, r, master) {
  const px = (c) => pixels(stretch(asCanvas(c), 40, 60)), A = px(src), B = px(r), C = px(master); let same = 0, far = 0, n = 0;
  for (let y = 3; y < 38; y++) for (let x = 2; x < 38; x++) if (x < 9 || x > 30) { const i = 4 * (y * 40 + x); n++; for (let k = 0; k < 3; k++) { same += Math.abs(A[i + k] - B[i + k]); far += Math.abs(C[i + k] - B[i + k]); } }
  same /= 3 * n; far /= 3 * n; return far > 30 && same < far * 0.6;
}
// Đối chiếu với ảnh tách đồ, thiếu món nào thì nhờ AI thêm đúng món đó, một lần
const MISSASK = 'Ảnh 1 là các món đồ và phụ kiện đã tách riêng. Ảnh 2 là người mẫu gốc đang đeo đủ các món đó. Ảnh 3 là ảnh vừa làm. Nhìn kỹ từng cổ tay, cổ, tai, đầu, eo, bàn tay trong ảnh 3 và tìm món của ảnh 1 bị thiếu hẳn. Món bị tóc hoặc dáng che, hay nằm ngoài khung thì không tính là thiếu. Trả về đúng một đối tượng JSON: {"thieu":[{"mon":"tên món, màu, dáng","cho":"vị trí cần đeo trong ảnh 3, nói theo bên trái hoặc phải của khung hình"}]}. Đủ hết thì "thieu" là mảng rỗng.';
async function addMissing(pic, q, o, j, stage) {
  if (!o.flatFirst || pic.shot) return pic; const flat = q.samples[0]; let list = [];
  try { stage("Kiểm tra đủ phụ kiện"); const t = await askVision(MISSASK, [asCanvas(await decode(await read(flat))), asCanvas(o.master), asCanvas(pic)], j.signal); list = (JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)).thieu || []).filter((x) => x?.mon).slice(0, 4); } catch (e) { if (j.signal.aborted) throw e; }
  if (!list.length) return pic;
  try {
    stage("AI đeo thêm: " + list.map((x) => x.mon).join(", ").slice(0, 60));
    const ask = "Ảnh đầu tiên đã đúng, giữ y nguyên toàn bộ: người, mặt, tóc, dáng, tay, áo, váy, họa tiết, phông, ánh sáng, khung hình. CHỈ THÊM các món còn thiếu, lấy đúng hình dáng, màu, chất liệu từ ảnh thứ hai:\n" + list.map((x) => "- " + x.mon + (x.cho ? ": " + x.cho : "")).join("\n") + "\nMỗi món một cái, đúng cỡ thật, ôm theo cơ thể, có bóng tiếp xúc tự nhiên. Không đổi gì khác.";
    const b = await paintLocked(asCanvas(pic), { ...q, ready: undefined, samples: [flat], prompt: ask }, { ...o, faces: [] }, j.signal, stage); return b.shot || !(await sameWho(asCanvas(pic), b, o)) ? pic : b;
  } catch (e) { if (j.signal.aborted) throw e; return pic; }
}
const trueIn = window.paintTrue;
window.paintTrue = async function (src, q, o, j, stage) {
  if (o.exact && !o.draft) {
    const a = await bodyTrue(asCanvas(await paintChecked(src, q, o, j, stage)), asCanvas(src), stage); if (!(a.off > 0.15)) return a;
    stage("Tỉ lệ cơ thể lệch nhiều, đang vẽ lại"); const b = await bodyTrue(asCanvas(await paintChecked(src, { ...q, ready: undefined, prompt: q.prompt + "\n\nLẦN TRƯỚC BỊ LỖI: " + a.body + ". Giữ đúng bề ngang vai, độ dài cánh tay, thân và chân của người trong ảnh đầu tiên." }, o, j, stage)), asCanvas(src), stage); return b.off > a.off ? a : b;
  }
  return paintChecked(src, q, o, j, stage);
};
async function paintChecked(src, q, o, j, stage) {
  if (!o.draft) {
    const a = await trueIn(src, q, o, j, stage); if (!o.exact || !o.master) return a; if (!oldScene(src, a, o.master)) return addMissing(a, q, o, j, stage);
    stage("AI còn giữ phông cũ, đang vẽ lại"); const b = await trueIn(src, { ...q, ready: undefined, prompt: q.prompt + "\n\nLẦN TRƯỚC BỊ LỖI: kết quả còn nguyên phông cũ của ảnh đầu tiên. Lần này xóa sạch nền cũ, dựng đúng phông của ảnh chuẩn." }, o, j, stage); if (oldScene(src, b, o.master)) b.shot = b.shot || "AI còn giữ phông cũ, nên chạy lại"; return b.shot ? b : addMissing(b, q, o, j, stage);
  }
  const a = await paintLocked(o.draft.pic, { ...q, samples: [await toBlob(limit(src, 2048), "image/jpeg"), ...q.samples] }, o, j.signal, stage); if (await sameWho(src, a, o)) return a;
  stage("AI vẽ sai người, đang vẽ lại không dùng bản ghép"); o.draft.off = true; return trueIn(src, { ...q, prompt: q.prompt.replace(o.want, o.plain) }, o, j, stage);
}
const finishExact = window.finishImage;
window.finishImage = async function (j, stage, p, src, pic, o) {
  // Viền đệm mờ còn sót ở đáy ảnh AI: vẽ lại trước khi phóng to và ghép
  if (!o.raw && !o.framed && !o.mask && !o.lightOnly && footBlur(asCanvas(pic), true) && !footBlur(asCanvas(src), true)) try { stage("Đáy ảnh bị nhòe, AI vẽ lại phần chân"); const c = asCanvas(pic); await mendFoot(c, { ...o, soft: true }, j.signal); if (c !== pic) pic = Object.assign(c, { shot: pic.shot, who: pic.who, ring: pic.ring, reframed: pic.reframed, body: pic.body }); } catch (e) { if (j.signal.aborted || e.halt) throw e; console.warn(e); }
  const r = await finishExact(j, stage, p, src, pic, o); if (!o.exact || o.framed) return r;
  // Ảnh phải ghép viền hay cắt mép thì bỏ bước dán đồ, nhưng phông chung vẫn phải trải, không thì lệch cả bộ
  if (pic.reframed || pic.who || pic.ring) { if (o.plate) try { stage("Trải phông chung của bộ ảnh"); await evenBack(r[0], o.plate); } catch (e) { if (j.signal.aborted) throw e; r[1].push("Chưa trải được phông chung: " + e.message); } return r; }
  try { const orig = asCanvas(await decode(p.layers[0].src)); r[1].push(...(o.kit === "ai" ? await aiBack(r[0], orig, o, stage, j.signal) : await exactBack(r[0], orig, o.kit, stage))); if (pic.body) r[1].push(pic.body); j.handWarn = [pic.off > 0.15 && pic.body, o.warn].filter(Boolean).join(". ") || undefined; } catch (e) { if (j.signal.aborted) throw e; r[1].push("Chưa trả được nét thật: " + e.message); }
  return r;
};
const masterPics = new WeakMap();
// Ảnh gửi kèm: cả ảnh chuẩn, rồi hai ảnh cắt gần để thấy rõ phụ kiện và vải. Mặt được làm mờ để AI không chép nét biểu cảm
function masterOf(p) {
  const l = topLayer(p), key = JSON.stringify([p.tune, p.grade]), old = masterPics.get(l); if (old?.key === key) return old.job;
  const job = (async () => {
    const c = trimBands(await full(p)), small = asCanvas(limit(c, 1600)), k = c.width / small.width, F = (await meshAll(small)).filter((f) => f.h > small.height * 0.03).map((f) => ({ x: f.x * k, y: f.y * k, w: f.w * k, h: f.h * k }));
    const z = stretch(c, c.width, c.height), g = ctx(z);
    for (const f of F) { const r = Math.round(f.w * 0.16), a = Math.round(f.w * 1.6), b = Math.round(f.h * 1.6), t = make(a, b), q = ctx(t), x = Math.round(f.x - a / 2), y = Math.round(f.y - b / 2); q.filter = "blur(" + Math.round(r / 3) + "px)"; q.beginPath(); q.ellipse(a / 2, b / 2, f.w * 0.4, f.h * 0.42, 0, 0, 7); q.fill(); q.globalCompositeOperation = "source-in"; q.filter = "blur(" + r + "px)"; q.drawImage(c, -x, -y); g.drawImage(t, x, y); }
    const cut = async (x, y, u, v) => { x = Math.max(0, x); y = Math.max(0, y); u = Math.min(c.width, u); v = Math.min(c.height, v); if (u - x < 80 || v - y < 80) return null; const t = make(Math.round(u - x), Math.round(v - y)); ctx(t).drawImage(z, -Math.round(x), -Math.round(y)); return toBlob(limit(t, 1280), "image/jpeg"); };
    let kit = null; try { kit = await kitOf(c); } catch (e) { console.warn(e); }
    const f = F.length === 1 && F[0], near = f ? [await cut(f.x - f.w * 1.9, f.y - f.h * 1.3, f.x + f.w * 1.9, f.y + f.h * 2.1), await cut(f.x - f.w * 2.6, f.y + f.h * 1.1, f.x + f.w * 2.6, f.y + f.h * 5.4)].filter(Boolean) : [];
    let wrist = null; try { wrist = await wristOf(c, kit); } catch (e) { console.warn(e); }
    return { kit, wrist, pic: asCanvas(limit(c, 2048)), head: near[0], top: c.cutTop || 0, fullH: c.fullH || c.height, w: c.width, h: c.height, read: limit(c, 1600), samples: [await toBlob(limit(z, 2048), "image/jpeg"), ...(kit ? [await toBlob(kit.sheet, "image/jpeg"), ...near.slice(0, 1)] : near)] };
  })();
  masterPics.set(l, { key, job }); job.catch(() => masterPics.delete(l)); return job;
}
const exactWant = (n, look, drafted, sheet) => drafted ? draftWant(n, look, sheet) : "CHÉP Y HỆT ẢNH CHUẨN. Ảnh đầu tiên là ảnh phải chỉnh, chỉ lấy từ đó: người, gương mặt, tóc, dáng, khung hình. Ảnh thứ hai là ẢNH CHUẨN khách đã duyệt" + (n > 1 ? ", " + (n - 1) + " ảnh kế tiếp là ảnh cắt gần của chính ảnh chuẩn" + (sheet ? ", trong đó có tấm nền trắng bày riêng từng món đồ và phụ kiện, hãy mặc đúng những món đó" : "") + " để thấy rõ phụ kiện và vải" : "") + ". Mặt trong ảnh chuẩn đã làm mờ có chủ ý, không chép phần mờ đó.\nKết quả phải như hai tấm bấm máy liền nhau trong cùng một buổi chụp: cùng một bộ đồ thật, cùng phụ kiện thật, cùng phông thật, cùng đèn, chỉ khác dáng.\n1. Trang phục: mặc đúng từng món của ảnh chuẩn, đúng kiểu, màu, chất vải, họa tiết (hình, cỡ, mật độ), đường may, độ dài. Không thiết kế lại, không thay bằng món na ná.\n2. Phụ kiện: đủ và đúng từng món của ảnh chuẩn, đúng hình dáng, màu, đeo đúng bên của người mẫu. Không thêm món mới. Chỉ khuất khi dáng của ảnh đầu tiên che mất. Món đội hoặc đeo trên đầu thì đặt lên đúng kiểu tóc của ảnh đầu tiên.\n3. Bỏ hết áo, váy, trang sức, túi và đạo cụ cũ của ảnh đầu tiên, trừ món cũng có trong ảnh chuẩn.\n4. Phông, đạo cụ nền, hướng sáng, tông màu, độ tương phản: đúng như ảnh chuẩn. Phông phủ kín tới bốn mép, không vạch ngang, không dải mờ.\nPhần của bộ đồ không thấy trong ảnh chuẩn thì nối tiếp đơn giản đúng món đó, không nghĩ thêm chi tiết." + (look ? "\nMô tả ảnh chuẩn để đối chiếu, chỗ nào khác ảnh thì theo ảnh:\n" + look : "");
const draftWant = (n, look, sheet) => "HOÀN THIỆN BẢN GHÉP. Ảnh đầu tiên là bản ghép thô: phông, bộ đồ và dây chuyền là điểm ảnh thật cắt từ ẢNH CHUẨN, đã đặt đúng chỗ lên người mẫu. Ảnh thứ hai là ảnh chụp gốc của người mẫu, chỉ dùng để xem gương mặt, tóc, dáng, tay. Ảnh thứ ba là ẢNH CHUẨN khách đã duyệt" + (n > 1 ? ", " + (n - 1) + " ảnh kế tiếp là ảnh cắt gần của ảnh chuẩn" + (sheet ? ", trong đó có tấm nền trắng bày riêng từng món đồ và phụ kiện, hãy mặc đúng những món đó" : "") : "") + ". Mặt trong ảnh chuẩn đã làm mờ có chủ ý.\nViệc phải làm, chỉ sửa chỗ ghép còn thô, không vẽ lại từ đầu:\n1. Bộ đồ đang có trong ảnh đầu tiên giữ nguyên tại chỗ: đúng từng họa tiết, vị trí họa tiết, màu, nếp vải, đường may, viền áo và gấu váy. Chỉ nắn nhẹ mép cho ôm người.\n2. Mảng màu da phẳng là chỗ áo cũ đã bỏ: vẽ thành vai, cánh tay, cổ, chân trần thật, liền da, đúng dáng tay của ảnh thứ hai. Mảnh áo, váy cũ còn sót thì xóa hẳn, trả về phông hoặc da.\n3. Thêm đủ phụ kiện của ảnh chuẩn còn thiếu: đúng hình dáng, màu, cỡ, đeo đúng bên của người mẫu, chỉ khuất khi dáng che mất. Món đội đầu đặt vừa đầu và tóc. Mỗi món chỉ có một cái. Bỏ trang sức cũ của ảnh thứ hai.\n4. Phông giữ đúng màu và vân, phủ kín bốn mép. Xóa hết vệt bóng của người trên phông, ánh sáng trên người cùng hướng đèn với ảnh chuẩn.\n5. Ánh sáng và tông màu trên người theo ảnh chuẩn, không còn mép cắt dán. Gương mặt, tóc, dáng, bàn tay giữ y nguyên." + (look ? "\nMô tả ảnh chuẩn để đối chiếu, chỗ nào khác ảnh thì theo ảnh:\n" + look : "");
// Cách ghép: "ai" để AI mặc bộ đồ đã tách lên người, "dan" dán điểm ảnh đồ thật sau khi AI vẽ
let joinHow = localStorage.lumiJoin === "dan" ? "dan" : "ai";
const joinWant = (n, look) => "MẶC BỘ ĐỒ ĐÃ TÁCH LÊN NGƯỜI. Ảnh đầu tiên là ảnh phải chỉnh: giữ y nguyên người, gương mặt, tóc, dáng, tay, khung hình. Ảnh thứ hai là BỘ ĐỒ VÀ PHỤ KIỆN đã tách riêng trên nền trắng. Ảnh thứ ba là ẢNH CHUẨN cho thấy bộ đồ đó khi mặc, phông và ánh sáng" + (n > 2 ? ", " + (n - 2) + " ảnh kế tiếp là ảnh cắt gần của ảnh chuẩn" : "") + ". Mặt trong ảnh chuẩn đã làm mờ có chủ ý.\n1. Cởi hết áo, váy, áo khoác, trang sức cũ của ảnh đầu tiên. Mặc đúng từng món của ảnh thứ hai: đúng kiểu, màu, chất vải, đường may, độ dài. Họa tiết phải đúng hình, đúng cỡ, đúng mật độ và đúng vị trí trên áo như ảnh thứ ba, không phóng to, không vẽ hình mới.\n2. Đeo đủ từng phụ kiện, đúng hình dáng, màu, cỡ, mỗi món một cái. Món đeo tay phải ở đúng bên khung hình như ảnh thứ ba: ở cổ tay bên phải khung hình thì vẫn đeo ở cổ tay bên phải khung hình, dù tay đó giơ lên hay hạ xuống. Chỉ khuất khi dáng che mất.\n3. Vải ôm và nhăn tự nhiên theo dáng của ảnh đầu tiên. Vai, tay, chân lộ ra là da thật liền mạch. Hông, đùi và chân giữ đúng hướng, đúng khoảng cách như ảnh đầu tiên, mép dưới ảnh cắt ngang chân ở đúng chỗ cũ. Người đang đứng thì vẫn đứng, không gập gối, không bắt chéo chân, không ngồi, không nghiêng thêm.\n4. PHÔNG BẮT BUỘC ĐỔI: xóa toàn bộ nền cũ của ảnh đầu tiên (tường, sàn, kệ, cửa kính, đồ vật phía sau), thay bằng đúng phông của ảnh thứ ba. Hướng đèn, tông màu cũng theo ảnh thứ ba, phủ kín bốn mép, không vạch ngang, không dải mờ.\nKhông thiết kế lại, không thay bằng món na ná, không thêm bớt món nào." + (look ? "\nMô tả ảnh chuẩn để đối chiếu, chỗ nào khác ảnh thì theo ảnh:\n" + look : "");
const looking = new WeakMap();
// Ảnh chuẩn chỉ đọc một lần, các ảnh trong bộ dùng chung. Có hạn giờ riêng để dừng một ảnh không làm hỏng ảnh khác
async function lookOf(l, pic) {
  if (typeof l.look === "string") return l.look;
  if (!looking.has(l)) looking.set(l, askVision(LOOKASK, [pic], AbortSignal.timeout(120000)).then((t) => { l.look = t.trim().slice(0, 3000); autosaveSoon(); return l.look; }));
  try { return await looking.get(l); } finally { looking.delete(l); }
}
const exactList = () => { const p = current(); return photos.filter((q) => q !== p && (selection.size ? selection.has(q) : q.layers.length === 1)); };
function copyExact() {
  if (!current()) return msg("Hãy mở ảnh trước");
  const p = current(), l = topLayer(p), list = exactList();
  if (!p.pos) return msg("Ảnh đang xem chưa chỉnh. Mở ảnh kết quả đã ưng rồi bấm lại nút này");
  if (!list.length) return msg("Giữ Ctrl bấm chọn các ảnh muốn làm giống ảnh này");
  if (!needKey(readMode !== "tat")) return;
  const m = imageModel(), how = readMode;
  const o = { title: "Giống " + p.name.replace(/\.[^.]+$/, ""), exact: true, scene: true, newWear: true, want: "", rules: "- Giữ nguyên khuôn mặt, tóc và cơ thể của mọi người.\n- Giữ đúng dáng đứng ngồi, vị trí tay chân và góc quay đầu.\n- Đặt người đúng vị trí, đúng cỡ và đúng mép cắt như ảnh gốc.", refNote: "Không chép dáng, nét mặt, chữ hay logo nằm ngoài trang phục từ ảnh chuẩn.", model: m, grade: $("grade").value, res: +res || 2048, samples: [], hide: [], read: how, finish: +finish, engine: held.postModel || "real", face: keep, zone: faceZone, light: faceLight, force: faceForce, keepZones: [], clean: false };
  lastRun = () => copyRun(p, l, list, o); lastRun();
}
function copyRun(p, l, list, o) {
  const ai = joinHow === "ai", first = typeof l.flat === "string" ? 0 : 1, more = first + (ai && typeof l.plate !== "string" ? 1 : 0), left = o.read === "tat" ? 0 : list.filter((q) => savedReading(q, q.layers[0], o.read) === null).length;
  if (!askCost(list.length * (ai ? 3 : 1) + more, 1, left + (o.read !== "tat" && typeof l.look !== "string" ? 1 : 0), 1, o.read === "tat" ? 0 : list.length - left)) { if ($("cN")) {
    $("cN").textContent = list.length + " ảnh"; $("cM").textContent += (ai ? " · mỗi ảnh 2 lượt vẽ, thêm 1 lượt cho mỗi bàn tay không chạm mặt, tay nào bị lỗi tự vẽ lại thêm 1 lượt" : "") + (more ? " · thêm " + more + " lượt tách đồ" + (ai ? " và phông" : "") + ", chỉ lần đầu" : "");
    $("cNow").before(picker("Cách ghép đồ", [["ai", "AI ghép từ ảnh tách đồ"], ["dan", "Dán đồ thật (thử nghiệm)"]], joinHow, (v) => { localStorage.lumiJoin = joinHow = v; modal.close(); copyRun(p, l, list, o); })); if (!first) $("cNow").before(btn("Xem ảnh tách đồ", () => flatBox(l)));
  } return; }
  o = { ...o, join: joinHow };
  const pics = masterOf(p); pics.catch(() => {});
  for (const q of list) enqueue(q, o.title, async (j, st) => {
    // Luôn đi từ ảnh gốc: lớp kết quả cũ mang đồ và phông khác
    if (q.pos) j.from = { src: q.layers[0].src, tune: zero(), grade: undefined };
    st("Tách trang phục và phụ kiện của ảnh chuẩn"); const M = await pics; let look = "", draft = null;
    if (o.read !== "tat") try { look = await lookOf(l, M.read); } catch (e) { if (j.signal.aborted) throw e; msg("AI chưa đọc được ảnh chuẩn, chạy bằng ảnh: " + e.message); }
    if (o.join !== "ai" && M.kit) try { st("Ướm đồ lên " + q.name); draft = await draftOf(M.kit, asCanvas(await decode(q.layers[0].src))); } catch (e) { if (j.signal.aborted) throw e; console.warn(e); }
    let samples = [...M.samples], apart = false; try { st("AI tách riêng bộ đồ và phụ kiện"); const flat = await flatOf(l, M.samples[0], M.samples.slice(1), o); apart = true; o.join === "ai" ? samples.unshift(flat) : samples.splice(1, 0, flat); } catch (e) { if (j.signal.aborted || e.halt) throw e; msg("Chưa tách được bộ đồ ra ảnh riêng, chạy bằng ảnh chuẩn: " + e.message); }
    if (j.signal.aborted) throw Error("Đã dừng"); let parts = null; if (o.join === "ai" && apart) try { parts = await partSheet(samples[0]); } catch (e) { console.warn(e); } let watch = null; if (parts && M.wrist) try { watch = await watchPics(M.wrist.pic, parts); } catch (e) { console.warn(e); }
    let plate = null; if (o.join === "ai" && apart) try { st("Lấy phông trống của ảnh chuẩn"); plate = await plateOf(l, M, o); } catch (e) { if (j.signal.aborted || e.halt) throw e; msg("Chưa lấy được phông trống, dùng phông AI vẽ: " + e.message); }
    if (j.signal.aborted) throw Error("Đã dừng"); const n = samples.length, plain = o.join === "ai" && apart ? joinWant(n, look) + (M.wrist?.side ? "\nĐồng hồ hoặc vòng tay đeo ở cổ tay " + M.wrist.side.toUpperCase() + " của người mẫu, cổ tay kia để trần." : "") + "\nDây chuyền cũ người mẫu đang đeo trong ảnh đầu tiên phải tháo ra hết, chỉ đeo đúng số dây có trong bộ đồ mẫu. Nhẫn trên ngón tay giữ nguyên." : exactWant(n, look, false, !!M.kit);
    try { await editJob(j, st, q, { ...o, samples, kit: o.join === "ai" ? "ai" : M.kit, flatFirst: o.join === "ai" && apart, flatPic: o.join === "ai" && apart ? samples[0] : null, nearPic: M.head, wristPic: M.wrist && (watch?.hand || M.wrist.pic), wristSide: M.wrist?.side, partPic: watch?.wear || parts, plate, master: asCanvas(limit(asCanvas(await decode(await read(M.samples[0]))), 1400)), draft, plain, want: draft ? exactWant(n, look, true, true) : plain }); } finally { if (draft) draft.pic.width = 1; }
  }).edit = true;
}
// Ảnh AI đang xem: thay các bàn tay bằng tay thật của ảnh chụp, chạy trên máy, không tốn lượt vẽ
function realHands() {
  const p = current(); if (!p?.pos) return msg("Mở ảnh kết quả trước");
  enqueue(p, "Tay thật", async (j, st) => { st("Thay bàn tay thật của ảnh gốc"); const c = asCanvas(await full(p)), l = topLayer(p), z = make(c.width, c.height); ctx(z).drawImage(c, 0, 0); const r = await restoreHands(z, asCanvas(await decode(p.layers[0].src)), { light: "vua" }); if (j.signal.aborted) throw Error("Đã dừng"); if (!r.done) return msg(r.notes[0] || "Chưa thay được bàn tay nào"); layer(p, "Tay thật", z.toDataURL("image/jpeg", 0.95)); const n = p.layers.at(-1); for (const k of ["flat", "plate", "look"]) if (l[k] !== undefined) n[k] = l[k]; await show(index); autosaveSoon(); msg("Đã thay " + r.done + " bàn tay" + (r.notes.length ? " · " + r.notes.join(" · ") : "")); });
}
// Tự đo mặt để đổ bóng đúng chỗ rồi trải phông chung lên ảnh đã có
async function evenBack(res, plate) {
  const s = asCanvas(limit(res, 1600)), k = res.width / s.width, f = (await meshAll(s)).filter((v) => v.h > s.height * 0.03).sort((a, b) => b.h - a.h)[0];
  await layPlate(res, plate.pic, f ? plate.shade : null, f && { x: f.x * k, y: f.y * k, h: f.h * k });
}
// Ảnh chuẩn của bộ: ảnh đang xem nếu đã có phông trống, không thì ảnh mà nó được làm giống theo
function backMaster() {
  const p = current(); if (!p?.pos) return null; const has = (q) => typeof topLayer(q).plate === "string"; if (has(p)) return p;
  const from = p.layers.slice(1, p.pos + 1).map((l) => l.title).filter((t) => t.startsWith("Giống ")).pop();
  return (from && photos.find((q) => q.pos && has(q) && "Giống " + q.name.replace(/\.[^.]+$/, "") === from)) || p;
}
const backList = (m) => { const t = "Giống " + m.name.replace(/\.[^.]+$/, ""); return photos.filter((q) => q.pos && (q === m || (selection.size ? selection.has(q) : q.layers.slice(1, q.pos + 1).some((l) => l.title === t)))); };
function sameBack() {
  const p = backMaster(); if (!p) return msg("Mở ảnh kết quả có phông đã ưng trước, rồi bấm lại");
  const list = backList(p); if (list.length < 2) return msg("Giữ Ctrl bấm chọn các ảnh đã chỉnh muốn dùng chung phông với ảnh này");
  const l = topLayer(p), o = { model: imageModel(), grade: $("grade").value, res: +res || 2048 };
  if (typeof l.plate === "string") return backRun(p, l, list, o);
  if (!needKey(false)) return; lastRun = () => { if (askCost(1, 1, 0, 1)) backRun(p, l, list, o); else if ($("cM")) { $("cN").textContent = list.length + " ảnh"; $("cM").textContent += " · chỉ 1 lượt vẽ để lấy phông trống, dùng cho cả bộ"; $("cNight").hidden = true; } }; lastRun();
}
function backRun(p, l, list, o) {
  let pics; const M = () => (pics ||= full(p).then((z) => { const c = trimBands(z); return { pic: asCanvas(limit(c, 2048)), top: c.cutTop || 0, fullH: c.fullH || c.height, w: c.width, h: c.height }; }));
  M().catch(() => {});
  for (const q of list) enqueue(q, "Phông chung", async (j, st) => {
    st("Lấy phông trống của ảnh chuẩn"); const plate = await plateOf(l, await M(), o); if (j.signal.aborted) throw Error("Đã dừng");
    st("Trải phông chung của bộ ảnh"); const c = asCanvas(await full(q)), z = make(c.width, c.height), old = topLayer(q); ctx(z).drawImage(c, 0, 0); await evenBack(z, plate); if (j.signal.aborted) throw Error("Đã dừng");
    const at = q.layers.length; await addLayer(q, "Phông chung", z); z.width = 1; const n = q.layers[at]; if (n) for (const k of ["flat", "plate", "look"]) if (old[k] !== undefined) n[k] = old[k]; autosaveSoon();
  });
}
// Ảnh kết quả đã lỡ có dải nhòe ở đáy: vẽ lại riêng dải đó
const footSeen = new WeakMap();
function footBad(p) { const l = topLayer(p), v = views.get(l.src); if (!footSeen.has(l) && v) footSeen.set(l, !!footBlur(v.pic)); return footSeen.get(l); }
function footFix() {
  const p = current(); if (!p?.pos || !needKey(false)) return;
  lastRun = () => { if (!askCost(1, 1, 0, 0)) { if ($("cNight")) $("cNight").hidden = true; return; } const o = { model: imageModel(), grade: $("grade").value }; enqueue(p, "Sửa đáy ảnh", async (j, st) => { st("AI vẽ lại phần đáy bị nhòe"); const c = asCanvas(await full(p)), z = make(c.width, c.height), old = topLayer(p); ctx(z).drawImage(c, 0, 0); const r = await mendFoot(z, o, j.signal); if (j.signal.aborted) throw Error("Đã dừng"); if (!r) return msg("Đáy ảnh này không bị nhòe"); const at = p.layers.length; await addLayer(p, "Sửa đáy ảnh", z); const n = p.layers[at]; if (n) for (const k of ["flat", "plate", "look"]) if (old[k] !== undefined) n[k] = old[k]; autosaveSoon(); if (r === 1) msg("AI vẽ lệch nên đáy ảnh chỉ được kéo nối tạm, nên bấm chạy lại"); }); }; lastRun();
}
const exactName = () => { if (!current()?.pos) return "Đồng bộ cả bộ theo một ảnh đã ưng"; const n = exactList().length; return n ? "Làm " + n + " ảnh " + (selection.size ? "đã chọn" : "chưa làm") + " giống hệt ảnh này" : "Chọn ảnh để làm giống hệt ảnh này"; };
{
  const inner = window.toolBlock;
  window.toolBlock = function () {
    const out = inner(), p = current(); if (!p || photos.length < 2) return out;
    const b = btn(exactName(), copyExact); b.className = "stay spread exactTop"; if (!p.pos) { b.title = "Mở ảnh kết quả đã ưng, rồi bấm nút này để làm các ảnh khác giống hệt"; return [b, ...out]; } b.title = "Giữ đúng bộ đồ, phụ kiện, phông và ánh sáng của ảnh đang xem, mỗi ảnh vẫn giữ dáng riêng"; const t = btn("Thay bàn tay thật của ảnh gốc", realHands); t.className = "stay spread"; t.title = "Ngón tay AI vẽ hỏng thì lấy lại đúng bàn tay trong ảnh chụp. Chạy trên máy, không tốn lượt vẽ"; const v = btn("Dùng chung một phông cho cả bộ", sameBack); v.className = "stay spread"; v.title = "Các ảnh đã chỉnh cùng bộ lấy đúng một tấm phông của ảnh chuẩn, bóng đổ theo dáng từng ảnh. Có phông rồi thì chạy trên máy, không tốn lượt vẽ"; if (footBad(p)) { const u = btn("Vẽ lại đáy ảnh bị nhòe", footFix); u.className = "stay spread"; u.title = "Phần chân ở sát đáy bị mờ, AI vẽ lại riêng dải đó, 1 lượt vẽ"; return [u, b, v, t, ...out]; } return [b, v, t, ...out];
  };
}
// Học phần thay đổi màu của ảnh đang xem rồi áp cho các ảnh khác, chạy trên máy
async function spreadLook() {
  const p = current(), others = targets().filter((q) => q !== p); if (!others.length) return msg("Chưa có ảnh khác để áp");
  if (busy) return; let g;
  try { const a = await styleOf(await full(p)), b = await styleOf(await decode(p.layers[0].src)); g = { q: a.q.map((v, i) => v - b.q[i]), z: a.z.map((v, i) => (v[2] && b.z[i][2] ? [v[0] - b.z[i][0], v[1] - b.z[i][1], 1] : [0, 0, 0])), c: a.c / Math.max(2, b.c), s: a.s && b.s ? a.s.map((v, i) => v - b.s[i]) : null, pair: true }; } catch (e) { return msg("Không đọc được màu: " + e.message); }
  runSet("Màu theo " + topLayer(p).title, others, (c) => applyGu(c, g, 1));
}
