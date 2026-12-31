"use strict";
// Synhon 4 · Giữ cỡ cảnh: ảnh AI luôn khớp khung với ảnh gốc
// Chỉ bỏ khóa khi người dùng tự bật mục đổi khung: Mở rộng khung, Khung ảnh, Cỡ người
const freeShot = (o) => !!(o.free || o.pad || o.ratio || /Lùi máy ra|Khung (toàn thân|bán thân|cận mặt)/.test(o.rules || ""));
// Tư thế cũng khóa, trừ khi tự bật một mục chỉnh dáng
const freePose = (o) => /Được (chỉnh nhẹ tay|đổi dáng)|^- Chỉnh dáng:/m.test(o.rules || "");
const POSE = "\n\nTƯ THẾ (bắt buộc, ưu tiên hơn mọi ý khác và hơn ảnh mẫu): giữ y nguyên tư thế từng người trong ảnh đầu tiên: đứng hay ngồi, hướng và độ nghiêng của vai, thân, vị trí từng cánh tay, bàn tay, ngón tay và chân, góc quay và độ nghiêng của đầu, hướng nhìn, nét biểu cảm. Người trong ảnh mẫu làm dáng khác thì bỏ qua dáng đó. Trang phục và đạo cụ mới phải ôm theo tư thế đang có, không đổi dáng để cầm đạo cụ.";
// Tóc khóa khi bật Khóa người, trừ khi tự chọn một kiểu ở mục Tóc của kịch bản
const lockHair = (o) => !o.raw && /Giữ nguyên khuôn mặt, tóc/.test(o.rules || "") && !/^- Tóc:/m.test(o.rules);
const EDGE = "\n\nVIỀN TÓC: chụp thật trước phông mới, không phải cắt dán. Mép tóc và từng sợi tơ hòa thẳng vào phông mới, kẽ giữa các sợi tóc nhìn xuyên thấy đúng màu phông mới. Không còn màu hay ánh sáng của phông cũ ở mép tóc và kẽ tóc, không viền trắng, không quầng sáng, không đường viền cắt.";
const HAIR = "\n\nTÓC (bắt buộc, ưu tiên hơn mọi ý khác và hơn ảnh mẫu): giữ y nguyên kiểu tóc từng người trong ảnh đầu tiên: độ dài, màu, thẳng hay xoăn, buộc, búi hay thả, độ phồng, đường ngôi, mái, chân tóc, tóc nằm trước hay sau vai và vị trí từng lọn lớn. Không thêm mái, không thêm lọn tóc bay, không uốn, không duỗi, không búi hay xõa lại. Tóc của người trong ảnh mẫu và mọi câu tả kiểu tóc khác đều bỏ qua. Tóc phải thật như ảnh chụp gốc: thấy rõ từng sợi và từng lọn, còn đủ vệt bóng, vùng sáng tối trong tóc và độ phồng; không làm mịn, không làm bệt thành mảng, không ép tóc sát đầu. Chỉ được đổi ánh sáng rọi lên tóc." + EDGE;
// Bỏ các ý tả kiểu tóc trong lời của bộ mẫu, giữ ý nói về ánh sáng trên tóc
const noHair = (t) => t.split(/(?<=\.)\s+/).map((s) => {
  const L = s.replace(/\.$/, "").split(/,\s*/), K = L.filter((x) => !/(^|\s)(tóc|mái thưa|sợi buông|lọn)/i.test(x) || (/sáng|bóng/i.test(x) && !/viền|tách/i.test(x)));
  return K.length === L.length ? s : K.length ? K[0][0].toUpperCase() + K.join(", ").slice(1) + "." : "";
}).filter(Boolean).join(" ");
// Độ trùng của vùng tóc trước và sau, 1 là trùng khít. Tóc quá nhỏ trong khung thì không đo
async function hairMatch(a, b) {
  const w = Math.round(a.width * Math.min(1, 768 / Math.max(a.width, a.height))), h = Math.round((w * a.height) / a.width);
  const [A, B] = [alphaOf(await segment(stretch(a, w, h), "hair"), w, h), alphaOf(await segment(stretch(b, w, h), "hair"), w, h)];
  let n = 0, u = 0, s = 0; for (let i = 0; i < A.length; i++) { const p = A[i] > 127, q = B[i] > 127; if (p) s++; if (p && q) n++; if (p || q) u++; }
  return s < w * h * 0.01 ? 1 : n / u;
}
// Google chỉ nhận vài tỉ lệ khung. Ảnh lệch thì nới thêm viền soi gương trước khi gửi, nhận về cắt đúng phần viền đó
function matteBox(w, h) {
  const [a, b] = nearRatio(w, h).split(":"), r = a / b;
  if (Math.abs(w / h / r - 1) < 0.005) return null;
  const W = Math.max(w, h * r), H = Math.max(h, w / r);
  return { W, H, x: (W - w) / 2, y: (H - h) / 2 };
}
// Vẽ ảnh vào ô [x, y, w, h], phần hở quanh ô được soi gương từ mép ảnh
function mirrorIn(g, im, [x, y, w, h]) {
  g.imageSmoothingQuality = "high";
  for (const i of [-1, 1, 0]) for (const j of [-1, 1, 0]) {
    g.save(); g.translate(x + (i ? (i < 0 ? 0 : 2 * w) : 0), y + (j ? (j < 0 ? 0 : 2 * h) : 0)); g.scale(i ? -1 : 1, j ? -1 : 1);
    g.drawImage(im, 0, 0, w, h); g.restore();
  }
}
function padMirror(c) {
  const b = matteBox(c.width, c.height); if (!b) return c;
  const z = make(Math.round(b.W), Math.round(b.H)); mirrorIn(ctx(z), c, [b.x, b.y, c.width, c.height]); return z;
}
const facesOf = async (im) => { const c = asCanvas(limit(asCanvas(im), 1600)); return [await meshAll(c).catch(() => []), c.width, c.height]; };
// Câu dặn AI, kèm số đo gương mặt trong ảnh được gửi đi
async function shotRule(src, o) {
  if (o.raw) return "";
  const pose = (freePose(o) ? "" : POSE) + (lockHair(o) ? HAIR : "");
  if (freeShot(o)) return pose;
  const [F, w, h] = await facesOf(src), b = (gem(o.model) && matteBox(w, h)) || { W: w, H: h, x: 0, y: 0 }, pc = (v) => Math.round(v * 100) + "%";
  const L = F.filter((f) => f.h > h * 0.02).slice(0, 6).map((f, i) => "mặt " + (i + 1) + " có tâm ở " + pc((f.x + b.x) / b.W) + " chiều ngang và " + pc((f.y + b.y) / b.H) + " chiều cao tính từ góc trên bên trái, mặt cao bằng " + pc(f.h / b.H) + " chiều cao ảnh");
  return "\n\nKHUNG HÌNH (bắt buộc, ưu tiên hơn mọi ý khác và hơn ảnh mẫu): giữ y nguyên cỡ cảnh của ảnh đầu tiên. Khoảng cách máy, góc máy, cỡ người, vị trí người trong khung và chỗ mép ảnh cắt vào người đều như ảnh đầu tiên. Không phóng gần, không lùi xa, không dời người. Phần cơ thể nằm ngoài ảnh đầu tiên thì không vẽ thêm. Không lấy cỡ cảnh hay cách cắt khung của ảnh mẫu. Tỉ lệ cơ thể giữ nguyên: cỡ đầu so với vai, thân, cánh tay, bàn tay và chân đúng như ảnh đầu tiên, không làm đầu to ra, không kéo dài hay thu ngắn người. Trang phục mới dài hơn thì để mép ảnh cắt ngang, không lùi máy hay phóng gần để khoe trang phục." + (L.length ? " Số đo của ảnh đầu tiên, ảnh kết quả phải trùng: " + L.join("; ") + "." : "") + pose;
}
// Đưa ảnh AI về đúng khung ảnh gốc c: bù tỉ lệ, rồi căn cỡ và vị trí theo gương mặt
async function fitShot(pic, c, o, mask, matted) {
  const z = await alignShot(pic, c, o, mask, matted);
  if (!mask && !z.shot && !freeShot(o) && lockHair(o) && !o.exact) try { if ((await hairMatch(c, z)) < HAIR_MIN) z.shot = "AI đổi kiểu tóc so với ảnh gốc, nên chạy lại"; } catch {}
  return z;
}
const HAIR_MIN = 0.65; // đo thử: cùng kiểu 0.8 đến 1, khác kiểu 0.1 đến 0.35
// Nới ảnh vừa đủ để phủ kín khung, không soi gương mép (sẽ ra hai khuỷu tay). Hở quá 4% thì trả null
function coverFrame(N, b, W, H) {
  // Phần ảnh thật bên trong N, bỏ viền soi gương đã nới lúc gửi đi
  const k = b ? N[2] / b.W : 1, I = b ? [N[0] + b.x * k, N[1] + b.y * k, (b.w ?? W) * k, (b.h ?? H) * k] : N;
  const gap = Math.max(I[0] / W, I[1] / H, 1 - (I[0] + I[2]) / W, 1 - (I[1] + I[3]) / H);
  if (gap > 0.04) return null;
  const e = Math.max(1, W / I[2], H / I[3]), w = I[2] * e, h = I[3] * e, hold = (v, lo) => Math.min(0, Math.max(lo, v));
  const x = hold(I[0] - (w - I[2]) / 2, W - w), y = hold(I[1] - (h - I[3]) / 2, H - h);
  return b ? [x - b.x * k * e, y - b.y * k * e, N[2] * e, N[3] * e] : [x, y, w, h];
}
// Dải đệm mờ mà AI chép lại quanh ảnh: tìm vạch thẳng nơi độ nét tăng vọt ở từng mép. Trả về phần nét bên trong theo tỉ lệ của ảnh, không có dải thì null
function innerBox(pic, box) {
  const k = 720 / Math.max(pic.width, pic.height), w = Math.round(pic.width * k), h = Math.round(pic.height * k), d = pixels(stretch(pic, w, h)), Y = new Float32Array(w * h); for (let i = 0; i < Y.length; i++) Y[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
  const S = 16, side = (n, m, at, most, ends) => { // độ nét từng hàng chia 16 đoạn, đi từ mép vào trong. Vạch thật chạy suốt chiều dài, mép người thì chỉ một khúc
    const far = Math.round(n * Math.min(0.28, most + 0.07)), R = far + 14, L = new Float32Array(R * S), e0 = Math.round(m * Math.min(0.25, ends)) + 1, step = (m - 2 * e0) / S; for (let a = 0; a < R; a++) for (let b = e0; b < m - e0; b++) L[a * S + Math.min(S - 1, ((b - e0) / step) | 0)] += Math.abs(2 * at(a, b) - at(a, b - 1) - at(a, b + 1)) / step;
    const mean = (a, b, c) => { let s = 0; for (let i = a; i < b; i++) s += L[i * S + c]; return Math.max(0.1, s / (b - a)); }; let best = 0, top = 1;
    for (let t = 4; t < far; t++) { const q = Array.from({ length: S }, (_, c) => Math.min(mean(t + 2, t + 6, c), mean(t + 5, t + 13, c)) / Math.max(mean(0, t, c), mean(Math.max(0, t - 4), t, c))).sort((x, y) => x - y), v = Math.max(q[3] / 1.5, q[0] > 0.6 ? q[7] / 2.2 : 0, q[0] > 0.6 ? q[13] / 4 : 0); if (v > top) { top = v; best = t; } }
    return best ? Math.min(0.3, (best + 3) / n) : 0;
  }, mx = (1 - box.w / box.W) / 2, my = (1 - box.h / box.H) / 2;
  const l = side(w, h, (a, b) => Y[b * w + a], mx, my), r = side(w, h, (a, b) => Y[b * w + w - 1 - a], mx, my), t = side(h, w, (a, b) => Y[a * w + b], my, mx), u = side(h, w, (a, b) => Y[(h - 1 - a) * w + b], my, mx);
  return [l, r, t, u].filter(Boolean).length > 1 ? [l, t, 1 - r, 1 - u] : null;
}
async function alignShot(pic, c, o, mask, matted) {
  const band = matted?.W ? innerBox(pic, { ...matted, w: c.width, h: c.height }) : null;
  if (!mask && !freeShot(o)) try { pic = await fixBody(pic, c); } catch {}
  const W = c.width, H = c.height, b = matted && (matted.W ? matted : matteBox(W, H)), near = (r) => Math.abs(pic.width / pic.height / r - 1) < 0.04;
  let R, cut = false;
  if (b && near(b.W / b.H)) R = [-b.x, -b.y, b.W, b.H];
  else if (near(W / H)) R = [0, 0, W, H];
  else { const k = Math.max(W / pic.width, H / pic.height); cut = true; R = [(W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k]; }
  const pad = b && !cut && R[2] === b.W ? R : null, real = matted?.W ? band && { W: b.W, H: b.H, x: band[0] * b.W, y: band[1] * b.H, w: (band[2] - band[0]) * b.W, h: (band[3] - band[1]) * b.H } : b; let shot = "", moved = false, gap = null, zoom = 1;
  if (!mask && !freeShot(o)) try {
    const [A, aw] = await facesOf(c), [B, bw, bh] = await facesOf(pic), ka = W / aw;
    const P = A.map((f) => ({ ...f, x: f.x * ka, y: f.y * ka, w: f.w * ka, pts: f.pts.map((p) => [p[0] * ka, p[1] * ka]) }));
    const at = (p) => [R[0] + (p[0] / bw) * R[2], R[1] + (p[1] / bh) * R[3]];
    const Q = B.map((f) => { const [x, y] = at([f.x, f.y]); return { ...f, x, y, w: (f.w / bw) * R[2], pts: f.pts.map(at) }; });
    const pairs = P.length === Q.length ? P.map((f, i) => [f, Q[i]]) : [], ok = pairs.filter(([a, q]) => Math.abs(a.yaw - q.yaw) < 0.25);
    if (pairs.length > ok.length && !freePose(o)) shot = "AI đổi góc quay đầu so với ảnh gốc, nên chạy lại";
    if (ok.length) {
      const a = ok.flatMap(([f]) => RIGID.map((i) => f.pts[i])), q = ok.flatMap(([, f]) => RIGID.map((i) => f.pts[i]));
      const mid = (L, i) => L.reduce((s, p) => s + p[i], 0) / L.length, ax = mid(a, 0), ay = mid(a, 1), qx = mid(q, 0), qy = mid(q, 1);
      const size = (L, x, y) => Math.sqrt(L.reduce((s, p) => s + (p[0] - x) ** 2 + (p[1] - y) ** 2, 0)), s = size(a, ax, ay) / size(q, qx, qy);
      if (s > 0.3 && s < 3.5 && (Math.abs(s - 1) > 0.02 || Math.hypot(ax - qx, ay - qy) > 0.01 * Math.max(W, H))) {
        const N = [ax + (R[0] - qx) * s, ay + (R[1] - qy) * s, R[2] * s, R[3] * s];
        // Có viền đệm: AI kéo gần vào viền thì cả khung vẽ ra vẫn dùng được
        const C = (!band && R === pad && coverFrame(N, b, W, H)) || coverFrame(N, R === pad ? real : null, W, H); zoom = 1 / s;
        if (C) { R = C; moved = true; }
        else if (s > 0.2) gap = N;
        if (!C) shot = s < 0.98 ? "AI vẽ cảnh gần hơn ảnh gốc khoảng " + Math.round((1 / s - 1) * 100) + "%, phần bị mất không bù được, nên chạy lại" : "AI dời người khỏi vị trí gốc, nên chạy lại";
      }
    }
  } catch {}
  // Người đã đúng chỗ nhưng dải đệm lấn vào khung: phủ kín bằng phần nét, thiếu nhiều thì để dành chỗ bù mép
  if (band && R === pad && !moved && !gap) { const C = coverFrame(R, real, W, H); if (C) { R = C; moved = true; } else { gap = R; shot ||= "AI chép cả dải đệm nên thiếu phần mép, nên chạy lại"; } }
  if (!moved && !cut && R[0] === 0) { const z = scalePic(pic); if (shot) z.shot = shot; if (gap) z.gap = gapFrame(pic, gap, R === pad ? real : null, W, H); z.zoom = zoom; return z; }
  const k = pic.width / R[2], z = make(Math.round(W * k), Math.round(H * k)), f = z.width / W, g = z.height / H;
  const G = ctx(z); G.imageSmoothingQuality = "high"; G.drawImage(pic, R[0] * f, R[1] * g, R[2] * f, R[3] * g);
  if (cut && !moved) z.reframed = true; if (band) z.band = true;
  if (shot) z.shot = shot;
  if (gap) z.gap = gapFrame(pic, gap, R === pad ? real : null, W, H); z.zoom = zoom;
  return z;
}
// AI vẽ gần quá: đặt ảnh AI vào đúng cỡ, đúng chỗ trong khung gốc. Trả về khung còn hở và ô [x, y, w, h] đã có hình
let fillEdge = true;
const HOLE = "#808080";
function gapFrame(pic, N, b, W, H) {
  const k = Math.min(pic.width / N[2], 4096 / Math.max(W, H)), z = make(Math.round(W * k), Math.round(H * k)), f = z.width / W, g = z.height / H, u = b ? N[2] / b.W : 1;
  const I = b ? [N[0] + b.x * u, N[1] + b.y * u, (b.w ?? W) * u, (b.h ?? H) * u] : N, x = Math.max(0, I[0] * f), y = Math.max(0, I[1] * g), r = Math.min(z.width, (I[0] + I[2]) * f), d = Math.min(z.height, (I[1] + I[3]) * g), G = ctx(z);
  G.fillStyle = HOLE; G.fillRect(0, 0, z.width, z.height); G.imageSmoothingQuality = "high";
  G.save(); G.beginPath(); G.rect(x, y, r - x, d - y); G.clip(); G.drawImage(pic, N[0] * f, N[1] * g, N[2] * f, N[3] * g); G.restore();
  return { frame: z, box: [x, y, r - x, d - y] };
}
// ---- Khóa khung bằng viền đệm ----
// Ảnh gửi đi được đặt giữa một khung rộng hơn, quanh là viền mờ. AI kéo máy lại gần tới mức của viền thì khung gốc vẫn còn đủ, chỉ việc cắt lại
const zoomMem = new Map(), PADDED = "\n\nVIỀN ĐỆM: quanh ảnh đầu tiên có dải mờ làm viền đệm. Giữ nguyên dải mờ đó, đúng bề rộng, ở cả bốn phía. Cảnh nét nằm giữa giữ đúng cỡ và đúng chỗ, không phóng to cho kín viền.";
const padKey = (o) => o.model + "|" + o.title;
function padBox(W, H, P) { return { W: W * P, H: H * P, x: (W * P - W) / 2, y: (H * P - H) / 2 }; }
function padSoft(src, P) {
  const k = Math.min(1, 2048 / Math.max(src.width * P, src.height * P)), b = padBox(src.width, src.height, P), W = Math.round(b.W * k), H = Math.round(b.H * k), z = make(W, H), g = ctx(z), t = make(W, H), I = [b.x * k, b.y * k, src.width * k, src.height * k];
  mirrorIn(ctx(t), src, I); g.filter = "blur(" + Math.round(Math.max(W, H) * 0.022) + "px)"; g.drawImage(t, 0, 0); g.drawImage(t, 0, 0); g.filter = "none"; g.imageSmoothingQuality = "high"; g.drawImage(src, ...I); return z;
}
// Bỏ ảnh cắt mặt khi vẽ lại: ảnh cận mặt gửi kèm dễ kéo AI vẽ cận theo
const noCrops = (q, o) => (o.faces?.length ? { ...q, samples: q.samples.slice(0, q.samples.length - o.faces.length), prompt: q.prompt.replace(/\n\n\d+ ảnh cuối cùng là ảnh cắt gương mặt thật[^\n]*/, "") } : q);
async function paintPad(src, q, o, P, signal) {
  const s = noCrops(q, o), z = padSoft(src, P), pc = (v) => Math.round(v * 100) + "%";
  // Số đo mặt trong câu lệnh phải tính theo khung có viền
  const prompt = s.prompt.replace(/mặt (\d+) có tâm ở (\d+)% chiều ngang và (\d+)% chiều cao([^,]*), mặt cao bằng (\d+)%/g, (_, n, x, y, t, h) => "mặt " + n + " có tâm ở " + pc((x / 100 - 0.5) / P + 0.5) + " chiều ngang và " + pc((y / 100 - 0.5) / P + 0.5) + " chiều cao" + t + ", mặt cao bằng " + pc(h / 100 / P)) + PADDED;
  const pic = await paintAI(z, { ...s, prompt, ready: undefined, free: true }, signal), r = await alignShot(pic, src, { rules: o.rules }, null, padBox(src.width, src.height, P));
  if (!r.shot && lockHair(o) && !o.exact) try { if ((await hairMatch(src, r)) < HAIR_MIN) r.shot = "AI đổi kiểu tóc so với ảnh gốc, nên chạy lại"; } catch {}
  return r;
}
const badFrame = (r) => /gần hơn|dời người|dải đệm/.test(r.shot || "");
async function paintLocked(src, q, o, signal, stage) {
  const key = padKey(o), known = !q.ready && zoomMem.get(key); let a = known ? await paintPad(src, q, o, known, signal) : await paintAI(src, q, signal); if (!badFrame(a)) return a;
  // Chỉ lấy sáng màu thì phần AI đã vẽ là đủ để đọc, không cần vẽ lại
  if (o.lightOnly && a.gap) return ringFrom(src, a.gap, true);
  if (!fillEdge) return a;
  // Lượt này đã có viền đệm, phần thiếu chỉ là mép: bù luôn, khỏi tốn thêm một lượt vẽ
  if (a.band && a.gap && a.gap.box[2] * a.gap.box[3] > 0.72 * a.gap.frame.width * a.gap.frame.height) { stage("Bù phần mép còn thiếu"); const z = await ringFrom(src, a.gap, false, o.scene && { signal }); z.ring = true; if (!z.weak) return z; }
  const P = Math.min(1.75, Math.max(1.25, (known || 1) * 1.15, (a.zoom || 1) * 1.12)); stage("AI vẽ gần hơn gốc, đang vẽ lại có viền đệm"); zoomMem.set(key, P);
  const b = await paintPad(src, q, o, P, signal); if (!badFrame(b)) return b;
  // Vẫn sai: dùng bản lệch ít hơn, phần viền hở lấy từ ảnh gốc đã đổi theo màu mới
  const best = [a, b].filter((r) => r.gap).sort((x, y) => y.gap.box[2] * y.gap.box[3] / (y.gap.frame.width * y.gap.frame.height) - x.gap.box[2] * x.gap.box[3] / (x.gap.frame.width * x.gap.frame.height))[0]; if (!best) return b;
  stage("Ghép viền từ ảnh gốc"); const z = await ringFrom(src, best.gap, false, o.scene && { signal }); z.ring = true; return z;
}
async function ringFrom(src, { frame, box: [x, y, w, h] }, toneOnly, scene) {
  const W = frame.width, H = frame.height, base = stretch(src, W, H), k = 1152 / Math.max(W, H), a = Math.round(W * k), b = Math.round(H * k), s = pixels(stretch(base, a, b)), t = pixels(stretch(frame, a, b)), m = new Uint8Array(a * b); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) m[j * a + i] = i > x * k + 4 && j > y * k + 4 && i < (x + w) * k - 5 && j < (y + h) * k - 5 ? 1 : 0;
  const d = pixels(base), r = await fx("relight", { src: s, ai: t, w: a, h: b, data: d, W, H, safe: true, only: m }, [s.buffer, t.buffer, d.buffer]); ctx(base).putImageData(new ImageData(r.data, W, H), 0, 0); if (toneOnly) return base;
  let D = [0, 0, 0, 0]; if (scene) try { D = await ringBack(src, frame, [x, y, w, h], base, scene); } catch {}
  const e = Math.round(Math.max(W, H) * 0.02), M = make(W, H), g = ctx(M), L = x > 1 ? x + e * 1.7 + D[0] : -4 * e, T = y > 1 ? y + e * 1.7 + D[1] : -4 * e, R = x + w < W - 1 ? x + w - e * 1.7 - D[2] : W + 4 * e, U = y + h < H - 1 ? y + h - e * 1.7 - D[3] : H + 4 * e;
  g.filter = "blur(" + e / 1.5 + "px)"; g.fillRect(L, T, R - L, U - T); g.filter = "none"; g.globalCompositeOperation = "source-in"; g.drawImage(frame, 0, 0); ctx(base).drawImage(M, 0, 0); if (D.weak) base.weak = true; return base;
}
// Phông đã đổi thì mép không lấy phông cũ: soi gương phông mới đã xóa người ra ngoài, rồi đặt phần người của ảnh gốc lên
async function ringBack(src, frame, [x, y, w, h], base, job) {
  const W = base.width, H = base.height; // lùi vào 2 điểm: hàng ngoài cùng còn lẫn màu nền trống
  { const l = x > 1 ? 2 : 0, t = y > 1 ? 2 : 0, r = x + w < W - 1 ? 2 : 0, u = y + h < H - 1 ? 2 : 0; [x, y, w, h] = [Math.ceil(x) + l, Math.ceil(y) + t, Math.floor(x + w) - r - Math.ceil(x) - l, Math.floor(y + h) - u - Math.ceil(y) - t]; }
  const B = make(Math.round(w), Math.round(h)); ctx(B).drawImage(frame, -x, -y);
  const k = 480 / Math.max(B.width, B.height), a = Math.round(B.width * k), b = Math.round(B.height * k), who = alphaOf(await segment(B, "person"), a, b), near = floatBlur(Float32Array.from(who, (v) => (v > 60 ? 1 : 0)), a, b, 0.012), grown = near.map((v) => (v > 0.06 ? 1 : 0)), F = fillFrom(stretch(B, a, b), grown, a, b), soft = floatBlur(grown, a, b, 0.006), P = make(a, b), d = ctx(P).createImageData(a, b);
  for (let i = 0; i < a * b; i++) d.data.set([F[i * 3], F[i * 3 + 1], F[i * 3 + 2], Math.min(1, soft[i] * 1.6) * 255], i * 4); ctx(P).putImageData(d, 0, 0); const q = ctx(B); q.imageSmoothingQuality = "high"; q.drawImage(P, 0, 0, B.width, B.height);
  // Tông của người đo riêng ở chỗ hai ảnh cùng là người và cùng chất màu (da, tóc), không để màu phông mới nhuộm sang
  let seg = await segment(src, "person"); const rough = seg;
  try { const f = await withEngine(job, () => cutMask(src, "")), z = make(W, H), q = ctx(z); q.imageSmoothingQuality = "high"; q.filter = "blur(" + Math.round(Math.max(W, H) * 0.004) + "px)"; for (let i = 0; i < 4; i++) q.drawImage(rough, 0, 0, W, H); q.filter = "none"; q.globalCompositeOperation = "source-in"; q.drawImage(f, 0, 0, W, H); seg = z; } catch (e) { if (job.signal.aborted) throw e; }
  const kk = 480 / Math.max(W, H), A = Math.round(W * kk), D = Math.round(H * kk), own = alphaOf(seg, A, D), op = pixels(stretch(src, A, D)), fp = pixels(stretch(frame, A, D)), rs = [[], [], []], X0 = x * kk, Y0 = y * kk, X1 = (x + w) * kk, Y1 = (y + h) * kk;
  const inAi = (i, j) => i > X0 + 2 && j > Y0 + 2 && i < X1 - 3 && j < Y1 - 3 && who[Math.min(b - 1, Math.round(((j - Y0) / kk) * k)) * a + Math.min(a - 1, Math.round(((i - X0) / kk) * k))] > 200;
  for (let j = 0; j < D; j++) for (let i = 0; i < A; i++) { const n = j * A + i; if (own[n] < 200 || !inAi(i, j)) continue; const u = [0, 1, 2].map((c) => (fp[4 * n + c] + 6) / (op[4 * n + c] + 6)), v = Math.cbrt(u[0] * u[1] * u[2]); if (v > 0.6 && v < 1.7 && u.every((t) => Math.abs(t / v - 1) < 0.18)) u.forEach((t, c) => rs[c].push(t)); }
  const gain = rs.map((L) => (L.length > 60 ? Math.max(0.75, Math.min(1.35, L.sort((p, q) => p - q)[L.length >> 1])) : 1));
  // Ngay sát mép: đồ của ảnh gốc khác đồ mới thì phần bù sẽ lộ đồ cũ
  // So từng ô to (hoa văn nhỏ lệch vài điểm không tính), ô nào hai ảnh cùng là người mới so màu
  const Q = Math.max(4, Math.round(D / 60)), rimW = D * 0.05; let far = 0, all = 0;
  for (let J = 0; J + Q <= D; J += Q) for (let I = 0; I + Q <= A; I += Q) {
    const mx = I + Q / 2, my = J + Q / 2; if (I < X0 + 2 || J < Y0 + 2 || I + Q > X1 - 3 || J + Q > Y1 - 3 || !((X0 > 1 && mx < X0 + rimW) || (Y0 > 1 && my < Y0 + rimW) || (X1 < A - 1 && mx > X1 - rimW) || (Y1 < D - 1 && my > Y1 - rimW))) continue;
    let o = 0, n = 0; const t = [0, 0, 0]; for (let j = J; j < J + Q; j++) for (let i = I; i < I + Q; i++) { const e = j * A + i; o += own[e] > 200; n += inAi(i, j); for (let c = 0; c < 3; c++) t[c] += op[4 * e + c] * gain[c] - fp[4 * e + c]; }
    const F = Q * Q * 0.9; if (o < F || n < F) continue; all++; if (t.reduce((q, v) => q + Math.abs(v), 0) / (Q * Q) > 75) far++;
  }
  const man = make(W, H), m = ctx(man), T = stretch(src, W, H), td = ctx(T).getImageData(0, 0, W, H); for (let i = 0; i < td.data.length; i += 4) for (let c = 0; c < 3; c++) td.data[i + c] *= gain[c]; ctx(T).putImageData(td, 0, 0);
  // Rìa người còn dính màu phông cũ: lấy màu từ phía trong lan ra mép
  const cut = make(W, H), n = ctx(cut), out = make(W, H), v = ctx(out), rw = Math.max(2, Math.round(Math.max(W, H) * 0.0022)); v.fillRect(0, 0, W, H); v.globalCompositeOperation = "destination-out"; v.imageSmoothingQuality = "high"; v.drawImage(seg, 0, 0, W, H);
  n.drawImage(T, 0, 0); n.globalCompositeOperation = "destination-in"; n.drawImage(seg, 0, 0, W, H); n.globalCompositeOperation = "destination-out"; n.filter = "blur(" + rw + "px)"; for (let i = 0; i < 4; i++) n.drawImage(out, 0, 0);
  m.imageSmoothingQuality = "high"; m.drawImage(T, 0, 0); m.filter = "blur(" + rw * 2 + "px)"; for (let i = 0; i < 6; i++) m.drawImage(cut, 0, 0); m.filter = "none"; m.drawImage(cut, 0, 0); m.globalCompositeOperation = "destination-in"; m.drawImage(seg, 0, 0, W, H);
  const g = ctx(base); g.drawImage(B, 0, 0, W, H); mirrorIn(g, B, [x, y, w, h]); if (!(all > 3 && far / all > 0.4)) { g.drawImage(man, 0, 0); return [0, 0, 0, 0]; }
  // Đồ mới khác đồ cũ: kéo dài chính người AI vẽ ra tới mép. Ảnh gốc chỉ góp da và tóc nào nối liền với bản AI
  const ai = make(B.width, B.height); ctx(ai).drawImage(frame, -x, -y); let fine = await segment(ai, "person"); try { fine = await withEngine(job, () => cutMask(ai, "")); } catch (e) { if (job.signal.aborted) throw e; }
  let legs = false, ok = null, aiSkin = new Uint8Array(a * b), z = growOut(ai, fine, [x, y, w, h], W, H); try { ok = alphaOf(await segment(src, "skin"), A, D); aiSkin = alphaOf(await segment(ai, "skin"), a, b); } catch {}
  // AI cắt sát gấu váy, còn quá ít da để kéo dài: lấy chân thật của ảnh gốc, nối ngược lên tới gấu
  if (ok && z.far[3] > 4) {
    let top = D; const line = (j) => { let n = 0, k = 0; for (let i = 0; i < A; i++) if (own[j * A + i] > 200) { n++; k += ok[j * A + i] > 128; } return n > A * 0.03 && k / n > 0.95; }; while (top > Y1 - 3 && line(top - 1)) top--;
    const e = Math.round(Y1 - 5), sk = [0, 0, 0], tone = [[], [], []]; let n = 0, near = 0, all = 0; for (let j = Math.min(D - 2, top + 2); j < Math.min(D, top + 11); j++) for (let i = 0; i < A; i++) if (own[j * A + i] > 200 && ok[j * A + i] > 128) { n++; for (let c = 0; c < 3; c++) sk[c] += op[4 * (j * A + i) + c] * gain[c]; }
    const skinAi = (i, j) => aiSkin[Math.min(b - 1, Math.round(((j - Y0) / kk) * k)) * a + Math.min(a - 1, Math.round(((i - X0) / kk) * k))] > 128;
    for (let j = e - 3; j <= e; j++) for (let i = 0; i < A; i++) if (inAi(i, j)) { const q = skinAi(i, j); if (j === e) { all++; near += q; } if (q) for (let c = 0; c < 3; c++) tone[c].push(fp[4 * (j * A + i) + c]); }
    if (D - top > D * 0.012 && all > 3 && near / all > 0.4 && tone[0].length > 20 && n > 20) {
      legs = true; const f = Math.max(H * 0.008, Math.min(z.used[3], H * 0.03)), v0 = Math.min(H - 4, Math.round((top + 3) / kk)), y0 = Math.round(y + h - f - 3), leg = make(W, H - v0); ctx(leg).drawImage(man, 0, -v0);
      const mid = tone.map((L, c) => Math.max(0.6, Math.min(1.5, L.sort((p, q) => p - q)[L.length >> 1] / (sk[c] / n)))), lum = Math.cbrt(mid[0] * mid[1] * mid[2]), ld = ctx(leg).getImageData(0, 0, W, H - v0); for (let i = 0; i < ld.data.length; i += 4) for (let c = 0; c < 3; c++) ld.data[i + c] *= lum; ctx(leg).putImageData(ld, 0, 0);
      const up = v0 > y0 ? growOut(leg, null, [0, v0 - y0, W, H - v0], W, H - y0).pic : leg; g.drawImage(up, 0, Math.min(v0, y0)); z = growOut(ai, fine, [x, y, w, h], W, H, true);
      const q = ctx(z.pic), G = q.createLinearGradient(0, y + h - f, 0, y + h); G.addColorStop(0, "rgba(0,0,0,0)"); G.addColorStop(1, "#000"); q.globalCompositeOperation = "destination-out"; q.fillStyle = G; q.fillRect(0, y + h - f, W, f + 2); // chỗ nối tan dần
    }
  }
  g.drawImage(z.pic, 0, 0); // Phải mượn chân ảnh gốc, kéo quá xa, hoặc AI cắt ngang giữa áo váy mà thiếu nhiều: giãn vải sẽ lộ
  let body = 0, bare = 0; { const j = b - 3; for (let i = 0; i < a; i++) if (who[j * a + i] > 200) { body++; bare += aiSkin[j * a + i] > 128; } }
  if (legs || z.far.some((v) => v > 10) || (z.far[3] && H - y - h > H * 0.04 && bare < body * 0.6)) z.used.weak = true;
  try {
    const hr = alphaOf(await segment(src, "hair"), A, D), use = new Float32Array(A * D), list = [], zone = (i, j) => i < X0 + rimW || j < Y0 + rimW || i > X1 - rimW || j > Y1 - rimW;
    const may = (i, j) => i >= 0 && j >= 0 && i < A && j < D && zone(i, j) && own[j * A + i] > 128 && Math.max(ok[j * A + i], hr[j * A + i]) > 128;
    // Từng mảng da, tóc liền nhau: phải chạm ra ngoài ô AI và trùng khít bản AI ở phần chung, không thì thành hai bàn tay chồng nhau
    const seen = new Uint8Array(A * D), like = (e) => [0, 1, 2].reduce((v, c) => v + Math.abs(op[4 * e + c] * gain[c] - fp[4 * e + c]), 0) < 60, deep = (i, j) => i > X0 + 3 && j > Y0 + 3 && i < X1 - 4 && j < Y1 - 4;
    for (let j = 0; j < D; j++) for (let i = 0; i < A; i++) { if (seen[j * A + i] || !may(i, j)) continue; const part = []; let inn = 0, hit = 0, outside = 0; seen[j * A + i] = 1; list.push(i, j);
      while (list.length) { const v = list.pop(), u = list.pop(), e = v * A + u; part.push(e); if (deep(u, v)) { inn++; if (inAi(u, v) && like(e)) hit++; } else outside++; for (const [q, t] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) if (may(q, t) && !seen[t * A + q]) { seen[t * A + q] = 1; list.push(q, t); } }
      if (outside > 20 && inn > 20 && hit / inn > 0.85) for (const e of part) use[e] = 1; }
    const K = make(A, D), kd = ctx(K).createImageData(A, D), soft = floatBlur(use, A, D, 0.003); for (let i = 0; i < A * D; i++) kd.data[4 * i + 3] = Math.max(0, Math.min(1, soft[i] * 2 - 0.5)) * 255; ctx(K).putImageData(kd, 0, 0);
    m.globalCompositeOperation = "destination-in"; m.drawImage(K, 0, 0, W, H); g.drawImage(man, 0, 0);
  } catch {}
  return z.used;
}
// Kéo dài người trong ô ảnh AI ra kín khung W x H. Trả về lớp người và bề rộng dải bên trong đã giãn ở từng mép [trái, trên, phải, dưới]
function growOut(F, mask, [x, y, w, h], W, H, stop) {
  const P = make(F.width, F.height), p = ctx(P); p.drawImage(F, 0, 0); if (mask) { p.globalCompositeOperation = "destination-in"; p.drawImage(mask, 0, 0, F.width, F.height); }
  const k = 480 / Math.max(F.width, F.height), a = Math.round(F.width * k), b = Math.round(F.height * k), d = pixels(stretch(F, a, b)), who = alphaOf(mask || F, a, b);
  // Dải sát mép còn cùng một chất (da, hay cùng tấm vải) dài tới đâu: gặp gấu quần, cổ tay thì dừng để không kéo dài theo
  const same = (n, len, at, rim) => { const top = Math.max(3, Math.min(Math.round(n * (mask ? 0.12 : 0.8)), Math.round(rim * 1.5))); let t = 2; for (; t < top; t++) { let all = 0, bad = 0; for (let i = 2; i < len - 2; i++) { const u = at(i, 1), v = at(i, t); if (who[u] < 200) continue; all++; let q = who[v] < 128 ? 99 : 0; for (let c = 0; c < 3; c++) q += Math.abs(d[4 * u + c] - d[4 * v + c]); if (q > 70) bad++; } if (all && bad / all > 0.15) break; } return Math.max(2, t - 2) / k; };
  const rim = [x, y, W - x - w, H - y - h].map((v) => (v > 1 ? v : 0)), used = [0, 0, 0, 0]; if (stop) rim[3] = 0; if (rim[0]) used[0] = same(a, b, (i, t) => i * a + t, rim[0] * k); if (rim[1]) used[1] = same(b, a, (i, t) => t * a + i, rim[1] * k); if (rim[2]) used[2] = same(a, b, (i, t) => i * a + a - 1 - t, rim[2] * k); if (rim[3]) used[3] = same(b, a, (i, t) => (b - 1 - t) * a + i, rim[3] * k);
  // Vị trí nguồn tăng chậm dần theo log: chỗ bắt đầu giãn không thấy vạch
  const map = (T, D) => { let lo = 1e-7, hi = 10; for (let i = 0; i < 60; i++) { const c = Math.sqrt(lo * hi); Math.log(1 + c * T) / c > D ? (lo = c) : (hi = c); } return (t) => Math.log(1 + lo * t) / lo; };
  const pass = (im, n, N, o, r0, r1, d0, d1, up) => { // giãn một chiều: n là cỡ nguồn, N cỡ đích, o chỗ đặt
    const z = up ? make(im.width, N) : make(N, im.height), g = ctx(z), put = (s, sl, t, tl) => (up ? g.drawImage(im, 0, s, im.width, sl, 0, t, im.width, tl) : g.drawImage(im, s, 0, sl, im.height, t, 0, tl, im.height)); g.imageSmoothingQuality = "high";
    const i0 = Math.round(d0), i1 = Math.round(d1), oo = Math.round(o); put(i0, n - i0 - i1, oo + i0, n - i0 - i1);
    if (r0) { const T = oo + i0, f = map(T, i0 - 1); for (let t = 0; t < T; t++) put(Math.max(0, i0 - f(t + 1)), Math.max(0.05, f(t + 1) - f(t)), T - 1 - t, 1); }
    if (r1) { const s = oo + n - i1, T = N - s, f = map(T, i1 - 1); for (let t = 0; t < T; t++) put(Math.min(n - 1, n - i1 + f(t)), Math.max(0.05, f(t + 1) - f(t)), s + t, 1); } return z;
  };
  return { pic: pass(pass(P, P.width, W, x, rim[0], rim[2], used[0], used[2], false), P.height, H, y, rim[1], rim[3], used[1], used[3], true), used, far: rim.map((v, i) => (v && who.some((q, n) => q > 200 && [n % a < 2, n < 2 * a, n % a > a - 3, n >= (b - 2) * a][i]) ? v / used[i] : 0)) };
}
// ---- Tỉ lệ đầu và thân: đo bằng gương mặt và hai bàn tay, chỉ làm khi ảnh có một người ----
const PALM = [0, 5, 9, 13, 17];
async function bodyMarks(im) {
  const c = asCanvas(limit(asCanvas(im), 1600)), F = (await meshAll(c)).filter((f) => f.h > c.height * 0.02); if (F.length !== 1) return null;
  const f = F[0], H = (await keypoints(c, true)).map((p) => PALM.map((i) => [p[i].x, p[i].y]));
  return { w: c.width, h: c.height, yaw: f.yaw, fh: f.h / c.height, face: RIGID.map((i) => [f.pts[i][0] / c.width, f.pts[i][1] / c.height]), hands: H };
}
const midOf = (L) => [0, 1].map((i) => L.reduce((s, p) => s + p[i], 0) / L.length);
async function bodyGap(pic, c) {
  // Trả về tỉ lệ đầu so với thân (1 là khớp gốc) và các điểm mốc, tính theo điểm ảnh của pic
  const A = await bodyMarks(c), B = await bodyMarks(pic); if (!A || !B || !A.hands.length || !B.hands.length || Math.abs(A.yaw - B.yaw) > 0.25) return null;
  const px = (L) => L.map((p) => [p[0] * pic.width, p[1] * pic.height]), or = (L) => L.map((p) => [p[0] * c.width, p[1] * c.height]);
  const fa = or(A.face), fb = px(B.face), T = fitSim(fa, fb), s = Math.hypot(T.t[0], T.t[1]), fh = B.fh * pic.height, used = new Set(), pairs = [];
  for (const h of A.hands.map(or)) {
    const m = T.go(midOf(h)); let best = null; B.hands.map(px).forEach((g, i) => { const d = Math.hypot(...midOf(g).map((v, j) => v - m[j])); if (!used.has(i) && d < fh * 1.1 && (!best || d < best.d)) best = { d, i, g }; });
    if (best) { used.add(best.i); pairs.push([h, best.g]); }
  }
  if (!pairs.length) return null;
  const a = midOf(fa), b = midOf(fb), far = pairs.map(([h, g]) => [midOf(h), midOf(g)]).filter(([h]) => Math.hypot(h[0] - a[0], h[1] - a[1]) * s > fh * 0.9); if (!far.length) return null;
  const P = [a, ...far.map((v) => v[0])], Q = [b, ...far.map((v) => v[1])], G = fitSim(P, Q), body = Math.hypot(G.t[0], G.t[1]);
  return { ratio: s / body, fh, go: G.go, groups: [[fa, fb], ...pairs] };
}
// Nắn mềm để đầu, tay về đúng tỉ lệ ảnh gốc. Càng xa các mốc càng ít đổi, mép ảnh đứng yên
async function fixBody(pic, c) {
  const r = await bodyGap(pic, c); if (!r || Math.abs(r.ratio - 1) < 0.04 || r.ratio > 1.3 || r.ratio < 0.77) return pic;
  const K = r.groups.flatMap(([o, p]) => p.map((v, i) => [r.go(o[i]), v, 1 / p.length]));
  if (K.some(([q, p]) => Math.hypot(q[0] - p[0], q[1] - p[1]) > r.fh * 0.6)) return pic;
  return warpTo(pic, K, r.fh);
}
// K: [chỗ cần tới, chỗ đang đứng, sức kéo]
function warpTo(pic, K, fh) {
  const W = pic.width, H = pic.height, eps = (fh * 0.12) ** 2, step = 16, gw = Math.ceil(W / step) + 1, gh = Math.ceil(H / step) + 1, dx = new Float32Array(gw * gh), dy = new Float32Array(gw * gh), edge = Math.min(W, H) * 0.12;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = i * step, y = j * step; let s = 0, qx = 0, qy = 0, px = 0, py = 0; const w = K.map(([q, , g]) => g / ((q[0] - x) ** 2 + (q[1] - y) ** 2 + eps) ** 1.25);
    K.forEach(([q, p], n) => { s += w[n]; qx += w[n] * q[0]; qy += w[n] * q[1]; px += w[n] * p[0]; py += w[n] * p[1]; }); qx /= s; qy /= s; px /= s; py /= s;
    let a = 0, b = 0, u = 0; K.forEach(([q, p], n) => { const X = q[0] - qx, Y = q[1] - qy, U = p[0] - px, V = p[1] - py; a += w[n] * (X * U + Y * V); b += w[n] * (X * V - Y * U); u += w[n] * (X * X + Y * Y); });
    const X = x - qx, Y = y - qy, ease = (v) => { const d = Math.max(0, Math.min(1, v / edge)); return d * d * (3 - 2 * d); }, kx = ease(Math.min(x, y, W - x)), k = ease(Math.min(x, y, W - x, H - y));
    // Mép dưới vẫn cho dịch ngang theo thân, ghim cứng thì chân bị kéo xiên như đang gập gối
    dx[j * gw + i] = kx * ((a * X - b * Y) / u + px - x); dy[j * gw + i] = k * ((b * X + a * Y) / u + py - y);
  }
  const S = pixels(pic), z = make(W, H), im = ctx(z).createImageData(W, H), D = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = x / step, gy = y / step, i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, n = j * gw + i, mix = (m) => (m[n] * (1 - u) + m[n + 1] * u) * (1 - v) + (m[n + gw] * (1 - u) + m[n + gw + 1] * u) * v;
    const X = Math.max(0, Math.min(W - 1.001, x + mix(dx))), Y = Math.max(0, Math.min(H - 1.001, y + mix(dy))), a = X | 0, b = Y | 0, p = X - a, q = Y - b, t = (b * W + a) * 4, o = (y * W + x) * 4;
    for (let e = 0; e < 3; e++) D[o + e] = (S[t + e] * (1 - p) + S[t + 4 + e] * p) * (1 - q) + (S[t + W * 4 + e] * (1 - p) + S[t + W * 4 + 4 + e] * p) * q; D[o + 3] = 255;
  }
  ctx(z).putImageData(im, 0, 0); return z;
}
// Ảnh mẫu chụp gần hơn ảnh gốc thì AI hay bắt chước cỡ cảnh đó: thu người trong mẫu về đúng cỡ và chỗ như ảnh gốc
// Khoảng phông trống quanh người trong ảnh mẫu, tính theo phần của ảnh: trái, trên, phải, dưới
async function freeRim(im) {
  try {
    const w = 200, h = Math.round((w * im.height) / im.width), a = alphaOf(await segment(stretch(im, im.width, im.height), "person"), w, h); let x = w, y = h, u = -1, v = -1;
    for (let i = 0; i < a.length; i++) if (a[i] > 90) { const X = i % w, Y = (i / w) | 0; if (X < x) x = X; if (X > u) u = X; if (Y < y) y = Y; if (Y > v) v = Y; }
    return u < 0 ? [0.5, 0.5, 0.5, 0.5] : [x / w, y / h, 1 - (u + 1) / w, 1 - (v + 1) / h];
  } catch { return [0, 0, 0, 0]; }
}
// Phần khung hở quanh ảnh mẫu được lát tiếp bằng chính vân phông sát mép, lật gương nên không có vạch nối.
// Độn nền mờ như trước thì AI chép luôn cả dải mờ vào ảnh kết quả
function growEdges(im, W, H, x, y, w, h, rim) {
  const z = make(W, H), g = ctx(z); g.imageSmoothingQuality = "high"; g.drawImage(im, x, y, w, h);
  const size = (free, all) => { const s = Math.floor(free * all * 0.85); return s < all * 0.04 ? Math.max(3, Math.round(all * 0.006)) : s; };
  const tile = (gap, s, draw) => { for (let n = 0, at = 0; at < gap; n++, at += s) draw(at, n % 2 === 0); };
  const L = Math.max(0, x), R = Math.max(0, W - x - w), T = Math.max(0, y), U = Math.max(0, H - y - h), copy = (sx, sy, sw, sh) => { const c = make(sw, sh); ctx(c).drawImage(z, -sx, -sy); return c; };
  const put = (c, dx, dy, fx, fy) => { g.save(); g.translate(dx + (fx ? c.width : 0), dy + (fy ? c.height : 0)); g.scale(fx ? -1 : 1, fy ? -1 : 1); g.drawImage(c, 0, 0); g.restore(); };
  if (L) { const s = size(rim[0], w), c = copy(x, 0, s, H); tile(L, s, (at, f) => put(c, L - at - s, 0, f, false)); }
  if (R) { const s = size(rim[2], w), c = copy(x + w - s, 0, s, H); tile(R, s, (at, f) => put(c, x + w + at, 0, f, false)); }
  if (T) { const s = size(rim[1], h), c = copy(0, y, W, s); tile(T, s, (at, f) => put(c, 0, T - at - s, false, f)); }
  if (U) { const s = size(rim[3], h), c = copy(0, y + h - s, W, s); tile(U, s, (at, f) => put(c, 0, y + h + at, false, f)); }
  // Càng xa mép càng tan thành màu phông trơn, để vân lặp lại không bị chép theo
  const e = Math.round(H * 0.06), big = make(W + 4 * e, H + 4 * e), soft = make(W, H), q = ctx(soft); mirrorIn(ctx(big), z, [2 * e, 2 * e, W, H]); q.filter = "blur(" + e + "px)"; q.drawImage(big, -2 * e, -2 * e); q.filter = "none";
  const M = make(W, H), m = ctx(M), ramp = (gap, x0, y0, x1, y1, box) => { if (!gap) return; const G = m.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, "#0000"); G.addColorStop(1, "#000d"); m.fillStyle = G; m.fillRect(...box); }, d = H * 0.12;
  ramp(T, 0, T, 0, T - d, [0, 0, W, T]); ramp(U, 0, y + h, 0, y + h + d, [0, y + h, W, U]); ramp(L, L, 0, L - d, 0, [0, 0, L, H]); ramp(R, x + w, 0, x + w + d, 0, [x + w, 0, R, H]);
  m.globalCompositeOperation = "source-in"; m.drawImage(soft, 0, 0); g.drawImage(M, 0, 0); return z;
}
// Bỏ dải mờ còn sót ở mép trên, dưới của ảnh cũ: vạch thẳng chạy suốt bề ngang, phía ngoài vạch mờ hẳn so với phía trong
// Đáy ảnh còn dải viền đệm mờ: ở đó viền chân, tà váy cũng nhòe, ảnh lành thì viền này luôn sắc. Trả về hàng bắt đầu nhòe, không có thì 0
function footBlur(c, soft) {
  const w = 600, h = Math.round((600 * c.height) / c.width), d = pixels(stretch(c, w, h)), g = new Float32Array(h), span = new Float32Array(h);
  for (let y = Math.floor(h * 0.7); y < h; y++) { const L = new Float32Array(w); for (let x = 0; x < w; x++) { const i = 4 * (y * w + x); L[x] = lumOf(d[i], d[i + 1], d[i + 2]); } let a = 255, b = 0; for (let x = 4; x < w - 4; x++) { g[y] = Math.max(g[y], Math.abs(L[x + 2] - L[x - 2])); a = Math.min(a, L[x]); b = Math.max(b, L[x]); } span[y] = b - a; }
  let top = h; while (top > h * 0.72 && g[top - 1] < 16) top--; if (h - top < h * 0.015 || top <= h * 0.72) {
    // Mức nhẹ, chỉ hỏi với ảnh AI vừa vẽ: viền chân nhạt dần rồi tan vào phông ở sát đáy
    if (!soft) return 0; const n = Math.max(3, Math.round(h * 0.0135)), mid = (i) => { const r = Array.from(g.slice(h - n * (i + 1), h - n * i)).sort((a, b) => a - b); return r[n >> 1]; }, v = [0, 1, 2, 3, 4, 5].map(mid), hi = Math.max(v[3], v[4], v[5]);
    if (!(v[0] < 55 && hi > 70 && v[0] < hi * 0.6 && v[1] < hi * 0.8 && v[0] <= v[1] && v[1] <= v[2] + 4)) return 0;
    let y = h - 1; while (y > h * 0.9 && g[y] < hi * 0.85) y--; return Math.floor(((y - h * 0.004) * c.height) / h);
  }
  let up = 0, sp = 0; for (let y = top - 1; y > top - 1 - h * 0.012; y--) up = Math.max(up, g[y]); for (let y = top; y < h; y++) sp += span[y] / (h - top);
  return up > 28 && sp > 24 ? Math.floor(((top - h * 0.004) * c.height) / h) : 0;
}
const FOOTASK = "Đây là phần dưới của một ảnh chụp studio, mép dưới ảnh cắt ngang người. Ở sát đáy có một dải chỉ được kéo nối tạm nên chân, vải và phông chưa thật. Vẽ lại riêng dải đáy đó cho nét như ảnh chụp: chân, đùi hoặc vải đang có đi tiếp liền mạch xuống đúng mép dưới ảnh, da và phông liền màu với phần trên. Không để mờ, không làm nhạt dần, không vẽ thêm bàn chân, giày hay món đồ mới. Toàn bộ phần phía trên giữ y nguyên từng chi tiết, đúng vị trí, đúng cỡ, không phóng to, không dời.";
// Vẽ lại dải đáy nhòe. Kéo nối trước, AI vẽ khớp thì lấy bản AI
async function mendFoot(pic, o, signal) {
  const W = pic.width, H = pic.height, hard = footBlur(pic), y0 = hard || (o.soft ? footBlur(pic, true) : 0); if (!y0) return 0; const was = hard ? null : make(W, H - y0), miss = () => { if (!was) return 1; ctx(pic).drawImage(was, 0, y0); return 0; }; if (was) ctx(was).drawImage(pic, 0, -y0);
  const n = Math.max(2, Math.round(H * 0.004)), row = make(W, n), g = ctx(pic); ctx(row).drawImage(pic, 0, y0 - n, W, n, 0, 0, W, n);
  const from = stretch(row, W, 1); g.imageSmoothingQuality = "high"; g.drawImage(from, 0, 0, W, 1, 0, y0, W, H - y0);
  if (signal?.aborted || o.noMend) return miss();
  const S = Math.min(W, H), X = Math.round((W - S) / 2), Y = H - S, one = make(S, S); ctx(one).drawImage(pic, -X, -Y);
  const got = asCanvas(await paintAI(one, { model: o.model, grade: o.grade, res: 2048, prompt: FOOTASK, samples: [], rules: "", free: true, raw: true }, signal));
  // Căn phần trên của ô AI trả về với ảnh đang có, lệch nhiều thì bỏ
  const q = 128, lum = (c) => { const d = pixels(c), a = new Float32Array(q * q); for (let i = 0; i < q * q; i++) a[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); return a; }, A = lum(stretch(one, q, q)), B = lum(stretch(got, q, q)), end = Math.floor(((y0 - Y) / S) * q) - 2; let best = { e: 1e9 };
  for (const z of [0.95, 0.97, 0.985, 1, 1.015, 1.03, 1.05]) for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { let e = 0, c = 0; for (let y = 8; y < end; y += 2) for (let x = 8; x < q - 8; x += 2) { const u = Math.round((x - 64 - dx) / z + 64), v = Math.round((y - 64 - dy) / z + 64); if (u < 0 || v < 0 || u >= q || v >= q) continue; e += Math.abs(A[y * q + x] - B[v * q + u]); c++; } if (c > 300 && e / c < best.e) best = { e: e / c, z, dx, dy }; }
  if (best.e > 14) return miss();
  // Căn kỹ lại ngay trên chỗ nối: gấu váy, viền chân phải trùng, không trùng thì bỏ
  const s = S / q, r = 512, rk = r / S, r1 = Math.max(12, Math.floor((y0 - Y) * rk)), r0 = Math.max(10, r1 - Math.round(H * 0.07 * rk)), put = (g, z, k) => { g.imageSmoothingQuality = "high"; g.drawImage(got, (64 + best.dx - 64 * z) * s * k, (64 + best.dy - 64 * z) * s * k, S * z * k, S * z * k); }, gray = (c) => { const d = pixels(c), a = new Float32Array(r * r); for (let i = 0; i < r * r; i++) a[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); return a; }, P = gray(stretch(one, r, r));
  let fit = { e: 1e9 }; for (const dz of [-0.012, -0.006, 0, 0.006, 0.012]) { const v = make(r, r); put(ctx(v), best.z + dz, rk); const Q = gray(v); for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { let e = 0, m = 0, n = 0; for (let y = r0; y < r1; y += 2) for (let x = 12; x < r - 12; x += 3) { if (y - dy >= r) continue; const w = P[y * r + x] - Q[(y - dy) * r + x - dx]; m += w; n++; e += w * w; } if (!n) continue; e = Math.sqrt(Math.max(0, e / n - (m / n) ** 2)); if (e < fit.e) fit = { e, dz, dx, dy }; } }
  let pm = 0, pv = 0, pn = 0; for (let y = r0; y < r1; y += 2) for (let x = 12; x < r - 12; x += 3) { const v = P[y * r + x]; pm += v; pv += v * v; pn++; } fit.r = fit.e / Math.max(8, Math.sqrt(Math.max(0, pv / pn - (pm / pn) ** 2))); console.log("nối đáy", JSON.stringify(best), JSON.stringify(fit)); if (fit.r > 0.17) return miss();
  const t = make(S, S), u = ctx(t); u.drawImage(one, 0, 0); u.translate(fit.dx / rk, fit.dy / rk); put(u, best.z + fit.dz, 1); u.setTransform(1, 0, 0, 1, 0, 0);
  const low = Math.floor((64 + best.dy + 64 * best.z + (fit.dz * 64)) * s + fit.dy / rk) - 2; if (low < S) { const n = Math.max(2, Math.round(S * 0.002)), v = make(S, n); ctx(v).drawImage(t, 0, -(low - n)); u.drawImage(stretch(v, S, 1), 0, 0, S, 1, 0, low, S, S - low); }
  if (footBlur(t, !!was)) return miss();
  // AI hay làm lệch màu phông và da: đo chênh ở dải ngay trên chỗ nối rồi bù cho từng cột
  const f = Math.round(H * 0.012), n0 = 48, hb = Math.max(4, Math.round(H * 0.035)), y1 = y0 - Y, tone = (c) => { const v = make(S, hb); ctx(v).drawImage(c, 0, y1 - f - hb, S, hb, 0, 0, S, hb); return pixels(stretch(v, n0, 6)); }, U = tone(one), V = tone(t), D = [0, 1, 2].map((q) => { const e = Array.from({ length: n0 }, (_, x) => { const r = []; for (let y = 0; y < 6; y++) r.push(U[4 * (y * n0 + x) + q] - V[4 * (y * n0 + x) + q]); return r.sort((a, b) => a - b)[3]; }); return e.map((_, x) => { const r = []; for (let i = -4; i <= 4; i++) r.push(e[Math.max(0, Math.min(n0 - 1, x + i))]); r.sort((a, b) => a - b); return Math.max(-30, Math.min(30, (r[3] + r[4] + r[5]) / 3)); }); });
  const top = Math.max(0, y1 - f), im = u.getImageData(0, top, S, S - top); for (let x = 0; x < S; x++) { const p = Math.max(0, Math.min(n0 - 1.001, ((x + 0.5) / S) * n0 - 0.5)), i = p | 0, w = p - i, d = D.map((v) => v[i] * (1 - w) + v[i + 1] * w); for (let y = 0; y < S - top; y++) { const o = 4 * (y * S + x); im.data[o] += d[0]; im.data[o + 1] += d[1]; im.data[o + 2] += d[2]; } } u.putImageData(im, 0, top);
  const l = u.createLinearGradient(0, y0 - Y - f, 0, y0 - Y); l.addColorStop(0, "rgba(0,0,0,0)"); l.addColorStop(1, "#000"); u.globalCompositeOperation = "destination-in"; u.fillStyle = l; u.fillRect(0, 0, S, S); g.drawImage(t, X, Y); return 2;
}
function trimBands(c) {
  const y = footBlur(c); if (!y) return trimSeams(c);
  const cut = make(c.width, y); ctx(cut).drawImage(c, 0, 0); const z = trimSeams(cut); z.fullH = c.height; z.cutTop ||= 0; return z;
}
function trimSeams(c) {
  const w = 240, h = Math.round((w * c.height) / c.width), d = pixels(stretch(c, w, h)), Y = new Float32Array(w * h); for (let i = 0; i < Y.length; i++) Y[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
  const rough = (a, b) => { let s = 0, n = 0; for (let y = Math.max(0, a); y < Math.min(h, b); y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; s += Math.abs(2 * Y[i] - Y[i - 1] - Y[i + 1]); n++; } return n ? s / n : 0; };
  const seam = (y) => { let p = 0, q = 0; for (let x = 0; x < w; x++) { const v = Y[(y + 2) * w + x] - Y[(y - 2) * w + x]; if (v > 2) p++; if (v < -2) q++; } return Math.max(p, q) / w; };
  let top = 0, end = h; const far = Math.round(h * 0.2);
  for (let y = 4; y < far; y++) { if (seam(y) > 0.9 && rough(0, y - 2) < 0.45 * rough(y + 3, y + 3 + far)) top = y + 1; else if (top) break; }
  for (let y = h - 5; y > h - far; y--) { if (seam(y) > 0.9 && rough(y + 3, h) < 0.45 * rough(y - 3 - far, y - 3)) end = y - 1; else if (end < h) break; }
  if (!top && end === h) return c;
  const k = c.height / h, z = make(c.width, Math.round((end - top) * k)); ctx(z).drawImage(c, 0, -Math.round(top * k)); z.cutTop = Math.round(top * k); z.fullH = c.height; return z;
}
async function fitSamples(list, src, o) {
  if (o.raw || o.mask || !list.length || freeShot(o)) return list;
  const [F, w, h] = await facesOf(src), big = (L) => [...L].sort((a, b) => b.h - a.h)[0], f = big(F); if (!f) return list;
  return Promise.all(list.map(async (s) => {
    try {
      const im = await decode(await read(s)), [G, gw, gh] = await facesOf(im), g = big(G); if (!g) return s;
      const H = h >= w ? 2048 : Math.round((2048 * h) / w), W = Math.round((H * w) / h), want = (f.h / h) * H, k = Math.max(want / g.h, 0.55 * Math.max(W / gw, H / gh)); // không thu nhỏ quá để còn thấy vải và không phải nối phông quá nhiều
      if (k > 0.87 * Math.max(W / gw, H / gh)) return s;
      const pw = gw * k, ph = gh * k, put = (at, size, all) => (size <= all ? Math.max(0, Math.min(all - size, at)) : Math.min(0, Math.max(all - size, at)));
      const rim = await freeRim(im), y = ph < H && rim[3] < 0.02 ? H - ph : put((f.y / h) * H - g.y * k, ph, H);
      return await toBlob(growEdges(im, W, H, Math.round(put((f.x / w) * W - g.x * k, pw, W)), Math.round(y), Math.round(pw), Math.round(ph), rim), "image/jpeg");
    } catch { return s; }
  }));
}
// ---- Ảnh mẫu chỉ để học phong cách: xóa người mẫu trước khi gửi, AI không thấy thì không chép dáng, mặt, tóc ----
// "all" xóa cả người, "dau" chỉ xóa đầu tóc (khi cần lấy trang phục), "" để nguyên
async function hideWho(blob, kind) {
  try {
    const im = asCanvas(limit(await decode(await read(blob)), 1536)), k = Math.min(1, 480 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), who = new Uint8Array(w * h);
    for (const z of kind === "all" ? ["person"] : ["face", "hair"]) try { alphaOf(await segment(im, z), w, h).forEach((v, i) => { if (v > who[i]) who[i] = v; }); } catch {}
    if (kind === "dau") for (const f of await meshAll(im)) { const c = make(w, h), g = ctx(c); g.fillStyle = "#f00"; g.beginPath(); g.ellipse(f.x * k, (f.y - f.h * 0.12) * k, f.w * k * 0.72, f.h * k * 0.78, 0, 0, 7); g.fill(); alphaOf(c).forEach((v, i) => { if (v > who[i]) who[i] = v; }); }
    let n = 0; for (const v of who) if (v > 127) n++; if (n < w * h * 0.004) return blob;
    const near = floatBlur(Float32Array.from(who, (v) => (v > 60 ? 1 : 0)), w, h, 0.012), grown = near.map((v) => (v > 0.06 ? 1 : 0)), small = stretch(im, w, h), F = fillFrom(small, grown, w, h), soft = floatBlur(grown, w, h, 0.008), P = make(w, h), d = ctx(P).createImageData(w, h);
    for (let i = 0; i < w * h; i++) d.data.set([F[i * 3], F[i * 3 + 1], F[i * 3 + 2], Math.min(1, soft[i] * 1.5) * 255], i * 4); ctx(P).putImageData(d, 0, 0);
    const g = ctx(im); g.imageSmoothingQuality = "high"; g.drawImage(P, 0, 0, im.width, im.height); return await toBlob(im, "image/jpeg");
  } catch { return blob; }
}
const HIDNOTE = "\n\nẢNH MẪU ĐÃ XÓA NGƯỜI MẪU: chỉ học phông, ánh sáng, tông màu, chất liệu" + " và trang phục nếu yêu cầu có nhắc. Người trong kết quả là đúng người trong ảnh đầu tiên, giữ nguyên gương mặt, kiểu tóc, góc đầu, dáng ngồi hay đứng. Không vẽ người khác, không tạo dáng khác.";
const hidden = new WeakMap();
// Căn cỡ rồi che người mẫu. o.hide[i] là cách che ảnh mẫu thứ i, ảnh cắt mặt của khách nằm sau cùng nên không bị đụng tới
async function prepSamples(o, src, q) {
  const fit = o.exact ? await (async (n) => [...o.samples.slice(0, n), ...(await fitSamples(o.samples.slice(n, n + 1), src, o)), ...o.samples.slice(n + 1)])(o.flatFirst ? 1 : 0) : await fitSamples(o.samples, src, o), skip = o.loops ? o.samples.length - (o.restSamples ?? 0) : 0; let some = false;
  const out = await Promise.all(fit.map((b, i) => { const kind = i < skip || o.raw || freePose(o) ? "" : o.hide?.[i - skip] || ""; if (!kind) return b; some = true; let m = hidden.get(b); if (!m) hidden.set(b, (m = {})); return (m[kind] ??= hideWho(b, kind)); }));
  q.samples = [...out, ...q.samples.slice(o.samples.length)]; if (fit.some((x, i) => x !== o.samples[i])) q.prompt += PADNOTE; if (some) q.prompt += HIDNOTE;
}
// ---- Kiểm tra đúng người, đúng góc đầu, đúng tóc. Sai thì vẽ lại, vẫn sai thì đặt người thật lên phông mới ----
async function sameWho(src, r, o) {
  if (/góc quay|kiểu tóc/.test(r.shot || "")) return false;
  try {
    const a = asCanvas(limit(src, 2000)), b = asCanvas(limit(r, 2000)), A = (await meshAll(a)).filter((f) => f.w > 46), B = await meshAll(b); if (!A.length) return true; if (B.length < A.length) return false;
    return pairFaces(A, B, b.width / a.width, b.height / a.height).every(([x, y]) => dot(faceChip(a, x), faceChip(b, y)) > 0.5 && (freePose(o) || Math.abs(x.yaw - y.yaw) < 0.2));
  } catch { return true; }
}
async function paintTrue(src, q, o, j, stage) {
  const a = await paintLocked(src, q, o, j.signal, stage); if (o.lightOnly || o.faceFree || (await sameWho(src, a, o))) return a;
  stage("AI vẽ sai người hoặc sai dáng, đang vẽ lại");
  const own = o.faces?.length ? q.samples.slice(-o.faces.length) : [], rest = own.length ? q.samples.slice(0, -own.length) : q.samples, skip = o.loops ? rest.length - (o.restSamples ?? 0) : 0;
  const clean = [...rest.slice(0, skip), ...(await Promise.all(rest.slice(skip).map((b) => hideWho(b, "all"))))];
  const q2 = { ...q, ready: undefined, samples: [...clean, ...own], prompt: q.prompt + (clean.length > skip ? HIDNOTE : "") + "\n\nLẦN TRƯỚC BỊ LỖI: kết quả vẽ sang người khác hoặc đổi góc đầu, dáng, kiểu tóc. Lần này coi ảnh đầu tiên là ảnh chụp thật phải chỉnh, không vẽ mới: giữ y nguyên người, từng đường nét mặt, tóc và dáng." };
  const b = await paintLocked(src, q2, o, j.signal, stage); if (await sameWho(src, b, o)) return b;
  // Làm giống ảnh chuẩn thì không quay về người mặc đồ cũ: đầu thật được dán lại ở bước cuối
  if (o.exact) return b;
  stage("Giữ người thật, chỉ lấy phông mới"); const z = await keepWho(j, src, b, stage); z.who = true; return z;
}
// Đốm phông rời: không dính vào người, sáng hơn phông quanh nó và tròn gọn. Sợi tóc rời thì mảnh hoặc tối nên giữ lại
function dropSpecks(d, A, B, W, H) {
  const N = W * H, seen = new Uint8Array(N), max = N * 0.0005;
  for (let s = 0; s < N; s++) if (!seen[s] && d[4 * s + 3] > 8) {
    const L = [s]; seen[s] = 1; let a = W, b = H, e = 0, f = 0, lift = 0;
    for (let q = 0; q < L.length; q++) { const i = L[q], x = i % W, y = (i / W) | 0; a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y); lift += lumOf(A[4 * i], A[4 * i + 1], A[4 * i + 2]) - lumOf(B[4 * i], B[4 * i + 1], B[4 * i + 2]);
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v, t = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !seen[t] && d[4 * t + 3] > 8) { seen[t] = 1; L.push(t); } } }
    const m = Math.max(e - a, f - b) + 1; if (L.length < max && ((lift > 0 && L.length > m * m * 0.12) || m < 5)) for (const i of L) d[4 * i + 3] = 0;
  }
}
// Phông gốc trơn thì tách người theo độ chênh với phông: mép tóc mịn, áo không thủng. Phông rối thì giữ mặt nạ có sẵn
async function fineWho(src, m, box, pa, w, h) {
  const S = stretch(src, w, h), near = floatBlur(Float32Array.from(pa, (v) => (v > 60 ? 1 : 0)), w, h, 0.02), Old = fillFrom(S, near.map((v) => (v > 0.04 ? 1 : 0)), w, h), sd = pixels(S); let e = 0, n = 0;
  for (let i = 0; i < w * h; i++) if (near[i] < 0.03 && i < w * h * 0.7) { e += Math.abs(lumOf(sd[4 * i], sd[4 * i + 1], sd[4 * i + 2]) - lumOf(Old[3 * i], Old[3 * i + 1], Old[3 * i + 2])); n++; } if (!n || e / n > 7) return m;
  // Bóng người đổ lên phông: cùng sắc với phông, chỉ tối hơn và mịn. Coi là phông, tóc nằm trên bóng thì so với màu bóng
  const N = w * h, y = Float32Array.from(near, (_, i) => lumOf(sd[4 * i], sd[4 * i + 1], sd[4 * i + 2])), y1 = floatBlur(y, w, h, 0.004), rough = floatBlur(y.map((v, i) => Math.abs(v - y1[i])), w, h, 0.004), dim = new Float32Array(N), Dark = Float32Array.from(Old);
  for (let i = 0; i < N; i++) { if (pa[i] > 60) continue; let ab = 0, bb = 1; for (let c = 0; c < 3; c++) { ab += sd[4 * i + c] * Old[3 * i + c]; bb += Old[3 * i + c] ** 2; } const s = ab / bb; let e = 0; for (let c = 0; c < 3; c++) e = Math.max(e, Math.abs(sd[4 * i + c] - s * Old[3 * i + c])); // Bóng gắt gần đen vẫn ngả màu phông, tóc và áo đen thì không
    const hue = (d, j) => { const m = (d[j] + d[j + 1] + d[j + 2]) / 3; return [d[j] - m, d[j + 1] - m, d[j + 2] - m, m || 1]; }, u = hue(Old, 3 * i), v = hue(sd, 4 * i), z = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, sure = z > (u[3] * 0.18) ** 2 ? (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / z / (v[3] / u[3]) : 0, tint = sure > 0.7; // sợi tóc lẫn phông thì nhạt sắc hơn 1, bóng thì đậm hơn
    if (s > (tint ? 0.1 : 0.3) && s < 0.95 && e < 11 && rough[i] < (sure > 1 ? 14 : 5)) dim[i] = 1; }
  // Máy tách người hay gộp mảng bóng sát đầu vào người. Phía trên cằm, ngoài tóc, liền với bóng mà đúng sắc phông thì vẫn là bóng
  let lost = null; if (dim.some((v) => v)) try {
    const [hair, face] = await Promise.all(["hair", "face"].map(async (z) => alphaOf(await segment(src, z), w, h))), wide = floatBlur(Float32Array.from(hair, (v) => (v > 90 ? 1 : 0)), w, h, 0.004); let chin = 0; for (let i = 0; i < N; i++) if (face[i] > 127) chin = (i / w) | 0;
    const like = (i) => { if (pa[i] <= 60 || wide[i] > 0.3 || face[i] > 40) return false; const o = [0, 1, 2].map((c) => Old[3 * i + c]), v = [0, 1, 2].map((c) => sd[4 * i + c]), m = (o[0] + o[1] + o[2]) / 3, n = (v[0] + v[1] + v[2]) / 3; let p = 0, z = 0; for (let c = 0; c < 3; c++) { p += (o[c] - m) * (v[c] - n); z += (o[c] - m) ** 2; } return z > (m * 0.18) ** 2 && n < m * 0.85 && p / z / (n / m) > 0.75; };
    const L = [], at = new Float32Array(N), far = h * 0.06; for (let i = 0; i < chin * w; i++) if (dim[i]) { L.push(i); at[i] = 1; }
    for (let q = 0; q < L.length; q++) { const i = L[q], X = i % w; if (at[i] > far) continue; for (const t of [X && i - 1, X < w - 1 && i + 1, i - w, i + w]) if (t > 0 && t < chin * w && !at[t] && like(t)) { at[t] = at[i] + 1; L.push(t); } }
    const hit = Float32Array.from(at, (v, i) => (v && pa[i] > 60 ? 1 : 0)); if (hit.some((v) => v)) { lost = floatBlur(hit, w, h, 0.002); for (let i = 0; i < N; i++) if (hit[i]) dim[i] = 1; }
  } catch {}
  const deep = new Float32Array(N); for (const q of [0.02, 0.006]) { const V = floatBlur(dim, w, h, q), C = [0, 1, 2].map((c) => floatBlur(dim.map((v, i) => v * sd[4 * i + c]), w, h, q)); for (let i = 0; i < N; i++) { const a = sat(V[i] * 5); if (!a) continue; deep[i] = Math.max(deep[i], a); for (let c = 0; c < 3; c++) Dark[3 * i + c] += (C[c][i] / V[i] - Dark[3 * i + c]) * a; } }
  fineWho.back = Dark; fineWho.dim = dim;
  const k = Math.min(1, 2400 / Math.max(src.width, src.height)), W = Math.round(src.width * k), H = Math.round(src.height * k), P = make(w, h), pd = ctx(P).createImageData(w, h); for (let i = 0; i < w * h; i++) pd.data.set([Old[3 * i], Old[3 * i + 1], Old[3 * i + 2], 255], 4 * i); ctx(P).putImageData(pd, 0, 0);
  const A = pixels(stretch(src, W, H)), B = pixels(stretch(P, W, H)), Z = make(w, h), zd = ctx(Z).createImageData(w, h), core = alphaOf(blurMask(stretch(m, W, H), Math.max(W, H) * 0.004), W, H), out = make(W, H), im = ctx(out).createImageData(W, H);
  for (let i = 0; i < N; i++) zd.data.set([Dark[3 * i], Dark[3 * i + 1], Dark[3 * i + 2], 255], 4 * i); ctx(Z).putImageData(zd, 0, 0); const D = pixels(stretch(Z, W, H));
  if (lost) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = lost[Math.min(h - 1, ((y * h) / H) | 0) * w + Math.min(w - 1, ((x * w) / W) | 0)]; if (v > 0.05) core[y * W + x] *= 1 - sat(v * 2); }
  // Phông có vân loang: đo độ loang ở vùng trống. Đốm nằm trong mức loang đó, hoặc lệch màu ngược hướng với tóc và áo sát đó, là phông chứ không phải người
  const diff = (i) => { // khoảng cách tới dải màu từ phông sáng đến phông trong bóng
    let t = 0, u = 0; for (let e = 4 * i; e < 4 * i + 3; e++) { const v = D[e] - B[e]; t += (A[e] - B[e]) * v; u += v * v; } t = u > 48 ? Math.min(1.1, Math.max(0, t / u)) : 0; let m = 0; for (let e = 4 * i; e < 4 * i + 3; e++) m = Math.max(m, Math.abs(A[e] - B[e] - t * (D[e] - B[e]))); return m;
  }, hist = new Uint32Array(256); let all = 0; for (let y = 0; y < H * 0.9; y += 3) for (let x = 0; x < W; x += 3) if (near[Math.min(h - 1, ((y * h) / H) | 0) * w + Math.min(w - 1, ((x * w) / W) | 0)] < 0.01) { hist[Math.min(255, diff(y * W + x) | 0)]++; all++; }
  const at = (p) => { let s = 0; for (let v = 0; v < 256; v++) if ((s += hist[v]) >= all * p) return v; return 14; }, lo = Math.max(14, Math.min(26, at(0.95))), hi = Math.max(14, Math.min(48, at(0.997) + 4)); let F = null;
  if (hi > 16) { const f = fillFrom(S, Float32Array.from(pa, (v) => (v > 200 ? 0 : 1)), w, h), z = make(w, h), q = ctx(z).createImageData(w, h); for (let i = 0; i < w * h; i++) q.data.set([f[3 * i], f[3 * i + 1], f[3 * i + 2], 255], 4 * i); ctx(z).putImageData(q, 0, 0); F = pixels(stretch(z, W, H)); }
  fineWho.noise = [lo, hi];
  for (let i = 0; i < W * H; i++) { const d = diff(i); let cut = 14; if (F) { let t = 0, u = 0; for (let e = 0; e < 3; e++) { const v = F[4 * i + e] - B[4 * i + e]; t += (A[4 * i + e] - B[4 * i + e]) * v; u += v * v; } const s = sat((t / Math.max(u, 400) - 0.05) / 0.25); cut = hi + (lo - hi) * s; } const a = sat((d - cut) / 46), c = sat((core[i] - 225) / 28); im.data[4 * i + 3] = 255 * Math.max(c, a); }
  dropSpecks(im.data, A, B, W, H); ctx(out).putImageData(im, 0, 0); return out;
}
async function keepWho(j, src, pic, stage) {
  const W = src.width, H = src.height, over = stretch(pic, W, H), k = 640 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), m = await matteOf(j, src, stage), S = stretch(src, w, h), V = stretch(over, w, h);
  const one = async (c, z) => { try { return alphaOf(await segment(c, z), w, h); } catch { return new Uint8Array(w * h); } }, pa = await one(S, "person"), pb = await one(V, "person");
  // Phông mới phía sau người do AI vẽ được lấp bằng màu phông quanh đó
  // Hoa, bánh, đồ trên bàn: nét ở hai ảnh trùng nhau nên giữ lại, không lấp
  const lum = (c) => { const d = pixels(c), a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); return a; }, fb = (a) => floatBlur(a, w, h, 0.012), x = lum(S), y = lum(V), mx = fb(x), my = fb(y), vx = fb(x.map((v) => v * v)), vy = fb(y.map((v) => v * v)), xy = fb(x.map((v, i) => v * y[i]));
  const alike = fb(x.map((_, i) => { const a = Math.max(0, vx[i] - mx[i] ** 2), b = Math.max(0, vy[i] - my[i] ** 2); return a > 12 && b > 12 && pa[i] < 128 && (xy[i] - mx[i] * my[i]) / Math.sqrt(a * b) > 0.72 ? 1 : 0; }));
  const g0 = floatBlur(Float32Array.from(pb, (v, i) => (v > 60 && alike[i] < 0.3 ? 1 : 0)), w, h, 0.014), gone = g0.map((v, i) => (v > 0.05 && alike[i] < 0.45 ? 1 : 0)), F0 = fillFrom(V, gone, w, h), vd = pixels(V), rim = floatBlur(gone, w, h, 0.05), bits = floatBlur(Float32Array.from(gone, (_, i) => (rim[i] > 0.01 && alike[i] < 0.3 && Math.abs(lumOf(vd[4 * i], vd[4 * i + 1], vd[4 * i + 2]) - lumOf(F0[3 * i], F0[3 * i + 1], F0[3 * i + 2])) > 20 ? 1 : 0)), w, h, 0.008); for (let i = 0; i < gone.length; i++) if (bits[i] > 0.06 && alike[i] < 0.45) gone[i] = 1; const F = fillFrom(V, gone, w, h), soft = floatBlur(gone, w, h, 0.006), P = make(w, h), d = ctx(P).createImageData(w, h); for (let i = 0; i < w * h; i++) d.data.set([F[i * 3], F[i * 3 + 1], F[i * 3 + 2], Math.min(1, soft[i] * 1.5) * 255], i * 4); ctx(P).putImageData(d, 0, 0);
  const out = over, G = ctx(out); G.imageSmoothingQuality = "high"; G.drawImage(P, 0, 0, W, H);
  // Người thật: giới hạn trong vùng người, đổi nhẹ sáng và màu theo da của ảnh mới
  const box = blurMask(stretch(await segment(S, "person"), w, h), 13), lim = ctx(box).getImageData(0, 0, w, h); for (let i = 3; i < lim.data.length; i += 4) lim.data[i] = Math.min(255, lim.data[i] * 9); ctx(box).putImageData(lim, 0, 0);
  const mean = async (c) => { const a = await one(c, "face"), x = pixels(c), s = [0, 0, 0]; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] > 200) { n++; for (let q = 0; q < 3; q++) s[q] += x[4 * i + q]; } return n > 60 ? s.map((v) => v / n) : null; }, A = await mean(S), B = await mean(V), gain = A && B ? A.map((v, i) => Math.max(0.82, Math.min(1.2, (B[i] / v) ** 0.6))) : [1, 1, 1];
  const who = stretch(src, W, H), wg = ctx(who), im = wg.getImageData(0, 0, W, H); for (let i = 0; i < im.data.length; i += 4) for (let q = 0; q < 3; q++) { const v = im.data[i + q], t = v * gain[q]; im.data[i + q] = gain[q] > 1 && t > 215 ? 215 + 40 * (1 - Math.exp(-(t - 215) / 40)) : t; } wg.putImageData(im, 0, 0);
  wg.globalCompositeOperation = "destination-in"; wg.imageSmoothingQuality = "high"; wg.drawImage(await fineWho(src, m, box, pa, w, h), 0, 0, W, H); wg.drawImage(box, 0, 0, W, H); G.drawImage(who, 0, 0); return out;
}
const PADNOTE = "\n\nẢnh mẫu có thể đã thu nhỏ cho bằng cỡ người của ảnh đầu tiên, phông quanh mép được nối thêm. Kết quả là một tấm ảnh chụp liền: phông nét và phủ kín tới sát bốn mép, không có dải mờ, vạch ngang hay khung viền ở trên và dưới.";
// Khử ánh phông cũ ở mép tóc và kẽ tóc: phông gốc sáng, phông mới tối thì AI hay chừa lại viền sáng.
// Chỉ hạ những điểm sáng hơn phông mới, nằm sát mép tóc, và ở đúng chỗ ảnh gốc lộ phông cũ
const fillFrom = (im, who, w, h) => fillData(ctx(im).getImageData(0, 0, w, h).data, who, w, h);
// Bản chạy ở luồng nền, kết quả y như trên
const fillBack = async (im, who, w, h) => { const d = ctx(im).getImageData(0, 0, w, h).data; return (await fx("fill", { d, who, w, h }, [d.buffer])).a; }, blurBack = async (a, w, h, k) => (await fx("mo", { a, w, h, k })).a;
const sat = (v) => Math.min(1, Math.max(0, v)), lumOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const warm = (r, g, b) => (r - b) / Math.max(24, lumOf(r, g, b));
async function cleanHair(c, orig) {
  const W = c.width, H = c.height, k = Math.min(1, 1600 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), n = w * h;
  const A = stretch(c, w, h), O = stretch(orig, w, h), bin = async (im, kind) => Float32Array.from(alphaOf(await segment(im, kind), w, h), (v) => (v > 127 ? 1 : 0));
  let hair, who, was; try { [hair, who, was] = [await bin(A, "hair"), await bin(A, "person"), await bin(O, "person")]; } catch { return 0; }
  const B = await fillBack(A, who, w, h), Old = await fillBack(O, was, w, h), od = ctx(O).getImageData(0, 0, w, h).data;
  const nearHair = await blurBack(hair, w, h, 0.02), nearBg = await blurBack(who.map((v) => 1 - v), w, h, 0.03), other = await blurBack(who.map((v, i) => (v && !hair[i] ? 1 : 0)), w, h, 0.005);
  const Hc = await fillBack(A, hair.map((v) => 1 - v), w, h), inside = await blurBack(hair, w, h, 0.0025);
  // Phông có vân loang thì vệt sáng ngang mức vân là của phông, không phải quầng phông cũ: đo mức vân ở vùng trống gần tóc
  const ad = pixels(A), wideHair = floatBlur(hair, w, h, 0.08), up = [], anyUp = []; for (let i = 0; i < n; i += 2) if (!who[i] && nearBg[i] > 0.97) { const v = lumOf(ad[4 * i], ad[4 * i + 1], ad[4 * i + 2]) - lumOf(B[3 * i], B[3 * i + 1], B[3 * i + 2]); (wideHair[i] > 0.01 ? up : anyUp).push(v); }
  const lot = up.length > 400 ? up : anyUp; lot.sort((x, y) => x - y); const vein = Math.max(0, Math.min(45, (lot[Math.floor(lot.length * 0.99)] ?? 0) * 1.25 - 3)); cleanHair.vein = vein;
  const seen = new Float32Array(n), map = make(w, h), hm = make(w, h), hd = ctx(hm).createImageData(w, h), wm = make(w, h), bd = ctx(map).createImageData(w, h), wd = ctx(wm).createImageData(w, h);
  // Chỗ ảnh gốc lộ phông cũ. Sát mép người thì chỉ cần sáng gần bằng phông cũ, còn trong khối tóc phải đúng màu phông cũ:
  // lọn tóc nâu bắt sáng trước phông gỗ, phông vàng cũng sáng nhưng là tóc thật, không được thay
  const rim = await blurBack(was.map((v) => 1 - v), w, h, 0.004), Ho = await fillBack(O, hair.map((v, i) => (v && was[i] ? 0 : 1)), w, h);
  for (let i = 0; i < n; i++) {
    const p = i * 4, q = i * 3, far = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), o = [od[p], od[p + 1], od[p + 2]], b = [Old[q], Old[q + 1], Old[q + 2]];
    const bright = sat((lumOf(...o) / Math.max(1, lumOf(...b)) - 0.3) / 0.2), like = 1 - sat((far(o, b) / Math.max(30, far([Ho[q], Ho[q + 1], Ho[q + 2]], b)) - 0.25) / 0.2);
    seen[i] = bright * Math.max(like, sat((rim[i] - 0.12) / 0.2));
  }
  const lit = await blurBack(seen, w, h, 0.0015); let top = h, end = 0;
  for (let i = 0; i < n; i++) {
    const j = i * 3, gap = lumOf(Old[j], Old[j + 1], Old[j + 2]) - lumOf(B[j], B[j + 1], B[j + 2]);
    const v = sat(nearHair[i] * 5) * sat(nearBg[i] * 8 - 0.4) * (1 - sat(other[i] * 2.5)) * sat(lit[i] * 2.5) * sat((gap - 12) / 30);
    const p = i * 4, x = bd.data, y = wd.data, z = hd.data; x[p] = B[j]; x[p + 1] = B[j + 1]; x[p + 2] = B[j + 2]; z[p] = Hc[j]; z[p + 1] = Hc[j + 1]; z[p + 2] = Hc[j + 2]; y[p] = v * 255; y[p + 1] = sat(0.5 + warm(Old[j], Old[j + 1], Old[j + 2])) * 255; y[p + 2] = inside[i] * 255; x[p + 3] = y[p + 3] = z[p + 3] = 255;
    if (v > 0.02) { const y = (i / w) | 0; if (y < top) top = y; end = y; }
  }
  if (top >= end) return 0;
  ctx(map).putImageData(bd, 0, 0); ctx(wm).putImageData(wd, 0, 0); ctx(hm).putImageData(hd, 0, 0);
  const y0 = Math.max(0, Math.floor(top / k) - 2), y1 = Math.min(H, Math.ceil((end + 1) / k) + 2), g = ctx(c); let done = 0;
  for (let y = y0; y < y1; y += 512) {
    const t = Math.min(512, y1 - y), part = (m) => { const z = make(W, t); ctx(z).drawImage(m, 0, -y, W, H); return ctx(z).getImageData(0, 0, W, t).data; };
    const im = g.getImageData(0, y, W, t), d = im.data, P = part(map), Q = part(wm), S = part(hm);
    for (let i = 0; i < d.length; i += 4) if (Q[i] > 4) {
      const L = lumOf(d[i], d[i + 1], d[i + 2]), M = lumOf(P[i], P[i + 1], P[i + 2]); const free = vein * (1 - sat((Q[i + 2] / 255 - 0.35) / 0.4)); if (L <= M + free) continue;
      // Ấm hơn hẳn phông cũ là da hoặc tóc nâu bắt sáng, chừa ra
      const a = (Q[i] / 255) * sat((L - M - free) / (6 + M * 0.15)) * (1 - sat((warm(d[i], d[i + 1], d[i + 2]) - Q[i + 1] / 255 + 0.5 - 0.12) / 0.24)); if (a < 0.01) continue; done++;
      // Sợi tơ sáng nằm ngoài khối tóc thì đổi về màu tóc cho mềm, kẽ hở trong tóc thì trả về màu phông
      const f = 0.42 * sat((L - M - 8) / 45) * (1 - sat(Q[i + 2] / 255 * 1.3 - 0.3));
      for (let q = 0; q < 3; q++) d[i + q] += a * (P[i + q] + f * (S[i + q] - P[i + q]) - d[i + q]);
    }
    g.putImageData(im, 0, y); await new Promise((r) => setTimeout(r));
  }
  return done;
}
