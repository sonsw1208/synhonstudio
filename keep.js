"use strict";
// Synhon 4 · Giữ chi tiết thật từ ảnh gốc: khuôn mặt, bàn tay, tóc, hoa, ren, trang sức
let fxSeq = 0;
const fxLanes = {};
// Ảnh lớn và ảnh xem trước đi hai luồng riêng, kéo thanh trượt không phải chờ ảnh đang chạy
function fx(op, arg, transfer = []) {
  const lane = (op === "grade" || op === "skin") && arg.data?.length < 2e7 ? "xem" : "lam";
  let L = fxLanes[lane];
  if (!L) {
    L = fxLanes[lane] = { w: new Worker("fx-worker.js"), wait: new Map() };
    L.w.onmessage = (e) => {
      const w = L.wait.get(e.data.id);
      L.wait.delete(e.data.id);
      e.data.error ? w[1](Error(e.data.error)) : w[0](e.data.r);
    };
    L.w.onerror = () => {
      for (const w of L.wait.values()) w[1](Error("Không đủ bộ nhớ để xử lý ảnh"));
      L.wait.clear();
      if (fxLanes[lane] === L) delete fxLanes[lane];
    };
  }
  return new Promise((ok, no) => {
    L.wait.set(++fxSeq, [ok, no]);
    L.w.postMessage({ id: fxSeq, op, arg }, transfer);
  });
}
const pixels = (c, x = 0, y = 0, w = c.width, h = c.height) => ctx(c).getImageData(x, y, w, h).data;
const asCanvas = (im) => (im.getContext ? im : scalePic(im));
const stretch = (im, w, h) => scalePic(im, w, h);
function alphaOf(c, w = c.width, h = c.height) {
  const d = pixels(stretch(c, w, h)), a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  return a;
}
function grayOf(c, w, h) {
  const d = pixels(stretch(c, w, h)), a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
  return a;
}
function blurMask(m, r) {
  const z = make(m.width, m.height), g = ctx(z);
  g.filter = "blur(" + Math.max(0.5, r) + "px)";
  g.drawImage(m, 0, 0);
  return z;
}
async function flowOf(res, orig) {
  const n = Math.max(res.width, res.height), levels = [];
  for (const s of [256, 512, 1024, 2048, 4096]) {
    if (s > 1024 && s > n * 1.05) break;
    const w = Math.max(20, Math.round((res.width * s) / n)), h = Math.max(20, Math.round((res.height * s) / n));
    levels.push({ w, h, O: grayOf(orig, w, h), R: grayOf(res, w, h) });
  }
  return fx("flow", { levels }, levels.flatMap((l) => [l.O.buffer, l.R.buffer]));
}
// Ghép vùng "maskC" của ảnh gốc (đã căn) lên ảnh AI. Chỉ đọc phần khung quanh vùng khi không cần dò lệch.
async function mergeZone(res, orig, maskC, o) {
  let x = 0, y = 0, w = res.width, h = res.height;
  if (!o.field) {
    const k = 256 / Math.max(maskC.width, maskC.height), sw = Math.max(1, Math.round(maskC.width * k)), sh = Math.max(1, Math.round(maskC.height * k)), a = alphaOf(maskC, sw, sh);
    let X = sw, Y = sh, U = -1, V = -1;
    a.forEach((v, i) => { if (v > 1) { const p = i % sw, q = (i / sw) | 0; X = Math.min(X, p); Y = Math.min(Y, q); U = Math.max(U, p); V = Math.max(V, q); } });
    if (U < 0) return { score: 0, changed: 0 };
    x = Math.max(0, Math.floor(((X - 2) / sw) * w)); y = Math.max(0, Math.floor(((Y - 2) / sh) * h));
    w = Math.min(res.width, Math.ceil(((U + 3) / sw) * res.width)) - x; h = Math.min(res.height, Math.ceil(((V + 3) / sh) * res.height)) - y;
  }
  const O = pixels(orig, x, y, w, h), R = pixels(res, x, y, w, h);
  const mk = Math.min(1, 1600 / Math.max(w, h)), mw = Math.max(1, Math.round(w * mk)), mh = Math.max(1, Math.round(h * mk)), mc = make(mw, mh);
  ctx(mc).drawImage(maskC, (-x * mw) / w, (-y * mh) / h, (res.width * mw) / w, (res.height * mh) / h);
  const r = await fx("merge", { O, R, w, h, mask: alphaOf(mc), mw, mh, field: o.field || null, mode: o.mode, light: o.light, strength: o.strength, radius: o.radius, tight: o.tight }, [O.buffer, R.buffer]);
  if (r.out && r.changed) ctx(res).putImageData(new ImageData(r.out, w, h), x, y);
  return r;
}
// ---- Khuôn mặt ----
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const CORE = [70, 63, 105, 66, 107, 336, 296, 334, 293, 300, 46, 276, 117, 346, 129, 358, 61, 291, 17, 84, 314, 57, 287, 182, 406, 35, 265];
const RIGID = [33, 133, 362, 263, 168, 6, 197, 1, 98, 327, 61, 291, 127, 356, 10, 152];
function fitSim(a, b) {
  const n = a.length, m = (p, k) => p.reduce((s, v) => s + v[k], 0) / n, ax = m(a, 0), ay = m(a, 1), bx = m(b, 0), by = m(b, 1);
  let p = 0, q = 0, d = 0;
  for (let i = 0; i < n; i++) {
    const x = a[i][0] - ax, y = a[i][1] - ay, u = b[i][0] - bx, v = b[i][1] - by;
    p += x * u + y * v; q += x * v - y * u; d += x * x + y * y;
  }
  const c = p / d, s = q / d, t = [c, s, -s, c, bx - c * ax + s * ay, by - s * ax - c * ay];
  const go = ([x, y]) => [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]];
  let e = 0;
  for (let i = 0; i < n; i++) { const [x, y] = go(a[i]); e += (x - b[i][0]) ** 2 + (y - b[i][1]) ** 2; }
  return { t, go, err: Math.sqrt(e / n) };
}
function hull(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const f = (s) => { const o = []; for (const q of s) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  return [...f(p), ...f([...p].reverse())];
}
function fillPoly(g, p) { g.beginPath(); p.forEach((v, i) => (i ? g.lineTo(...v) : g.moveTo(...v))); g.closePath(); g.fill(); }
async function meshAll(im) {
  const c = asCanvas(im), found = [], W = c.width, H = c.height;
  const put = (pts) => {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const f = { pts, x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, w: b[2] - b[0], h: b[3] - b[1] };
    const L = Math.hypot(pts[1][0] - pts[234][0], pts[1][1] - pts[234][1]), R = Math.hypot(pts[1][0] - pts[454][0], pts[1][1] - pts[454][1]);
    f.yaw = (R - L) / (R + L);
    if (!found.some((q) => Math.hypot(q.x - f.x, q.y - f.y) < 0.5 * Math.max(q.w, f.w))) found.push(f);
  };
  const refine = async (cx, cy, s) => {
    const e = s * 2.1, t = make(512, 512);
    ctx(t).drawImage(c, cx - e / 2, cy - e / 2, e, e, 0, 0, 512, 512);
    const r = (await soi("mesh", t))[0];
    return r?.map((p) => [cx - e / 2 + p.x * e, cy - e / 2 + p.y * e]);
  };
  const whole = await keypoints(c, false);
  for (const l of whole) {
    const p = l.map((v) => [v.x * W, v.y * H]), xs = p.map((v) => v[0]), ys = p.map((v) => v[1]);
    const s = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    put((await refine((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, s)) || p);
  }
  if (found.length < 2)
    for (const [x, y, w, h] of await faces(c)) {
      const p = await refine((x + w / 2) * W, (y + h / 2) * H, Math.max(w * W, h * H) * 1.15);
      if (p) put(p);
    }
  // Mặt dò thêm phải nằm trên vùng da mặt: bàn tay, vân váy hay bị nhầm thành mặt
  if (found.length > 1) try {
    const w = 320, h = Math.round((320 * H) / W), z = alphaOf(await segment(c, "face"), w, h), on = found.map((f) => { let n = 0; for (let i = 0; i < 49; i++) { const x = Math.floor(((f.x + ((i % 7) / 6 - 0.5) * f.w * 0.5) * w) / W), y = Math.floor(((f.y + (((i / 7) | 0) / 6 - 0.5) * f.h * 0.5) * h) / H); if (z[y * w + x] > 90) n++; } return n / 49; });
    if (on.some((v) => v > 0.5)) for (let i = found.length - 1; i >= 0; i--) if (on[i] < 0.2) found.splice(i, 1);
  } catch {}
  return found.sort((a, b) => a.x - b.x);
}
function faceChip(c, f) {
  const e = [f.pts[33], f.pts[263], f.pts[152]].map((p) => [...p]), T = fitSim([e[0], e[1], e[2]], [[20, 24], [44, 24], [32, 54]]), k = make(64, 64), g = ctx(k);
  g.filter = "blur(.6px)"; g.setTransform(...T.t); g.drawImage(c, 0, 0);
  const d = pixels(k), v = new Float32Array(4096); let m = 0;
  for (let i = 0; i < 4096; i++) m += v[i] = 0.3 * d[4 * i] + 0.59 * d[4 * i + 1] + 0.11 * d[4 * i + 2];
  m /= 4096; let s = 0;
  for (let i = 0; i < 4096; i++) { v[i] -= m; s += v[i] * v[i]; }
  s = Math.sqrt(s) || 1;
  return v.map((x) => x / s);
}
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
function pairFaces(A, B, sx, sy) {
  const all = [];
  A.forEach((a, i) => B.forEach((b, j) => all.push([Math.hypot(a.x * sx - b.x, a.y * sy - b.y) / Math.max(b.w, 1), i, j])));
  const u = new Set(), v = new Set(), out = [];
  for (const [d, i, j] of all.sort((a, b) => a[0] - b[0])) if (!u.has(i) && !v.has(j) && d < 6) { u.add(i); v.add(j); out.push([A[i], B[j]]); }
  return out;
}
const LIGHT = { nhe: 0.3, vua: 0.65, manh: 1 };
async function restoreFaces(res, origIm, o = {}) {
  const orig = asCanvas(origIm), A = await meshAll(orig), B = await meshAll(res), notes = [];
  if (!A.length || !B.length) return { done: 0, notes: ["Không thấy khuôn mặt"] };
  const pairs = pairFaces(A, B, res.width / orig.width, res.height / orig.height);
  if (!o.force && pairs.length > 1) {
    const chips = pairs.map(([a, b]) => [faceChip(orig, a), faceChip(res, b)]);
    for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++)
      if (dot(chips[i][0], chips[j][1]) + dot(chips[j][0], chips[i][1]) > dot(chips[i][0], chips[i][1]) + dot(chips[j][0], chips[j][1]) + 0.25)
        return { done: 0, notes: ["Hai người có vẻ bị đổi chỗ nên chưa ghép mặt. Hãy chạy lại hoặc bật Ép ghép mặt."] };
  }
  let hair = null, done = 0, faceA = null, faceB = null; try { [faceA, faceB] = [await segment(orig, "face"), await segment(res, "face")]; } catch {}
  if (o.zone === "toc") try { hair = await segment(orig, "hair"); } catch {}
  for (const [a, b] of pairs) {
    const T = fitSim(RIGID.map((i) => a.pts[i]), RIGID.map((i) => b.pts[i]));
    if (!o.force && (Math.abs(a.yaw - b.yaw) > 0.2 || T.err > b.w * 0.075)) { notes.push("Một mặt đổi góc nên giữ mặt AI"); continue; }
    const warped = make(res.width, res.height), g = ctx(warped);
    g.imageSmoothingQuality = "high"; g.setTransform(...T.t); g.drawImage(orig, 0, 0);
    const k = Math.min(1, 2400 / Math.max(res.width, res.height)), m = make(res.width * k, res.height * k), q = ctx(m), at = (i) => T.go(a.pts[i]).map((v) => v * k);
    q.fillStyle = "#f00";
    const feather = b.w * k * (o.zone === "loi" ? 0.05 : 0.035);
    if (o.zone === "loi") fillPoly(q, hull(CORE.map(at)));
    else {
      const cx = (at(234)[0] + at(454)[0]) / 2, cy = (at(10)[1] + at(152)[1]) / 2;
      fillPoly(q, OVAL.map(at).map(([x, y]) => [cx + (x - cx) * 0.95, cy + (y - cy) * 0.95]));
    }
    // Mép ghép nằm hẳn trong da, cách chân tóc một khoảng, để không thành quầng nhòe
    if (faceA && faceB && !hair) for (const [z, t] of [[faceA, T.t.map((v) => v * k)], [faceB, null]]) {
      const s = make(m.width, m.height), h = ctx(s); if (t) h.setTransform(...t); t ? h.drawImage(z, 0, 0, orig.width, orig.height) : h.drawImage(z, 0, 0, s.width, s.height);
      const e = blurMask(s, b.w * k * 0.03), g2 = ctx(e), im = g2.getImageData(0, 0, e.width, e.height); for (let i = 3; i < im.data.length; i += 4) im.data[i] = Math.max(0, Math.min(255, (im.data[i] - 205) * 5.1)); g2.putImageData(im, 0, 0);
      q.save(); q.globalCompositeOperation = "destination-in"; q.drawImage(e, 0, 0, m.width, m.height); q.restore();
    }
    if (hair) {
      const z = make(m.width, m.height), h = ctx(z);
      h.setTransform(...T.t.map((v) => v * k)); h.drawImage(hair, 0, 0); h.resetTransform();
      h.globalCompositeOperation = "destination-in";
      const R = h.createRadialGradient(b.x * k, (b.y - b.h * 0.2) * k, b.w * k * 0.6, b.x * k, (b.y - b.h * 0.2) * k, b.w * k * 1.25);
      R.addColorStop(0, "#000"); R.addColorStop(1, "transparent"); h.fillStyle = R; h.fillRect(0, 0, z.width, z.height);
      q.drawImage(z, 0, 0);
    }
    await mergeZone(res, warped, blurMask(m, hair || !faceA ? feather : b.w * k * 0.018), { mode: "replace", light: LIGHT[o.light] ?? 0.65, strength: 1 });
    warped.width = 1; done++;
  }
  return { done, notes };
}
// ---- Bàn tay ----
async function restoreHands(res, origIm, o = {}) {
  const orig = asCanvas(origIm);
  const A = await handsOf(orig), B = await handsDrawn(res, orig, A);
  let skin = null; try { skin = await segment(orig, "skin"); } catch {}
  const used = new Set(), sx = res.width / orig.width, sy = res.height / orig.height; let done = 0, miss = 0;
  for (const a of A) {
    if (o.skip?.some((v) => Math.hypot(v[0] - a[0][0], v[1] - a[0][1]) < orig.width * 0.01)) { done++; continue; }
    let best = null;
    B.forEach((b, j) => { if (used.has(j)) return; const T = fitSim(a, b), s = Math.hypot(b[0][0] - b[9][0], b[0][1] - b[9][1]) || 1, far = Math.hypot(a[9][0] * sx - b[9][0], a[9][1] * sy - b[9][1]) / s; if (far < 3 && (!best || T.err / s < best.e)) best = { T, e: T.err / s, j, s }; });
    // Cắt rời được bàn tay thì thay hẳn tay AI, không chồng hai lớp ngón lên nhau
    if (best && best.e < 0.5 && !A.some((v) => v !== a && Math.hypot(v[9][0] - a[9][0], v[9][1] - a[9][1]) < Math.hypot(a[0][0] - a[9][0], a[0][1] - a[9][1]) * 1.6)) { let r = null; try { r = await putHand(res, orig, a, B[best.j], o.wear); } catch (e) { console.warn(e); } if (r) { used.add(best.j); done++; continue; } }
    if (!best || (best.e > 0.16 && !o.force)) { miss++; continue; }
    used.add(best.j);
    const warped = make(res.width, res.height), g = ctx(warped); g.imageSmoothingQuality = "high"; g.setTransform(...best.T.t); g.drawImage(orig, 0, 0);
    const k = Math.min(1, 2400 / Math.max(res.width, res.height)), m = make(res.width * k, res.height * k), q = ctx(m), p = a.map((v) => best.T.go(v).map((n) => n * k));
    q.fillStyle = q.strokeStyle = "#f00"; q.lineCap = q.lineJoin = "round"; q.lineWidth = best.s * k * 0.34;
    fillPoly(q, [0, 1, 5, 9, 13, 17].map((i) => p[i]));
    for (const s of [[0, 1, 5, 9, 13, 17, 0], [1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) { q.beginPath(); s.forEach((i, n) => (n ? q.lineTo(...p[i]) : q.moveTo(...p[i]))); q.stroke(); }
    // Chỉ lấy phần da, lùi vào trong mép: phông và vải cũ quanh ngón tay không theo sang ảnh mới
    if (skin) { const z = make(m.width, m.height), h = ctx(z); h.setTransform(...best.T.t.map((v) => v * k)); h.drawImage(skin, 0, 0, orig.width, orig.height); const e = blurMask(z, best.s * k * 0.05), G = ctx(e), im = G.getImageData(0, 0, e.width, e.height); for (let i = 3; i < im.data.length; i += 4) im.data[i] = Math.max(0, Math.min(255, (im.data[i] - 150) * 2.6)); G.putImageData(im, 0, 0); q.globalCompositeOperation = "destination-in"; q.drawImage(e, 0, 0); q.globalCompositeOperation = "source-over"; }
    await mergeZone(res, warped, blurMask(m, best.s * k * (skin ? 0.02 : 0.05)), { mode: "replace", light: LIGHT[o.light] ?? 0.65, strength: 1 });
    warped.width = 1; done++;
  }
  try { await toneHands(res, B); } catch (e) { console.warn(e); }
  return { done, notes: miss ? [miss + " bàn tay đổi dáng nên giữ tay AI"] : A.length ? [] : ["Không thấy bàn tay"] };
}
// Da bàn tay theo đúng màu cẳng tay ngay cạnh: tay thật chụp dưới nắng hay cạnh tường màu thì hay cam, sậm hơn cánh tay AI vẽ
async function toneHands(res, list) {
  let skin = null, n = 0; for (const b of list) try { skin ??= await segment(res, "skin"); if (await toneHand(res, b, skin)) n++; } catch (e) { console.warn(e); }
  return n;
}
async function toneHand(res, b, skin) {
  const A = await cutHand(res, b), pal = Math.hypot(b[0][0] - b[9][0], b[0][1] - b[9][1]); if (!A || !(pal > 8)) return null;
  const ax = (b[9][0] - b[0][0]) / pal, ay = (b[9][1] - b[0][1]) / pal, far = [b[0][0] - ax * pal * 1.7, b[0][1] - ay * pal * 1.7], e = pal * 0.7;
  const X = Math.max(0, Math.floor(Math.min(A.X, far[0] - e))), Y = Math.max(0, Math.floor(Math.min(A.Y, far[1] - e))), W = Math.min(res.width, Math.ceil(Math.max(A.X + A.W, far[0] + e))) - X, H = Math.min(res.height, Math.ceil(Math.max(A.Y + A.H, far[1] + e))) - Y;
  const P = make(W, H); ctx(P).drawImage(res, -X, -Y); const im = ctx(P).getImageData(0, 0, W, H), d = im.data, sk = make(W, H); ctx(sk).drawImage(skin, -X, -Y, res.width, res.height); const K = pixels(sk);
  const M = make(A.w, A.h), q = ctx(M).createImageData(A.w, A.h); for (let i = 0; i < A.a.length; i++) q.data[4 * i + 3] = 255 * A.a[i]; ctx(M).putImageData(q, 0, 0); const Z = make(W, H), g = ctx(Z); g.imageSmoothingQuality = "high"; g.drawImage(M, A.X - X, A.Y - Y, A.W, A.H); const a = pixels(Z), near = pixels(stretch(blurMask(Z, pal * 0.1), W, H));
  for (let i = 3; i < a.length; i += 4) if (near[i] > 8 && K[i] > a[i]) a[i] = K[i]; // mép da mặt nạ cắt sót cạnh đồng hồ, vòng tay
  const side = (x, y) => ((x + X - b[0][0]) * ax + (y + Y - b[0][1]) * ay) / pal, cro = (x, y) => (-(x + X - b[0][0]) * ay + (y + Y - b[0][1]) * ax) / pal, arm = [], hand = [], st = Math.max(1, Math.round(pal / 90));
  for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) {
    const i = 4 * (y * W + x), s = side(x, y), [r, G, B] = [d[i], d[i + 1], d[i + 2]]; if (!(r > G && r > B && r > 40)) continue; const l = lumOf(r, G, B), v = [l, r / l, G / l, B / l, s];
    if (s > -1.5 && s < -0.3 && Math.abs(cro(x, y)) < 0.4 && K[i + 3] > 200) arm.push(v); else if (s > 0.1 && a[i + 3] > 245) hand.push(v);
  }
  if (arm.length < 150 || hand.length < 150) return null; // Tay áo dài hay cổ tay khuất thì không có gì để so
  const lit = (L) => { const t = L.map((v) => v[0]).sort((x, y) => x - y)[Math.floor(L.length * 0.4)]; return L.filter((v) => v[0] >= t); }, mid = (L, k, t = 0.5) => { const v = L.map((z) => z[k]).sort((x, y) => x - y); return v[Math.floor(v.length * t)]; }, ca = [1, 2, 3].map((k) => mid(lit(arm), k)), ch = [1, 2, 3].map((k) => mid(lit(hand), k)), up = arm.filter((v) => v[4] > -0.9), low = hand.filter((v) => v[4] < 0.6), gain = up.length > 60 && low.length > 60 ? Math.max(0.85, Math.min(1.25, (mid(lit(up), 0) / mid(lit(low), 0)) ** 0.7)) : 1; // so mu bàn tay với phần cẳng tay sát cổ tay
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = 4 * (y * W + x); if (!a[i + 3]) continue; const s = sat((side(x, y) + 0.3) / 0.45), [r, G, B] = [d[i], d[i + 1], d[i + 2]], l = Math.max(1, lumOf(r, G, B)), warm = sat((r / l - 0.98) * 14), k = (a[i + 3] / 255) * s * s * (3 - 2 * s) * warm; if (k <= 0) continue;
    const f = 1 + (gain - 1) * sat((250 - l) / 60);
    for (let c = 0; c < 3; c++) { const t = l * f * (ch[c] + 0.72 * (ca[c] - ch[c]) + 0.65 * (d[i + c] / l - ch[c])); d[i + c] += k * (t - d[i + c]); }
  }
  ctx(P).putImageData(im, 0, 0); ctx(res).drawImage(P, X, Y); return { gain, ca, ch, n: [arm.length, hand.length] };
}
const KEEP = { tay: "Bàn tay, nhẫn, móng", toc: "Sợi tóc", ren: "Ren, vải, vest", da: "Vân da", hoatai: "Hoa tai", vuongmien: "Vương miện", vung: "Vùng đang tô (hoa, đạo cụ…)", khop: "Khớp chi tiết cả ảnh" };
async function zoneMask(kind, res, custom) {
  if (kind === "khop") { const m = make(64, 64); ctx(m).fillRect(0, 0, 64, 64); return m; }
  if (kind === "vung") return custom;
  if (kind === "toc") return segment(res, "hair");
  if (kind === "ren") return segment(res, "outfit");
  if (kind === "da") return segment(res, "skin");
  const k = Math.min(1, 1600 / Math.max(res.width, res.height)), m = make(res.width * k, res.height * k), g = ctx(m), F = await meshAll(res);
  if (!F.length) return null;
  for (const f of F) {
    const u = [f.pts[10][0] - f.pts[152][0], f.pts[10][1] - f.pts[152][1]], a = Math.atan2(u[1], u[0]) + Math.PI / 2, H = Math.hypot(...u);
    const blob = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x * k, y * k, rx * k, ry * k, a, 0, 7); g.fill(); };
    if (kind === "vuongmien") blob(f.pts[10][0] + u[0] * 0.3, f.pts[10][1] + u[1] * 0.3, f.w * 0.72, H * 0.36);
    else for (const i of [132, 361]) blob(f.pts[i][0] - u[0] * 0.12 + (f.pts[i][0] - f.x) * 0.08, f.pts[i][1] - u[1] * 0.12, f.w * 0.13, H * 0.24);
  }
  return m;
}
// res: canvas ảnh AI (bị sửa trực tiếp), kinds: danh sách khoá trong KEEP
// Thu mặt nạ vào trong mép để không in vệt sáng ra da và phông
function shrinkMask(m) {
  const e = blurMask(limit(m, 1600), 7), g = ctx(e), d = g.getImageData(0, 0, e.width, e.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.max(0, Math.min(255, (d.data[i] - 140) * 2.6)); g.putImageData(d, 0, 0); return e;
}
// Chỗ tóc AI trùng ảnh gốc thì lấy thẳng tóc thật: đủ sợi, lọn, độ bóng, độ phồng. Ánh sáng chung kéo theo ảnh AI.
// Chỗ AI vẽ lọn khác đi, dò lệch, hoặc dính áo và da thì để nguyên tóc AI
async function realHair(res, orig, F) {
  const k = Math.min(1, 1280 / Math.max(res.width, res.height)), w = Math.round(res.width * k), h = Math.round(res.height * k), n = w * h, zone = async (c, z) => { try { return alphaOf(await segment(c, z), w, h); } catch { return new Uint8Array(n); } };
  const A = await zone(orig, "hair"), B = await zone(res, "hair"), a = pixels(stretch(orig, w, h)), b = pixels(stretch(res, w, h)), G = F.gw * F.gh, bend = new Float32Array(G);
  for (let y = 0; y < F.gh; y++) for (let x = 0; x < F.gw; x++) { const i = y * F.gw + x, e = (j, d) => Math.hypot((F.fx[i] - F.fx[j]) * w, (F.fy[i] - F.fy[j]) * h) / d; bend[i] = Math.max(x ? e(i - 1, w / F.gw) : 0, y ? e(i - F.gw, h / F.gh) : 0, x < F.gw - 1 ? e(i + 1, w / F.gw) : 0, y < F.gh - 1 ? e(i + F.gw, h / F.gh) : 0); }
  const both = new Float32Array(n), dif = [0, 1, 2].map(() => new Float32Array(n)), bad = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i / w) | 0, g = Math.min(F.gh - 1, ((y * F.gh) / h) | 0) * F.gw + Math.min(F.gw - 1, ((x * F.gw) / w) | 0), X = Math.round(x + F.fx[g] * w), Y = Math.round(y + F.fy[g] * h);
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X;
    if (B[i] > 127 && A[j] > 127) { both[i] = 1; if (bend[g] > 0.35 || F.cf[g] < 0.45) bad[i] = 1; for (let c = 0; c < 3; c++) dif[c][i] = a[4 * j + c] - b[4 * i + c]; }
  }
  // So màu từng mảng nhỏ với độ lệch sáng chung quanh đó: lệch nhiều là áo, da hoặc phông cũ lọt vào
  const fit = (r) => { const v = floatBlur(both, w, h, r); return dif.map((d) => floatBlur(d, w, h, r).map((z, i) => (v[i] > 0.01 ? z / v[i] : 0))); }, fine = fit(0.004), wide = fit(0.05);
  for (let i = 0; i < n; i++) if (both[i] && Math.max(...[0, 1, 2].map((c) => Math.abs(fine[c][i] - wide[c][i]))) > 26) bad[i] = 1;
  const off = floatBlur(bad, w, h, 0.007), ok = floatBlur(both.map((v, i) => (v && off[i] < 0.12 ? 1 : 0)), w, h, 0.003), m = make(w, h), d = ctx(m).createImageData(w, h);
  for (let i = 0; i < n; i++) d.data[4 * i + 3] = 255 * sat((ok[i] - 0.55) * 2.4); ctx(m).putImageData(d, 0, 0);
  realHair.part = ok.reduce((t, v) => t + (v > 0.7), 0) / Math.max(1, B.reduce((t, v) => t + (v > 127), 0));
  return mergeZone(res, orig, m, { field: F, mode: "replace", light: 1, strength: 1 });
}
async function keepDetails(res, origIm, kinds, o = {}) {
  const notes = [], need = kinds.filter((k) => k !== "tay"), orig = need.length ? stretch(origIm, res.width, res.height) : null;
  let field = null, done = 0;
  const unit = Math.max(res.width, res.height) / 2048;
  for (const k of need) {
    o.stage?.("Giữ " + KEEP[k].toLowerCase());
    let m;
    try { m = k === "da" && o.wear ? await segment(res, "face") : await zoneMask(k, res, o.custom); } catch { m = null; }
    if (!m) { notes.push("Không tìm thấy vùng: " + KEEP[k]); continue; }
    field ??= await flowOf(res, orig);
    const whole = ["hoatai", "vuongmien", "vung"].includes(k);
    const r = await mergeZone(res, orig, k === "khop" ? m : o.tight ? shrinkMask(m) : blurMask(m, Math.max(m.width, m.height) * 0.004), {
      field, mode: whole ? "replace" : "detail", light: LIGHT[o.light] ?? 0.65, strength: o.strength ?? 0.9, radius: k === "da" ? 1.2 * unit : 2.4 * unit, tight: o.tight,
    });
    if (k === "toc") try { const q = await realHair(res, orig, field); if (q.changed) r.changed = q.changed; } catch {}
    if (r.changed) done++;
    else notes.push(KEEP[k] + " không khớp với ảnh gốc nên giữ bản AI");
  }
  if (kinds.includes("tay")) { o.stage?.("Giữ bàn tay gốc"); const r = await restoreHands(res, origIm, o); done += r.done ? 1 : 0; notes.push(...r.notes); }
  return { done, notes };
}
// Thay hàm ghép mặt cũ bằng bản mới, các nút cũ vẫn dùng được
let faceZone = localStorage.lumiFaceZone || "mat", faceLight = localStorage.lumiFaceLight || "vua", faceForce = false;
window.restore = async (c, p) => {
  const r = await restoreFaces(c, await decode(p.layers[0].src), { zone: faceZone, light: faceLight, force: faceForce });
  if (r.notes.length) msg(r.notes.join(" · "));
  return r.done > 0;
};
