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
const HAIR = "\n\nTÓC (bắt buộc, ưu tiên hơn mọi ý khác và hơn ảnh mẫu): giữ y nguyên kiểu tóc từng người trong ảnh đầu tiên: độ dài, màu, thẳng hay xoăn, buộc, búi hay thả, độ phồng, đường ngôi, mái, chân tóc, tóc nằm trước hay sau vai và vị trí từng lọn lớn. Không thêm mái, không thêm lọn tóc bay, không uốn, không duỗi, không búi hay xõa lại. Tóc của người trong ảnh mẫu và mọi câu tả kiểu tóc khác đều bỏ qua. Chỉ được đổi ánh sáng rọi lên tóc." + EDGE;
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
  if (!mask && !z.shot && !freeShot(o) && lockHair(o)) try { if ((await hairMatch(c, z)) < HAIR_MIN) z.shot = "AI đổi kiểu tóc so với ảnh gốc, nên chạy lại"; } catch {}
  return z;
}
const HAIR_MIN = 0.65; // đo thử: cùng kiểu 0.8 đến 1, khác kiểu 0.1 đến 0.35
// Nới ảnh vừa đủ để phủ kín khung, không soi gương mép (sẽ ra hai khuỷu tay). Hở quá 4% thì trả null
function coverFrame(N, b, W, H) {
  // Phần ảnh thật bên trong N, bỏ viền soi gương đã nới lúc gửi đi
  const k = b ? N[2] / b.W : 1, I = b ? [N[0] + b.x * k, N[1] + b.y * k, W * k, H * k] : N;
  const gap = Math.max(I[0] / W, I[1] / H, 1 - (I[0] + I[2]) / W, 1 - (I[1] + I[3]) / H);
  if (gap > 0.04) return null;
  const e = Math.max(1, W / I[2], H / I[3]), w = I[2] * e, h = I[3] * e, hold = (v, lo) => Math.min(0, Math.max(lo, v));
  const x = hold(I[0] - (w - I[2]) / 2, W - w), y = hold(I[1] - (h - I[3]) / 2, H - h);
  return b ? [x - b.x * k * e, y - b.y * k * e, N[2] * e, N[3] * e] : [x, y, w, h];
}
async function alignShot(pic, c, o, mask, matted) {
  if (!mask && !freeShot(o)) try { pic = await fixBody(pic, c); } catch {}
  const W = c.width, H = c.height, b = matted && matteBox(W, H), near = (r) => Math.abs(pic.width / pic.height / r - 1) < 0.04;
  let R, cut = false;
  if (b && near(b.W / b.H)) R = [-b.x, -b.y, b.W, b.H];
  else if (near(W / H)) R = [0, 0, W, H];
  else { const k = Math.max(W / pic.width, H / pic.height); cut = true; R = [(W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k]; }
  const pad = b && !cut && R[2] === b.W ? R : null; let shot = "", moved = false, gap = null;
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
        const C = coverFrame(N, R === pad ? b : null, W, H);
        if (C) { R = C; moved = true; }
        else if (s > 0.5) gap = N;
        if (!C) shot = s < 0.98 ? "AI vẽ cảnh gần hơn ảnh gốc khoảng " + Math.round((1 / s - 1) * 100) + "%, phần bị mất không bù được, nên chạy lại" : "AI dời người khỏi vị trí gốc, nên chạy lại";
      }
    }
  } catch {}
  if (!moved && !cut && R[0] === 0) { const z = scalePic(pic); if (shot) z.shot = shot; if (gap) z.gap = gapFrame(pic, gap, R === pad ? b : null, W, H); return z; }
  const k = pic.width / R[2], z = make(Math.round(W * k), Math.round(H * k)), f = z.width / W, g = z.height / H;
  const G = ctx(z); G.imageSmoothingQuality = "high"; G.drawImage(pic, R[0] * f, R[1] * g, R[2] * f, R[3] * g);
  if (cut && !moved) z.reframed = true;
  if (shot) z.shot = shot;
  if (gap) z.gap = gapFrame(pic, gap, R === pad ? b : null, W, H);
  return z;
}
// AI vẽ gần quá: đặt ảnh AI vào đúng cỡ, đúng chỗ trong khung gốc. Trả về khung còn hở và ô [x, y, w, h] đã có hình
let fillEdge = true;
const HOLE = "#808080";
function gapFrame(pic, N, b, W, H) {
  const k = Math.min(pic.width / N[2], 4096 / Math.max(W, H)), z = make(Math.round(W * k), Math.round(H * k)), f = z.width / W, g = z.height / H, u = b ? N[2] / b.W : 1;
  const I = b ? [N[0] + b.x * u, N[1] + b.y * u, W * u, H * u] : N, x = Math.max(0, I[0] * f), y = Math.max(0, I[1] * g), r = Math.min(z.width, (I[0] + I[2]) * f), d = Math.min(z.height, (I[1] + I[3]) * g), G = ctx(z);
  G.fillStyle = HOLE; G.fillRect(0, 0, z.width, z.height); G.imageSmoothingQuality = "high";
  G.save(); G.beginPath(); G.rect(x, y, r - x, d - y); G.clip(); G.drawImage(pic, N[0] * f, N[1] * g, N[2] * f, N[3] * g); G.restore();
  return { frame: z, box: [x, y, r - x, d - y] };
}
// Nhờ AI vẽ tiếp phần viền còn hở. Phần giữa luôn lấy từ khung đã căn nên cỡ người không đổi nữa
async function fillShot({ frame, box }, q, signal) {
  const W = frame.width, H = frame.height, [x, y, w, h] = box;
  const prompt = "Ảnh này có phần viền xám trơn chưa có hình. Vẽ tiếp cảnh vào đúng phần xám cho liền với phần ảnh đã có: nối tiếp phông, mặt nước, cây, sàn, trang phục và cơ thể bị cắt ở mép phần ảnh, cùng ánh sáng, màu, độ nhòe và hạt ảnh. Phần ảnh đã có giữ y nguyên từng điểm: không phóng to, không thu nhỏ, không dời, không đổi người, mặt, tóc, tay, trang phục. Kết quả kín hết khung, không còn màu xám, không viền, không thêm người, chữ hay vật lạ.";
  let F = await paintAI(frame, { ...q, prompt, want: prompt, rules: "", samples: [], ready: undefined, free: true, matted: undefined }, signal);
  F = await alignShot(F, frame, { rules: "" }, null, false);
  if (F.shot) throw Error("AI lại đổi cỡ cảnh khi vẽ bù viền");
  F = stretch(F, W, H);
  // Căn màu: lấy chênh lệch ở phần giữa, lan dần ra viền
  const k = 400 / Math.max(W, H), a = Math.round(W * k), b = Math.round(H * k), n = a * b, A = pixels(stretch(frame, a, b)), B = pixels(stretch(F, a, b)), out = new Float32Array(n), D = make(a, b), dd = ctx(D).createImageData(a, b);
  for (let i = 0; i < n; i++) { const X = i % a, Y = (i / a) | 0; out[i] = X < x * k + 3 || Y < y * k + 3 || X > (x + w) * k - 4 || Y > (y + h) * k - 4 ? 1 : 0; for (let c = 0; c < 3; c++) dd.data[i * 4 + c] = 128 + Math.max(-60, Math.min(60, A[i * 4 + c] - B[i * 4 + c])); dd.data[i * 4 + 3] = 255; }
  ctx(D).putImageData(dd, 0, 0);
  const E = fillFrom(D, out, a, b); for (let i = 0; i < n; i++) dd.data.set([E[i * 3], E[i * 3 + 1], E[i * 3 + 2]], i * 4); ctx(D).putImageData(dd, 0, 0);
  const g = ctx(F), S = pixels(stretch(D, W, H)), im = g.getImageData(0, 0, W, H), P = im.data; for (let i = 0; i < P.length; i++) if (i % 4 < 3) P[i] += S[i] - 128; g.putImageData(im, 0, 0);
  // Dán phần giữa lên, mép có viền hở thì hòa mềm
  const e = Math.max(4, Math.round(Math.max(W, H) * 0.012)), m = make(W, H), M = ctx(m), L = x > 1 ? x + e * 1.6 : -4 * e, T = y > 1 ? y + e * 1.6 : -4 * e, R = x + w < W - 1 ? x + w - e * 1.6 : W + 4 * e, U = y + h < H - 1 ? y + h - e * 1.6 : H + 4 * e;
  M.filter = "blur(" + e / 2 + "px)"; M.fillRect(L, T, R - L, U - T); M.filter = "none"; M.globalCompositeOperation = "source-in"; M.drawImage(frame, 0, 0); g.drawImage(m, 0, 0);
  return F;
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
  const W = pic.width, H = pic.height, K = r.groups.flatMap(([o, p]) => p.map((v, i) => [r.go(o[i]), v, 1 / p.length]));
  if (K.some(([q, p]) => Math.hypot(q[0] - p[0], q[1] - p[1]) > r.fh * 0.6)) return pic;
  const eps = (r.fh * 0.12) ** 2, step = 16, gw = Math.ceil(W / step) + 1, gh = Math.ceil(H / step) + 1, dx = new Float32Array(gw * gh), dy = new Float32Array(gw * gh), edge = Math.min(W, H) * 0.12;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = i * step, y = j * step; let s = 0, qx = 0, qy = 0, px = 0, py = 0; const w = K.map(([q, , g]) => g / ((q[0] - x) ** 2 + (q[1] - y) ** 2 + eps) ** 1.25);
    K.forEach(([q, p], n) => { s += w[n]; qx += w[n] * q[0]; qy += w[n] * q[1]; px += w[n] * p[0]; py += w[n] * p[1]; }); qx /= s; qy /= s; px /= s; py /= s;
    let a = 0, b = 0, u = 0; K.forEach(([q, p], n) => { const X = q[0] - qx, Y = q[1] - qy, U = p[0] - px, V = p[1] - py; a += w[n] * (X * U + Y * V); b += w[n] * (X * V - Y * U); u += w[n] * (X * X + Y * Y); });
    const X = x - qx, Y = y - qy, d = Math.max(0, Math.min(1, Math.min(x, y, W - x, H - y) / edge)), k = d * d * (3 - 2 * d);
    dx[j * gw + i] = k * ((a * X - b * Y) / u + px - x); dy[j * gw + i] = k * ((b * X + a * Y) / u + py - y);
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
async function fitSamples(list, src, o) {
  if (o.raw || o.mask || !list.length || freeShot(o)) return list;
  const [F, w, h] = await facesOf(src), big = (L) => [...L].sort((a, b) => b.h - a.h)[0], f = big(F); if (!f) return list;
  return Promise.all(list.map(async (s) => {
    try {
      const im = await decode(await read(s)), [G, gw, gh] = await facesOf(im), g = big(G); if (!g) return s;
      const H = h >= w ? 2048 : Math.round((2048 * h) / w), W = Math.round((H * w) / h), want = (f.h / h) * H, k = Math.max(want / g.h, 0.42 * Math.max(W / gw, H / gh)); // không thu nhỏ quá để còn thấy vải
      if (k > 0.87 * Math.max(W / gw, H / gh)) return s;
      const z = make(W, H), G2 = ctx(z), pw = gw * k, ph = gh * k, put = (at, size, all) => (size <= all ? Math.max(0, Math.min(all - size, at)) : Math.min(0, Math.max(all - size, at))), c = Math.max(W / gw, H / gh) * 1.15;
      G2.filter = "blur(" + Math.round(H * 0.15) + "px)"; G2.drawImage(im, (W - gw * c) / 2, (H - gh * c) / 2, gw * c, gh * c); G2.filter = "none"; G2.imageSmoothingQuality = "high";
      G2.drawImage(im, put((f.x / w) * W - g.x * k, pw, W), put((f.y / h) * H - g.y * k, ph, H), pw, ph);
      return await toBlob(z, "image/jpeg");
    } catch { return s; }
  }));
}
const PADNOTE = "\n\nẢnh mẫu có thể đã thu nhỏ và đặt trên nền mờ cho bằng cỡ người của ảnh đầu tiên. Phần nền mờ quanh đó chỉ là đệm, không chép vào kết quả.";
// Khử ánh phông cũ ở mép tóc và kẽ tóc: phông gốc sáng, phông mới tối thì AI hay chừa lại viền sáng.
// Chỉ hạ những điểm sáng hơn phông mới, nằm sát mép tóc, và ở đúng chỗ ảnh gốc lộ phông cũ
function fillFrom(im, who, w, h) {
  // Màu phông ở mọi điểm, kể cả sau lưng người: lan dần từ phần phông trống
  const d = ctx(im).getImageData(0, 0, w, h).data, far = floatBlur(who, w, h, 0.008), out = new Float32Array(w * h * 3), left = new Float32Array(w * h).fill(1);
  const v = far.map((x) => (x < 0.02 ? 1 : 0)), ch = [0, 1, 2].map((n) => v.map((x, i) => x * d[i * 4 + n]));
  for (const r of [0.012, 0.03, 0.08, 0.2, 0.5]) {
    const V = floatBlur(v, w, h, r), C = ch.map((c) => floatBlur(c, w, h, r));
    for (let i = 0; i < V.length; i++) if (left[i] > 0 && V[i] > 1e-4) { const t = r === 0.5 ? left[i] : left[i] * Math.min(1, V[i] * 4); for (let n = 0; n < 3; n++) out[i * 3 + n] += (t * C[n][i]) / V[i]; left[i] -= t; }
  }
  return out;
}
function floatBlur(a, w, h, k) {
  const r = Math.max(1, Math.round(Math.max(w, h) * k)); let s = Float32Array.from(a), t = new Float32Array(s.length);
  for (let pass = 0; pass < 2; pass++) for (const [n, m, step, jump] of [[w, h, 1, w], [h, w, w, 1]]) {
    for (let j = 0; j < m; j++) { const o = j * jump; let sum = 0, c = 0;
      for (let i = 0; i < Math.min(r, n); i++) { sum += s[o + i * step]; c++; }
      for (let i = 0; i < n; i++) { if (i + r < n) { sum += s[o + (i + r) * step]; c++; } if (i - r > 0) { sum -= s[o + (i - r - 1) * step]; c--; } t[o + i * step] = sum / c; } }
    [s, t] = [t, s];
  }
  return s;
}
const sat = (v) => Math.min(1, Math.max(0, v)), lumOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const warm = (r, g, b) => (r - b) / Math.max(24, lumOf(r, g, b));
async function cleanHair(c, orig) {
  const W = c.width, H = c.height, k = Math.min(1, 1600 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), n = w * h;
  const A = stretch(c, w, h), O = stretch(orig, w, h), bin = async (im, kind) => Float32Array.from(alphaOf(await segment(im, kind), w, h), (v) => (v > 127 ? 1 : 0));
  let hair, who, was; try { [hair, who, was] = [await bin(A, "hair"), await bin(A, "person"), await bin(O, "person")]; } catch { return 0; }
  const B = fillFrom(A, who, w, h), Old = fillFrom(O, was, w, h), od = ctx(O).getImageData(0, 0, w, h).data;
  const nearHair = floatBlur(hair, w, h, 0.02), nearBg = floatBlur(who.map((v) => 1 - v), w, h, 0.03), other = floatBlur(who.map((v, i) => (v && !hair[i] ? 1 : 0)), w, h, 0.005);
  const Hc = fillFrom(A, hair.map((v) => 1 - v), w, h), inside = floatBlur(hair, w, h, 0.0025);
  const seen = new Float32Array(n), map = make(w, h), hm = make(w, h), hd = ctx(hm).createImageData(w, h), wm = make(w, h), bd = ctx(map).createImageData(w, h), wd = ctx(wm).createImageData(w, h);
  // Chỗ ảnh gốc lộ phông cũ
  for (let i = 0; i < n; i++) seen[i] = sat((lumOf(od[i * 4], od[i * 4 + 1], od[i * 4 + 2]) / Math.max(1, lumOf(Old[i * 3], Old[i * 3 + 1], Old[i * 3 + 2])) - 0.3) / 0.2);
  const lit = floatBlur(seen, w, h, 0.0015); let top = h, end = 0;
  for (let i = 0; i < n; i++) {
    const j = i * 3, gap = lumOf(Old[j], Old[j + 1], Old[j + 2]) - lumOf(B[j], B[j + 1], B[j + 2]);
    const v = sat(nearHair[i] * 5) * sat(nearBg[i] * 8 - 0.4) * (1 - sat(other[i] * 2.5)) * sat(lit[i] * 2.5) * sat((gap - 12) / 30);
    bd.data.set([B[j], B[j + 1], B[j + 2], 255], i * 4); wd.data.set([v * 255, sat(0.5 + warm(Old[j], Old[j + 1], Old[j + 2])) * 255, inside[i] * 255, 255], i * 4); hd.data.set([Hc[j], Hc[j + 1], Hc[j + 2], 255], i * 4);
    if (v > 0.02) { const y = (i / w) | 0; if (y < top) top = y; end = y; }
  }
  if (top >= end) return 0;
  ctx(map).putImageData(bd, 0, 0); ctx(wm).putImageData(wd, 0, 0); ctx(hm).putImageData(hd, 0, 0);
  const y0 = Math.max(0, Math.floor(top / k) - 2), y1 = Math.min(H, Math.ceil((end + 1) / k) + 2), g = ctx(c); let done = 0;
  for (let y = y0; y < y1; y += 512) {
    const t = Math.min(512, y1 - y), part = (m) => { const z = make(W, t); ctx(z).drawImage(m, 0, -y, W, H); return ctx(z).getImageData(0, 0, W, t).data; };
    const im = g.getImageData(0, y, W, t), d = im.data, P = part(map), Q = part(wm), S = part(hm);
    for (let i = 0; i < d.length; i += 4) if (Q[i] > 4) {
      const L = lumOf(d[i], d[i + 1], d[i + 2]), M = lumOf(P[i], P[i + 1], P[i + 2]); if (L <= M) continue;
      // Ấm hơn hẳn phông cũ là da hoặc tóc nâu bắt sáng, chừa ra
      const a = (Q[i] / 255) * sat((L - M) / (6 + M * 0.15)) * (1 - sat((warm(d[i], d[i + 1], d[i + 2]) - Q[i + 1] / 255 + 0.5 - 0.12) / 0.24)); if (a < 0.01) continue; done++;
      // Sợi tơ sáng nằm ngoài khối tóc thì đổi về màu tóc cho mềm, kẽ hở trong tóc thì trả về màu phông
      const f = 0.42 * sat((L - M - 8) / 45) * (1 - sat(Q[i + 2] / 255 * 1.3 - 0.3));
      for (let q = 0; q < 3; q++) d[i + q] += a * (P[i + q] + f * (S[i + q] - P[i + q]) - d[i + q]);
    }
    g.putImageData(im, 0, y); await new Promise((r) => setTimeout(r));
  }
  return done;
}
