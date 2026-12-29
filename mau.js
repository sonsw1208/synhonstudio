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
// Học phần thay đổi màu của ảnh đang xem rồi áp cho các ảnh khác, chạy trên máy
async function spreadLook() {
  const p = current(), others = targets().filter((q) => q !== p); if (!others.length) return msg("Chưa có ảnh khác để áp");
  if (busy) return; let g;
  try { const a = await styleOf(await full(p)), b = await styleOf(await decode(p.layers[0].src)); g = { q: a.q.map((v, i) => v - b.q[i]), z: a.z.map((v, i) => (v[2] && b.z[i][2] ? [v[0] - b.z[i][0], v[1] - b.z[i][1], 1] : [0, 0, 0])), c: a.c / Math.max(2, b.c), s: a.s && b.s ? a.s.map((v, i) => v - b.s[i]) : null, pair: true }; } catch (e) { return msg("Không đọc được màu: " + e.message); }
  runSet("Màu theo " + topLayer(p).title, others, (c) => applyGu(c, g, 1));
}
