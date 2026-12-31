"use strict";
// Lõi xử lý ảnh của Synhon Studio 4. Chạy trong Web Worker để giao diện không bị đứng.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const BANDS = [0, 30, 60, 120, 180, 220, 270, 315];

function toneTables(t) {
  const ch = new Float32Array(256), lum = new Float32Array(1025);
  const k = 2 ** ((t.exposure || 0) / 100), c = (t.contrast || 0) / 100;
  for (let i = 0; i < 256; i++) {
    let v = i / 255;
    if (k !== 1) {
      const x = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      const l = k > 1 ? 1 - (1 - x) ** k : x * k; // tăng sáng mà trắng vẫn trắng, không cháy gắt
      v = l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055;
    }
    if (c) {
      const s = v * v * (3 - 2 * v);
      v = c > 0 ? v + (s - v) * c * 1.4 : 0.5 + (v - 0.5) * (1 + c * 0.6);
    }
    ch[i] = clamp(v, 0, 1) * 255;
  }
  let top = 0;
  for (let i = 0; i <= 1024; i++) {
    const l = i / 1024, u = 1 - l;
    let v = l + 0.14 * 6.75 * (((t.shadows || 0) / 100) * l * u * u + ((t.highlights || 0) / 100) * l * l * u) +
      0.16 * (((t.whites || 0) / 100) * l ** 4 + ((t.blacks || 0) / 100) * u ** 4);
    top = Math.max(top, clamp(v, 0, 1));
    lum[i] = top * 255;
  }
  return { ch, lum, useLum: !!(t.shadows || t.highlights || t.whites || t.blacks) };
}
const bandActive = (b) => !!b && !!(b.hue || b.saturation || b.lightness);
const TKEYS = ["exposure", "contrast", "highlights", "shadows", "whites", "blacks", "temp", "tint", "vibrance"];
const active = (t) => !!t && (TKEYS.some((k) => t[k]) || bandActive(t) || (t.bands || []).some(bandActive));
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
// Không gian màu OKLab: đổi sắc, độ no và độ sáng riêng rẽ nên da không bị bệt
function toLab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function toRgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const inside = (c) => c[0] > -0.0005 && c[1] > -0.0005 && c[2] > -0.0005 && c[0] < 1.0005 && c[1] < 1.0005 && c[2] < 1.0005;
const HUES = [25, 55, 98, 142, 195, 258, 300, 345];
// Bảng tra màu 3 chiều: tính kỹ một lần rồi áp cho mọi điểm ảnh
const NL = 41;
function buildLut(t) {
  const { ch, lum, useLum } = toneTables(t), out = new Float32Array(NL ** 3 * 3), at = (tab, v) => { const x = clamp(v, 0, 1) * (tab.length - 1), i = Math.min(tab.length - 2, x | 0); return tab[i] + (tab[i + 1] - tab[i]) * (x - i); };
  const T = t.temp || 0, N = t.tint || 0; let gr = 2 ** (0.005 * T), gg = 2 ** (-0.004 * N), gb = 2 ** (-0.006 * T); const nY = 0.2126 * gr + 0.7152 * gg + 0.0722 * gb; gr /= nY; gg /= nY; gb /= nY;
  const wb = T || N, vib = (t.vibrance || 0) / 100, sat = (t.saturation || 0) / 100, B = t.bands || [], hsl = vib || bandActive(t) || B.some(bandActive);
  const mix = (h, k) => { let i = 7; while (i >= 0 && HUES[i] > h) i--; const a = i < 0 ? 7 : i, b = (a + 1) % 8, x = HUES[a], y = HUES[b] + (HUES[b] < x ? 360 : 0), hh = h < x ? h + 360 : h; let w = (hh - x) / (y - x); w = w * w * (3 - 2 * w); return ((B[a] || {})[k] || 0) * (1 - w) + ((B[b] || {})[k] || 0) * w; };
  let p = 0;
  for (let z = 0; z < NL; z++) for (let y = 0; y < NL; y++) for (let x = 0; x < NL; x++, p += 3) {
    let r = x / (NL - 1), g = y / (NL - 1), b = z / (NL - 1);
    if (wb) { r = lin(r) * gr; g = lin(g) * gg; b = lin(b) * gb; const m = Math.max(r, g, b); if (m > 1) { const Y = Math.min(1, 0.2126 * r + 0.7152 * g + 0.0722 * b), q = (m - 1) / (m - Y || 1); r += (Y - r) * q; g += (Y - g) * q; b += (Y - b) * q; } r = gam(r); g = gam(g); b = gam(b); }
    r = at(ch, r); g = at(ch, g); b = at(ch, b);
    if (useLum) {
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b, V = at(lum, L / 255);
      if (L > 6) { const q = V / L; r *= q; g *= q; b *= q; } else { const q = V - L; r += q; g += q; b += q; }
      const mx = Math.max(r, g, b); if (mx > 255) { const q = clamp((mx - 255) / Math.max(1, mx - V), 0, 1); r += (V - r) * q; g += (V - g) * q; b += (V - b) * q; }
    }
    if (hsl) {
      let [L, A, D] = toLab(lin(clamp(r / 255, 0, 1)), lin(clamp(g / 255, 0, 1)), lin(clamp(b / 255, 0, 1))), C = Math.hypot(A, D), h = ((Math.atan2(D, A) * 180) / Math.PI + 360) % 360;
      const e = clamp((C - 0.008) / 0.035, 0, 1), skin = Math.exp(-(((h - 52) / 22) ** 2)); // màu gần xám ít bị kéo, tông da được giữ
      const v = vib * (vib > 0 ? (1 - clamp(C / 0.26, 0, 1)) * (1 - 0.65 * skin) : 1 - 0.45 * skin), s = clamp(sat, -1, 1);
      const bs = e * mix(h, "saturation") / 100, bl = e * mix(h, "lightness") / 100, bh = e * mix(h, "hue") * 0.32 + (t.hue || 0) * 0.6;
      C *= Math.max(0, 1 + v) * Math.max(0, 1 + (s > 0 ? s * 0.65 : s)) * Math.max(0, 1 + (bs > 0 ? bs * 0.7 : bs));
      L += (bl * 0.14 + ((t.lightness || 0) / 100) * 0.25) * Math.min(1, 4 * L * (1 - L) + 0.25); L = clamp(L, 0, 1); h = ((h + bh) * Math.PI) / 180;
      let c = toRgb(L, C * Math.cos(h), C * Math.sin(h));
      if (!inside(c)) { let lo = 0, hi = C; for (let i = 0; i < 12; i++) { const q = (lo + hi) / 2; inside(toRgb(L, q * Math.cos(h), q * Math.sin(h))) ? (lo = q) : (hi = q); } c = toRgb(L, lo * Math.cos(h), lo * Math.sin(h)); }
      r = gam(clamp(c[0], 0, 1)) * 255; g = gam(clamp(c[1], 0, 1)) * 255; b = gam(clamp(c[2], 0, 1)) * 255;
    }
    out[p] = r; out[p + 1] = g; out[p + 2] = b;
  }
  return out;
}
function gradeOne(d, t, mask) {
  if (!active(t)) return;
  const lut = buildLut(t), k = (NL - 1) / 255, Y = NL * 3, Z = NL * NL * 3;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const m = mask ? mask[p] / 255 : 1; if (!m) continue;
    const r = d[i] * k, g = d[i + 1] * k, b = d[i + 2] * k, x = Math.min(NL - 2, r | 0), y = Math.min(NL - 2, g | 0), z = Math.min(NL - 2, b | 0), u = r - x, v = g - y, w = b - z, o = x * 3 + y * Y + z * Z;
    // Nội suy tứ diện: giữ trục xám đúng xám
    let a, c, A, C, w1, w2, w3;
    if (u > v) { if (v > w) { a = 3; c = 3 + Y; w1 = u; w2 = v; w3 = w; } else if (u > w) { a = 3; c = 3 + Z; w1 = u; w2 = w; w3 = v; } else { a = Z; c = 3 + Z; w1 = w; w2 = u; w3 = v; } }
    else if (w > v) { a = Z; c = Y + Z; w1 = w; w2 = v; w3 = u; } else if (w > u) { a = Y; c = Y + Z; w1 = v; w2 = w; w3 = u; } else { a = Y; c = 3 + Y; w1 = v; w2 = u; w3 = w; }
    A = o + 3 + Y + Z;
    for (let j = 0; j < 3; j++) { C = lut[o + j] * (1 - w1) + lut[o + a + j] * (w1 - w2) + lut[o + c + j] * (w2 - w3) + lut[A + j] * w3; d[i + j] += m * (C - d[i + j]); }
  }
}
// ---- Chuyển ánh sáng và màu của ảnh AI về ảnh gốc, giữ nguyên nét ảnh gốc ----
// Mỗi vùng nhỏ tìm phép đổi màu từ gốc sang AI, rồi áp phép đó lên ảnh gốc cỡ lớn
function boxIn(a, w, h, r, tmp) {
  for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { tmp[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return a;
}
// Q: độ tin từng điểm (0 là chỗ AI vẽ khác ảnh gốc). Chỗ không đủ tin thì dựa vào mức đổi chung của cả ảnh
function fitLight(I, T, w, h, r, eps, Q) {
  const n = w * h, tmp = new Float32Array(n), QB = Q && boxIn(new Float32Array(Q), w, h, r, tmp), F = (f) => { const a = new Float32Array(n); if (!Q) { for (let i = 0; i < n; i++) a[i] = f(i); return boxIn(a, w, h, r, tmp); } let s = 0, t = 1e-6; for (let i = 0; i < n; i++) { a[i] = f(i) * Q[i]; s += a[i]; t += Q[i]; } const g = s / t; boxIn(a, w, h, r, tmp); for (let i = 0; i < n; i++) { const l = 0.012 + 0.25 * (1 - QB[i]) ** 4; a[i] = (a[i] + l * g) / (QB[i] + l); } return a; };
  const mI = [0, 1, 2].map((c) => F((i) => I[c][i])), mT = [0, 1, 2].map((c) => F((i) => T[c][i])), S = [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]].map(([a, b]) => F((i) => I[a][i] * I[b][i])), X = [0, 1, 2].map((a) => [0, 1, 2].map((b) => F((i) => I[a][i] * T[b][i]))), TT = F((i) => T[0][i] ** 2 + T[1][i] ** 2 + T[2][i] ** 2);
  const K = Array.from({ length: 12 }, () => new Float32Array(n)), E = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = mI[0][i], b = mI[1][i], c = mI[2][i], s00 = S[0][i] - a * a + eps, s01 = S[1][i] - a * b, s02 = S[2][i] - a * c, s11 = S[3][i] - b * b + eps, s12 = S[4][i] - b * c, s22 = S[5][i] - c * c + eps;
    const c00 = s11 * s22 - s12 * s12, c01 = s02 * s12 - s01 * s22, c02 = s01 * s12 - s02 * s11, det = s00 * c00 + s01 * c01 + s02 * c02 || 1e-9, c11 = s00 * s22 - s02 * s02, c12 = s01 * s02 - s00 * s12, c22 = s00 * s11 - s01 * s01;
    // Mặc định là nhân sáng đều: vùng phẳng vẫn giữ vân gốc thay vì bị mịn đi
    const g = clamp((mT[0][i] + mT[1][i] + mT[2][i] + 0.06) / (a + b + c + 0.06), 0.35, 2.2); let ex = 0;
    for (let j = 0; j < 3; j++) {
      const m = mT[j][i], v0 = X[0][j][i] - a * m, v1 = X[1][j][i] - b * m, v2 = X[2][j][i] - c * m, q0 = v0 - g * (j === 0 ? s00 - eps : j === 1 ? s01 : s02), q1 = v1 - g * (j === 0 ? s01 : j === 1 ? s11 - eps : s12), q2 = v2 - g * (j === 0 ? s02 : j === 1 ? s12 : s22 - eps);
      const k0 = (c00 * q0 + c01 * q1 + c02 * q2) / det + (j === 0 ? g : 0), k1 = (c01 * q0 + c11 * q1 + c12 * q2) / det + (j === 1 ? g : 0), k2 = (c02 * q0 + c12 * q1 + c22 * q2) / det + (j === 2 ? g : 0);
      K[j * 4][i] = k0; K[j * 4 + 1][i] = k1; K[j * 4 + 2][i] = k2; K[j * 4 + 3][i] = m - k0 * a - k1 * b - k2 * c; ex += k0 * v0 + k1 * v1 + k2 * v2;
    }
    E[i] = Math.max(0, TT[i] - mT[0][i] ** 2 - mT[1][i] ** 2 - mT[2][i] ** 2 - ex);
  }
  return [K, E];
}
function trustOf(I, T, w, h, r, loose) {
  const n = w * h, tmp = new Float32Array(n), L = (A) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = 0.3 * A[0][i] + 0.59 * A[1][i] + 0.11 * A[2][i]; return a; }, B = (f) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i); return boxIn(a, w, h, r, tmp); };
  const a = L(I), b = L(T), ma = B((i) => a[i]), mb = B((i) => b[i]), va = B((i) => a[i] * a[i]), vb = B((i) => b[i] * b[i]), ab = B((i) => a[i] * b[i]), Q = new Float32Array(n), up = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  // Nét hai ảnh phải trùng nhau: có nét mà lệch nét, hoặc bên có bên không, là vật bị thêm hay bớt
  for (let i = 0; i < n; i++) { const x = Math.max(0, va[i] - ma[i] ** 2), y = Math.max(0, vb[i] - mb[i] ** 2), c = (ab[i] - ma[i] * mb[i]) / Math.sqrt(x * y + 1e-9), busy = up((Math.max(x, y) - 0.0002) / 0.0009), same = up((c - 0.45) / 0.35) * up((Math.sqrt((Math.min(x, y) + 2e-5) / (Math.max(x, y) + 2e-5)) - 0.18) / 0.22); Q[i] = 1 - busy * (1 - same); }
  const low = boxIn(new Float32Array(Q), w, h, Math.round(r * 1.6), tmp); for (let i = 0; i < n; i++) Q[i] *= up((low[i] - 0.35) / 0.45);
  // Màu đổi khác hẳn mức chung cũng là vật bị thay, ví dụ áo đổ thành áo trắng
  if (!loose) for (let t = 0; t < 3; t++) {
    const S = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], X = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i < n; i += 3) { const v = [I[0][i], I[1][i], I[2][i], 1], q = Q[i]; for (let p = 0; p < 4; p++) { for (let u = 0; u < 4; u++) S[p][u] += q * v[p] * v[u]; for (let j = 0; j < 3; j++) X[j][p] += q * v[p] * T[j][i]; } }
    const reg = 0.004 * (S[3][3] || 1); for (let p = 0; p < 3; p++) { S[p][p] += reg; X[p][p] += reg; }
    const solve = (A, y) => { A = A.map((z, i) => [...z, y[i]]); for (let i = 0; i < 4; i++) { let p = i; for (let k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i] || 1e-9; for (let k = 0; k < 4; k++) if (k !== i) { const f = A[k][i] / d; for (let c = i; c < 5; c++) A[k][c] -= f * A[i][c]; } } return A.map((z, i) => z[4] / (z[i] || 1e-9)); }, C = X.map((y) => solve(S, y));
    const R = new Float32Array(n); for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < 3; j++) e += Math.abs(C[j][0] * I[0][i] + C[j][1] * I[1][i] + C[j][2] * I[2][i] + C[j][3] - T[j][i]); R[i] = e / 3; } boxIn(R, w, h, Math.max(2, r >> 1), tmp);
    for (let i = 0; i < n; i++) Q[i] *= 1 - up((R[i] - 0.13) / 0.12);
  }
  return Q;
}
// Bản an toàn: một công thức màu chung cho cả ảnh, cộng độ sáng chuyển rất rộng. Không chứa chi tiết nên không thể xóa hay vẽ thêm vật
function relightSafe({ src, ai, w, h, data, W, H, only }) {
  const n = w * h, U = (d) => [0, 1, 2].map((c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[4 * i + c] / 255; return a; }), I = U(src), T = U(ai), r = Math.max(3, Math.round(Math.max(w, h) * 0.011)), Q = trustOf(I, T, w, h, r, true).map((v, i) => (only && !only[i] ? 0 : v)), tmp = new Float32Array(n), q = new Float32Array(Q);
  for (const A of [I, T]) for (const c of A) boxIn(c, w, h, 2, tmp);
  const solve = (A, y) => { A = A.map((z, i) => [...z, y[i]]); for (let i = 0; i < 4; i++) { let p = i; for (let k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i] || 1e-9; for (let k = 0; k < 4; k++) if (k !== i) { const f = A[k][i] / d; for (let c = i; c < 5; c++) A[k][c] -= f * A[i][c]; } } return A.map((z, i) => z[4] / (z[i] || 1e-9)); };
  let C; const P = [0, 1, 2].map(() => new Float32Array(n));
  for (let t = 0; t < 12; t++) {
    const S = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), X = [0, 1, 2].map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i += 2) { const v = [I[0][i], I[1][i], I[2][i], 1], z = q[i]; for (let p = 0; p < 4; p++) { const e = z * v[p]; for (let u = 0; u < 4; u++) S[p][u] += e * v[u]; for (let j = 0; j < 3; j++) X[j][p] += e * T[j][i]; } }
    // Kéo nhẹ về nhân đều để màu lạ (hoa, son) không bị bẻ sang màu khác
    const N = S[3][3] || 1, g = [0, 1, 2].map((j) => X[j][3] / Math.max(1e-6, S[3][j])), m = clamp((g[0] + g[1] + g[2]) / 3, 0.6, 1.7), reg = 0.012 * N; for (let p = 0; p < 3; p++) { for (let j = 0; j < 3; j++) X[j][p] += p === j ? reg * m : 0; S[p][p] += reg; }
    C = X.map((y) => solve(S, y)); const s = Math.max(0.045, 0.2 - t * 0.02);
    for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < 3; j++) { P[j][i] = C[j][0] * I[0][i] + C[j][1] * I[1][i] + C[j][2] * I[2][i] + C[j][3]; e += (P[j][i] - T[j][i]) ** 2; } q[i] = Q[i] / (1 + e / 3 / (s * s)); }
  }
  const lum = (A, i) => Math.max(0.03, 0.3 * A[0][i] + 0.59 * A[1][i] + 0.11 * A[2][i]), a = new Float32Array(n), b = new Float32Array(q), R = Math.round(Math.max(w, h) * 0.07); for (let i = 0; i < n; i++) a[i] = q[i] * clamp(Math.log(lum(T, i) / lum(P, i)), -0.5, 0.5);
  for (let t = 0; t < 3; t++) { boxIn(a, w, h, R, tmp); boxIn(b, w, h, R, tmp); } for (let i = 0; i < n; i++) a[i] = clamp(a[i] / (b[i] + 0.06), -0.3, 0.3);
  // Sáng quá thì nén dần chứ không cháy
  const roll = (v) => (v > 0.86 ? 0.86 + 0.14 * (1 - Math.exp(-(v - 0.86) / 0.14)) : v < 0.03 ? Math.max(0, 0.03 * Math.exp((v - 0.03) / 0.03)) : v);
  for (let y = 0; y < H; y++) { const v = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1.001), y0 = v | 0, fy = v - y0; for (let x = 0; x < W; x++) {
    const u = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1.001), x0 = u | 0, fx = u - x0, o = y0 * w + x0, e = Math.exp((a[o] * (1 - fx) + a[o + 1] * fx) * (1 - fy) + (a[o + w] * (1 - fx) + a[o + w + 1] * fx) * fy), i = (y * W + x) * 4, A = data[i] / 255, B = data[i + 1] / 255, D = data[i + 2] / 255;
    for (let j = 0; j < 3; j++) data[i + j] = 255 * roll((C[j][0] * A + C[j][1] * B + C[j][2] * D + C[j][3]) * e);
  } }
  return { data, same: q.reduce((s, v) => s + v, 0) / n };
}
function relight({ src, ai, w, h, data, W, H, amount = 1, loose = false, safe = false, only }) {
  const n = w * h, U = (d) => [0, 1, 2].map((c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[4 * i + c] / 255; return a; }), I = U(src), T = U(ai), r = Math.max(3, Math.round(Math.max(w, h) * 0.011));
  const Q = trustOf(I, T, w, h, r, loose), same = Q.reduce((s, v) => s + v, 0) / n; if (safe || (same < 0.74 && !loose)) return relightSafe({ src, ai, w, h, data, W, H, only });
  const QS = boxIn(new Float32Array(Q), w, h, r * 2, new Float32Array(n)), [K, E] = fitLight(I, T, w, h, r, 0.0025, Q), [G] = fitLight(I, T, w, h, r * 6, 0.004, Q), tmp = new Float32Array(n);
  // Chỗ AI vẽ khác ảnh gốc: dựa vào vùng rộng hơn để không để lại vệt
  boxIn(E, w, h, r, tmp);
  for (let i = 0; i < n; i++) { const q = Math.max(E[i] / (E[i] + 0.012), 1 - QS[i]); for (let j = 0; j < 12; j++) K[j][i] += (G[j][i] - K[j][i]) * q; }
  for (const a of K) boxIn(a, w, h, r, tmp);
  const M = new Float32Array(n * 12); for (let j = 0; j < 12; j++) for (let i = 0; i < n; i++) M[i * 12 + j] = K[j][i];
  const k = new Float32Array(12);
  for (let y = 0; y < H; y++) {
    const fy = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1.001), y0 = fy | 0, v = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1.001), x0 = fx | 0, u = fx - x0, o = (y0 * w + x0) * 12, q = o + w * 12, a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, e = u * v, i = (y * W + x) * 4, R = data[i], J = data[i + 1], B = data[i + 2];
      for (let j = 0; j < 12; j++) k[j] = M[o + j] * a + M[o + 12 + j] * b + M[q + j] * c + M[q + 12 + j] * e;
      for (let j = 0; j < 3; j++) { const z = k[j * 4] * R + k[j * 4 + 1] * J + k[j * 4 + 2] * B + k[j * 4 + 3] * 255; data[i + j] += amount * (z - data[i + j]); }
    }
  }
  return { data, same };
}

// ---- Dò lệch giữa ảnh gốc và ảnh AI (so khớp khối, từ thô tới mịn) ----
function median(a, w, h) {
  const o = new Float32Array(a.length), v = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    v.length = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const X = x + i, Y = y + j;
      if (X >= 0 && Y >= 0 && X < w && Y < h) v.push(a[Y * w + X]);
    }
    v.sort((p, q) => p - q);
    o[y * w + x] = v[v.length >> 1];
  }
  return o;
}
function flow({ levels }) {
  // levels: [{w,h,O,R}] độ sáng Uint8, từ nhỏ tới lớn. Kết quả tính theo tỉ lệ cạnh ảnh.
  const last = levels[levels.length - 1], ratio = last.h / last.w;
  const gw = ratio > 1 ? Math.max(12, Math.round(64 / ratio)) : 64, gh = ratio > 1 ? 64 : Math.max(12, Math.round(64 * ratio));
  const n = gw * gh, B = 7;
  let fx = new Float32Array(n), fy = new Float32Array(n);
  const cf = new Float32Array(n), tex = new Float32Array(n);
  levels.forEach((L, li) => {
    const { w, h, O, R } = L, range = li ? 2 : Math.max(5, Math.round(w * 0.035));
    const nx = new Float32Array(n), ny = new Float32Array(n);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const k = gy * gw + gx;
      const cx = clamp(Math.round(((gx + 0.5) / gw) * w), B, w - B - 1), cy = clamp(Math.round(((gy + 0.5) / gh) * h), B, h - B - 1);
      let mr = 0, vr = 0;
      for (let j = -B; j <= B; j++) { let q = (cy + j) * w + cx - B; for (let i = -B; i <= B; i++, q++) { mr += R[q]; vr += R[q] * R[q]; } }
      const N = (2 * B + 1) ** 2; mr /= N; vr = vr / N - mr * mr;
      const px = Math.round(fx[k] * w), py = Math.round(fy[k] * h);
      let best = -2, bx = px, by = py; const sc = new Map();
      if (vr > 3) for (let dy = -range; dy <= range; dy++) for (let dx = -range; dx <= range; dx++) {
        const X = cx + px + dx, Y = cy + py + dy;
        if (X < B || Y < B || X >= w - B || Y >= h - B) continue;
        let mo = 0, vo = 0, co = 0;
        for (let j = -B; j <= B; j++) {
          let q = (cy + j) * w + cx - B, o = (Y + j) * w + X - B;
          for (let i = -B; i <= B; i++, q++, o++) { const a = O[o]; mo += a; vo += a * a; co += a * R[q]; }
        }
        mo /= N; vo = vo / N - mo * mo;
        let s = vo < 1 ? -1 : (co / N - mo * mr) / Math.sqrt(vo * vr);
        s -= 0.0015 * Math.hypot(dx, dy);
        sc.set(dx * 1000 + dy, s);
        if (s > best) { best = s; bx = px + dx; by = py + dy; }
      }
      let sx = 0, sy = 0;
      if (best > 0) {
        const dx = bx - px, dy = by - py, f = (a, b) => sc.get(a * 1000 + b);
        const l = f(dx - 1, dy), r = f(dx + 1, dy), u = f(dx, dy - 1), d = f(dx, dy + 1);
        if (l !== undefined && r !== undefined && l + r < 2 * best) sx = clamp((l - r) / (2 * (l + r - 2 * best)), -0.5, 0.5);
        if (u !== undefined && d !== undefined && u + d < 2 * best) sy = clamp((u - d) / (2 * (u + d - 2 * best)), -0.5, 0.5);
      }
      nx[k] = (bx + sx) / w; ny[k] = (by + sy) / h;
      if (li <= 2) { cf[k] = best > 0 ? best : 0; tex[k] = vr > 12 ? 1 : 0; }
    }
    fx = median(nx, gw, gh); fy = median(ny, gw, gh);
  });
  return { gw, gh, fx, fy, cf: median(cf, gw, gh), tex };
}
function boxBlur(a, w, h, r, times = 1) {
  r = Math.max(1, Math.round(r));
  let s = a, t = new Float32Array(a.length);
  for (let n = 0; n < times; n++) {
    for (let y = 0; y < h; y++) {
      let q = y * w, v = 0;
      for (let i = -r; i <= r; i++) v += s[q + clamp(i, 0, w - 1)];
      for (let x = 0; x < w; x++) { t[q + x] = v / (2 * r + 1); v += s[q + Math.min(w - 1, x + r + 1)] - s[q + Math.max(0, x - r)]; }
    }
    const o = new Float32Array(a.length);
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let i = -r; i <= r; i++) v += t[clamp(i, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { o[y * w + x] = v / (2 * r + 1); v += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
    }
    s = o;
  }
  return s;
}
function grid(a, gw, gh, u, v) {
  const x = clamp(u * gw - 0.5, 0, gw - 1), y = clamp(v * gh - 0.5, 0, gh - 1), i = x | 0, j = y | 0;
  const p = x - i, q = y - j, I = Math.min(gw - 1, i + 1), J = Math.min(gh - 1, j + 1);
  return (a[j * gw + i] * (1 - p) + a[j * gw + I] * p) * (1 - q) + (a[J * gw + i] * (1 - p) + a[J * gw + I] * p) * q;
}
// Trộn ảnh gốc O vào ảnh AI R.
//  detail  : chỉ đưa chi tiết nhỏ (sợi ren, vân vải, tóc) của ảnh gốc, giữ màu và sáng của ảnh AI
//  replace : thay hẳn vùng bằng ảnh gốc, kéo ánh sáng theo ảnh AI ở mức "light"
function merge({ O, R, w, h, mask, mw, mh, field, mode, light = 0.65, strength = 1, radius = 2, tight }) {
  const F = field;
  let score = 1;
  if (F) {
    let a = 0, b = 0;
    for (let y = 0; y < F.gh; y++) for (let x = 0; x < F.gw; x++) {
      const m = grid(mask, mw, mh, (x + 0.5) / F.gw, (y + 0.5) / F.gh), k = y * F.gw + x;
      if (m > 40 && F.tex[k]) { a += F.cf[k]; b++; }
    }
    score = b ? a / b : 0;
    if (mode === "replace" && score < 0.5) return { score, changed: 0 };
  }
  const at = (x, y) => (F ? [clamp(x + grid(F.fx, F.gw, F.gh, x / w, y / h) * w, 0, w - 1.001), clamp(y + grid(F.fy, F.gw, F.gh, x / w, y / h) * h, 0, h - 1.001)] : [x, y]);
  let D = null, dw = 0, dh = 0;
  if (mode === "replace" && light > 0) {
    const k = Math.min(1, 192 / Math.max(w, h));
    dw = Math.max(4, Math.round(w * k)); dh = Math.max(4, Math.round(h * k));
    const W = new Float32Array(dw * dh); D = [0, 1, 2].map(() => new Float32Array(dw * dh));
    for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
      const j = y * dw + x, m = grid(mask, mw, mh, (x + 0.5) / dw, (y + 0.5) / dh) / 255;
      if (m < 0.02) continue;
      let n = 0;
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const X = clamp(Math.floor(((x + (a + 0.5) / 3) / dw) * w), 0, w - 1), Y = clamp(Math.floor(((y + (b + 0.5) / 3) / dh) * h), 0, h - 1);
        const [ox, oy] = at(X, Y), o = ((oy | 0) * w + (ox | 0)) * 4, r = (Y * w + X) * 4;
        if (O[o + 3] < 200) continue;
        for (let c = 0; c < 3; c++) D[c][j] += (R[r + c] - O[o + c]) * m;
        n++;
      }
      if (n) { for (let c = 0; c < 3; c++) D[c][j] /= n; W[j] = m; } else for (let c = 0; c < 3; c++) D[c][j] = 0;
    }
    const r = Math.max(2, Math.max(dw, dh) * 0.07), WW = boxBlur(W, dw, dh, r, 2);
    for (let c = 0; c < 3; c++) { D[c] = boxBlur(D[c], dw, dh, r, 2); for (let j = 0; j < WW.length; j++) D[c][j] = WW[j] > 1e-4 ? D[c][j] / WW[j] : 0; }
  }
  const out = new Uint8ClampedArray(R), S = 256, r = Math.max(1, Math.round(radius)), pad = mode === "detail" ? r * 2 + 1 : 0;
  let changed = 0;
  for (let top = 0; top < h; top += S) {
    const y0 = Math.max(0, top - pad), y1 = Math.min(h, top + S + pad), H = y1 - y0;
    let any = false;
    for (let y = top; y < Math.min(h, top + S) && !any; y += 4) for (let x = 0; x < w; x += 8) if (grid(mask, mw, mh, x / w, y / h) > 2) { any = true; break; }
    if (!any) continue;
    if (mode === "detail") {
      const a = new Float32Array(w * H), b = new Float32Array(w * H);
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) {
        const [X, Y] = at(x, y), i = X | 0, j = Y | 0, p = X - i, q = Y - j, o = (j * w + i) * 4, u = o + (i < w - 1 ? 4 : 0), v = j < h - 1 ? w * 4 : 0;
        const L = (z) => 0.299 * O[z] + 0.587 * O[z + 1] + 0.114 * O[z + 2], k = (y - y0) * w + x, z = (y * w + x) * 4;
        a[k] = (L(o) * (1 - p) + L(u) * p) * (1 - q) + (L(o + v) * (1 - p) + L(u + v) * p) * q;
        b[k] = 0.299 * R[z] + 0.587 * R[z + 1] + 0.114 * R[z + 2];
      }
      const A = boxBlur(a, w, H, r, 2), C = boxBlur(b, w, H, r, 2);
      for (let y = top; y < Math.min(h, top + S); y++) for (let x = 0; x < w; x++) {
        const m = grid(mask, mw, mh, x / w, y / h) / 255;
        if (m < 0.01) continue;
        const cf = F ? clamp((grid(F.cf, F.gw, F.gh, x / w, y / h) - (tight ? 0.7 : 0.55)) / (tight ? 0.2 : 0.3), 0, 1) : 1;
        if (!cf) continue;
        const k = (y - y0) * w + x, z = (y * w + x) * 4, g = clamp((A[k] + 20) / (C[k] + 20), 0.6, 1.6);
        const v = m * cf * strength * clamp((a[k] - A[k]) / g - (b[k] - C[k]), -60, 60);
        out[z] += v; out[z + 1] += v; out[z + 2] += v; changed++;
      }
    } else for (let y = top; y < Math.min(h, top + S); y++) for (let x = 0; x < w; x++) {
      const m = (grid(mask, mw, mh, (x + 0.5) / w, (y + 0.5) / h) / 255) * strength;
      if (m < 0.004) continue;
      const [X, Y] = at(x, y), i = X | 0, j = Y | 0, p = X - i, q = Y - j, o = (j * w + i) * 4, u = i < w - 1 ? 4 : 0, v = j < h - 1 ? w * 4 : 0, z = (y * w + x) * 4;
      if (O[o + 3] < 250) continue;
      for (let c = 0; c < 3; c++) {
        let s = (O[o + c] * (1 - p) + O[o + u + c] * p) * (1 - q) + (O[o + v + c] * (1 - p) + O[o + u + v + c] * p) * q;
        if (D) s += light * grid(D[c], dw, dh, (x + 0.5) / w, (y + 0.5) / h);
        out[z + c] = R[z + c] + m * (clamp(s, 0, 255) - R[z + c]);
      }
      changed++;
    }
  }
  return { out, score, changed };
}
function grade({ data, w, h, global, skin, mask }) {
  gradeOne(data, global);
  if (skin && mask) gradeOne(data, skin, mask);
  return { data };
}
// Tách mặt nạ thành từng vùng rời
function parts({ mask, w, h }) {
  const id = new Int32Array(w * h), list = [], q = [];
  for (let s = 0; s < w * h; s++) {
    if (mask[s] < 60 || id[s]) continue;
    const n = list.length + 1, b = [w, h, 0, 0, 0];
    q.length = 0; q.push(s); id[s] = n;
    while (q.length) {
      const k = q.pop(), x = k % w, y = (k / w) | 0;
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); b[4]++;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + i, Y = y + j, z = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && !id[z] && mask[z] >= 60) { id[z] = n; q.push(z); }
      }
    }
    list.push(b);
  }
  return { list: list.map((b, i) => ({ id: i + 1, box: b.slice(0, 4), area: b[4] })).filter((b) => b.area >= 12), id };
}
// ---- Học gu màu: đường sáng, màu theo 5 vùng sáng tối, độ no, tông da ----
const ycc = (r, g, b) => [0.299 * r + 0.587 * g + 0.114 * b, -0.1687 * r - 0.3313 * g + 0.5 * b, 0.5 * r - 0.4187 * g - 0.0813 * b];
const ZC = [26, 77, 128, 179, 230];
function styleStats({ data, skin }) {
  const h = new Float64Array(256), z = ZC.map(() => [0, 0, 0]), s = [0, 0, 0, 0]; let n = 0, C = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    if (data[i + 3] < 200) continue;
    const [y, u, v] = ycc(data[i], data[i + 1], data[i + 2]);
    h[Math.min(255, Math.round(y))]++; n++; C += Math.hypot(u, v);
    const j = Math.max(0, Math.min(4, Math.round((y - 26) / 51))); z[j][0] += u; z[j][1] += v; z[j][2]++;
    if (skin && skin[p] > 128 && y > 40 && y < 245) { s[0] += y; s[1] += u; s[2] += v; s[3]++; }
  }
  const q = []; let a = 0, k = 0;
  for (let i = 0; i <= 16; i++) { const t = (0.004 + (0.992 * i) / 16) * n; while (k < 255 && a + h[k] < t) a += h[k++]; q.push(k); }
  return { q, z: z.map(([u, v, m]) => (m > n * 0.002 ? [u / m, v / m, 1] : [0, 0, 0])), c: C / n, s: s[3] > n * 0.002 ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : null };
}
function styleApply({ data, from, to, skin, k }) {
  const T = new Float32Array(256); let last = 0;
  for (let y = 0; y < 256; y++) {
    let i = 0; while (i < 15 && from.q[i + 1] < y) i++;
    const a = from.q[i], b = from.q[i + 1], w = b > a ? clamp((y - a) / (b - a), 0, 1) : 0.5;
    const d = clamp(to.q[i] + (to.q[i + 1] - to.q[i]) * w - (a + (b - a) * w), -42, 42), edge = y < a ? y / Math.max(1, a) : y > b ? (255 - y) / Math.max(1, 255 - b) : 1;
    last = Math.max(last, clamp(y + d * k * edge, 0, 255)); T[y] = last;
  }
  for (let r = 0; r < 3; r++) for (let y = 1; y < 255; y++) T[y] = (T[y - 1] + 2 * T[y] + T[y + 1]) / 4;
  const sh = ZC.map((_, i) => (from.z[i][2] && to.z[i][2] ? [clamp(to.z[i][0] - from.z[i][0], -16, 16) * k, clamp(to.z[i][1] - from.z[i][1], -16, 16) * k] : null));
  const have = sh.filter(Boolean), mean = have.length ? [0, 1].map((c) => have.reduce((s, v) => s + v[c], 0) / have.length) : [0, 0];
  for (let i = 0; i < 5; i++) sh[i] ??= mean;
  const zone = (y) => { const t = clamp((y - 26) / 51, 0, 3.999), i = t | 0, w = t - i; return [sh[i][0] * (1 - w) + sh[i + 1][0] * w, sh[i][1] * (1 - w) + sh[i + 1][1] * w]; };
  const Z = Array.from({ length: 256 }, (_, y) => { const v = zone(y), e = Math.min(1, y / 20, (255 - y) / 12); return [v[0] * e, v[1] * e]; });
  const sat = 1 + (clamp(to.c / Math.max(2, from.c), 0.65, 1.45) - 1) * k * 0.7;
  let dk = [0, 0, 0];
  if (from.s && to.s) { const y = Math.round(from.s[0]), m = [T[y], from.s[1] * sat + Z[y][0], from.s[2] * sat + Z[y][1]]; dk = m.map((v, i) => clamp(to.s[i] - v, i ? -9 : -14, i ? 9 : 14) * 0.7 * k); }
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    let [y, u, v] = ycc(data[i], data[i + 1], data[i + 2]);
    const j = Math.min(255, Math.round(y)), f = y - j, m = skin ? skin[p] / 255 : 0;
    u = u * sat + Z[j][0] + m * dk[1]; v = v * sat + Z[j][1] + m * dk[2]; y = T[j] + f + m * dk[0];
    data[i] = y + 1.402 * v; data[i + 1] = y - 0.34414 * u - 0.71414 * v; data[i + 2] = y + 1.772 * u;
  }
  return { data };
}
// ---- Retouch da: dò từng nốt để đắp, làm phẳng loang nhỏ, giữ lỗ chân lông và khối mặt ----
function boxBlur3(a, w, h, r) {
  r = Math.max(1, Math.round(r)); let s = a, t = new Float32Array(w * h), z = new Float32Array(w * h);
  for (let n = 0; n < 3; n++) {
    for (let y = 0; y < h; y++) { const o = y * w; let q = 0; for (let x = -r; x <= r; x++) q += s[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { t[o + x] = q / (2 * r + 1); q += s[o + Math.min(w - 1, x + r + 1)] - s[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let q = 0; for (let y = -r; y <= r; y++) q += t[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { z[y * w + x] = q / (2 * r + 1); q += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    if (s === a) s = new Float32Array(z); else s.set(z);
  }
  return s;
}
const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
// Kênh sáng, màu và vùng da đã nắn theo mép thật
function skinPlanes(small, sm, feat, w, h, f) {
  const n = w * h, F = () => new Float32Array(n), Y = F(), U = F(), V = F(), M = F(), blur = (a, r) => boxBlur3(a, w, h, r / 1.7);
  for (let i = 0; i < n; i++) { const c = ycc(small[4 * i], small[4 * i + 1], small[4 * i + 2]); Y[i] = c[0]; U[i] = c[1]; V[i] = c[2]; M[i] = sm[i] / 255; }
  { const r = Math.max(2, f * 0.05), G = F(), GG = F(), GM = F(); for (let i = 0; i < n; i++) { const g = Y[i] / 255; G[i] = g; GG[i] = g * g; GM[i] = g * M[i]; }
    const a = blur(G, r), b = blur(M, r), c = blur(GG, r), d = blur(GM, r), A = F(), B = F(); for (let i = 0; i < n; i++) { A[i] = (d[i] - a[i] * b[i]) / (c[i] - a[i] * a[i] + 0.0025); B[i] = b[i] - A[i] * a[i]; }
    const A2 = blur(A, r / 2), B2 = blur(B, r / 2); for (let i = 0; i < n; i++) M[i] = Math.min(ease((M[i] - 0.02) * 1.6), ease((A2[i] * G[i] + B2[i] - 0.25) / 0.5)); }
  const hu = new Uint32Array(256), hv = new Uint32Array(256); let cnt = 0; for (let i = 0; i < n; i++) if (M[i] > 0.6 && Y[i] > 50 && Y[i] < 245) { hu[clamp(Math.round(U[i]) + 128, 0, 255)]++; hv[clamp(Math.round(V[i]) + 128, 0, 255)]++; cnt++; }
  const med = (a) => { let s = 0, i = 0; while (i < 255 && (s += a[i]) < cnt / 2) i++; return i - 128; }, mu = med(hu), mv = med(hv), gate = F();
  for (let i = 0; i < n; i++) gate[i] = cnt ? (1 - ease((Math.hypot((U[i] - mu) / 15, (V[i] - mv) / 15) - 1.2) / 1.2)) * ease((Y[i] - 28) / 30) : 0;
  const G2 = blur(gate, Math.max(1.7, f * 0.014)); for (let i = 0; i < n; i++) M[i] *= Math.max(gate[i], ease(G2[i] * 1.3)) * (1 - feat[i] / 255);
  return { Y, U, V, M, blur };
}
// Dò nốt: chấm tròn sẫm, đỏ hoặc gồ sáng khác hẳn da quanh nó. Trả về [x, y, r, độ lệch, là nốt ruồi]
function blemish({ small, w, h, skin: sm, feat, size: f }) {
  const { Y, V, M, blur } = skinPlanes(small, sm, feat, w, h, f), n = w * h, core = blur(M, f * 0.05), found = [], FE = new Float32Array(n); for (let i = 0; i < n; i++) FE[i] = feat[i] / 255; const near = blur(FE, f * 0.05);
  const nb = (a, r) => { const q = new Float32Array(n); for (let i = 0; i < n; i++) q[i] = a[i] * M[i]; const x = blur(q, r), m = blur(M, r); for (let i = 0; i < n; i++) x[i] = m[i] > 0.05 ? x[i] / m[i] : a[i]; return x; };
  for (const k of [0.0055, 0.0085, 0.013, 0.018]) {
    const r = Math.max(1, f * k), a = nb(Y, r), b = nb(Y, r * 2.6), c = nb(V, r), d = nb(V, r * 2.6), D = new Float32Array(n), A = []; for (let i = 0; i < n; i++) if (core[i] > 0.93 && near[i] < 0.03) { const y = a[i] - b[i], v = c[i] - d[i]; D[i] = Math.max(-y + Math.max(0, v) * 0.9, Math.max(0, v) * 1.7, k < 0.01 ? y * 0.6 : 0); if (i % 5 === 0) A.push(Math.abs(y)); }
    if (A.length < 50) continue; A.sort((x, y) => x - y); const noise = Math.max(0.35, A[A.length >> 1] * 1.48), e = Math.max(1, Math.round(r * 1.3)), s = Math.max(1, Math.round(r));
    for (let y = e + s; y < h - e - s; y++) for (let x = e + s; x < w - e - s; x++) {
      const i = y * w + x, v = D[i]; if (v < 1.3 || v < noise * 2.1) continue; let top = true; for (let q = -e; q <= e && top; q++) for (let p = -e; p <= e; p++) if (D[i + q * w + p] > v) { top = false; break; } if (!top) continue;
      // Sợi tóc và nếp nhăn kéo dài một chiều thì bỏ qua
      const xx = D[i + s] + D[i - s] - 2 * v, yy = D[i + s * w] + D[i - s * w] - 2 * v, xy = (D[i + s * w + s] + D[i - s * w - s] - D[i + s * w - s] - D[i - s * w + s]) / 4, t = xx + yy, q = Math.sqrt((xx - yy) ** 2 + 4 * xy * xy), l1 = (t - q) / 2, l2 = (t + q) / 2;
      if (l1 >= 0 || l2 / l1 < 0.42) continue;
      // Vòng da quanh nốt phải phẳng: loại cánh mũi, khóe môi, vành tai, viền mặt
      let lo = 1e9, hi = -1e9; for (const u of [2.3, 3.3]) for (let t = 0; t < 12; t++) { const X = clamp(Math.round(x + Math.cos(t * 0.5236) * r * u), 0, w - 1), Z = clamp(Math.round(y + Math.sin(t * 0.5236) * r * u), 0, h - 1), z = a[Z * w + X]; if (M[Z * w + X] < 0.7) hi = 1e9; lo = Math.min(lo, z); hi = Math.max(hi, z); }
      if (hi - lo > 5 + r * 0.8 + v * 0.35) continue; found.push([x, y, r, v, b[i] - a[i] > 15 ? 1 : 0]);
    }
  }
  found.sort((a, b) => b[3] - a[3]); const out = []; for (const q of found) if (!out.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < (p[2] + q[2]) * 1.5)) { out.push(q); if (out.length >= 260) break; }
  return { spots: out.map(([x, y, r, v, m]) => [(x + 0.5) / w, (y + 0.5) / h, (r * 2.2) / w, v, m]) };
}
function skin({ data, W, H, small, w, h, skin: sm, feat, bag, eye, teeth, faces, size: f, p }) {
  const n = w * h, F = () => new Float32Array(n), k = (x) => (p[x] || 0) / 100, { Y, U, V, M, blur } = skinPlanes(small, sm, feat, w, h, f), sum = (a, W0, r) => { const q = F(); for (let i = 0; i < n; i++) q[i] = a[i] * W0[i]; return blur(q, r); };
  const nb = (a, r, W0 = M) => { const x = sum(a, W0, r), m = blur(W0, r); for (let i = 0; i < n; i++) x[i] = m[i] > 0.02 ? x[i] / m[i] : a[i]; return x; };
  const rs = Math.max(1.7, f * 0.009), soft = blur(Y, rs), Ys = nb(Y, rs), Us = nb(U, rs), Vs = nb(V, rs), y1 = new Float32Array(Ys), u1 = new Float32Array(Us), v1 = new Float32Array(Vs), fine = F();
  const s = k("min"), e = k("deu"), g = k("bong"), b = k("mun"), q0 = k("quang");
  if (s || e || g || b) {
    const Ya = nb(Y, f * 0.028), Yb = nb(Y, f * 0.075), Yc = nb(Y, f * 0.2), Ua = nb(U, f * 0.06), Va = nb(V, f * 0.06), z = Math.max(s, b * 0.45), c = Math.max(e * 0.45, s * 0.3), T1 = 4 + 7 * s, T2 = 5 + 7 * s;
    for (let i = 0; i < n; i++) {
      // Hai lớp loang nhỏ và vừa, chỗ chênh lớn là khối mặt nên giữ
      const d1 = Ys[i] - Ya[i], d2 = Ya[i] - Yb[i], d3 = Yb[i] - Yc[i]; y1[i] -= z * 0.9 * d1 / (1 + (d1 / T1) ** 2) + s * 0.72 * d2 / (1 + (d2 / T2) ** 2) + c * 0.4 * d3 / (1 + (d3 / 9) ** 2);
      const t = Math.max(s, e, b * 0.4) * 0.8; u1[i] += t * (Ua[i] - Us[i]); v1[i] += t * (Va[i] - Vs[i]); fine[i] = s * 0.3;
    }
  }
  if (e) { const Ub = nb(U, f * 0.24), Vb = nb(V, f * 0.24); for (let i = 0; i < n; i++) { u1[i] += e * 0.55 * (Ub[i] - u1[i]); v1[i] += e * 0.55 * (Vb[i] - v1[i]); } }
  if (g) {
    // Bóng dầu: hạ phần sáng trội so với da không bóng quanh đó, trả lại màu da vừa đủ
    const R0 = nb(Y, f * 0.2), W1 = F(); for (let i = 0; i < n; i++) W1[i] = M[i] * (1 - 0.92 * ease((Ys[i] - R0[i] - 1) / 12));
    const R = nb(y1, f * 0.17, W1), Ru = nb(u1, f * 0.17, W1), Rv = nb(v1, f * 0.17, W1), hot = F(); for (let i = 0; i < n; i++) hot[i] = ease((y1[i] - R[i] - 5) / 22); const hs = blur(hot, f * 0.012);
    for (let i = 0; i < n; i++) { const x = y1[i] - R[i] - 5, a = g * hs[i]; if (x > 0) y1[i] -= g * 0.62 * x * ease(x / 10); u1[i] += a * 0.5 * (Ru[i] - u1[i]); v1[i] += a * 0.5 * (Rv[i] - v1[i]); fine[i] = Math.max(fine[i], a * 0.55); }
  }
  if (q0 && faces.length) {
    const Yl = nb(y1, f * 0.05), Ul = nb(u1, f * 0.05), Vl = nb(v1, f * 0.05), C = faces.flatMap((q) => [[q[3], q[4]], [q[5], q[6]]].map(([x, y]) => { const i = clamp(Math.round(y), 0, h - 1) * w + clamp(Math.round(x), 0, w - 1); return [x, y, Yl[i], Ul[i], Vl[i], M[i]]; })).filter((c) => c[5] > 0.3);
    if (C.length) for (let i = 0; i < n; i++) { const m = bag[i] / 255; if (m < 0.01) continue; const x = i % w, y = (i / w) | 0; let c, d = 1e18; for (const z of C) { const t = (z[0] - x) ** 2 + (z[1] - y) ** 2; if (t < d) { d = t; c = z; } } const a = clamp(c[2] - 7 - Yl[i], 0, 34); y1[i] += m * q0 * 0.8 * a; const t = m * q0 * 0.45; u1[i] += t * clamp(c[3] - u1[i], -9, 9); v1[i] += t * clamp(c[4] - v1[i], -9, 9); }
  }
  const br = k("trang"), hg = k("hong"); if (br || hg) for (let i = 0; i < n; i++) { const y = y1[i] / 255; y1[i] += (br * 110 + Math.max(0, hg) * 14) * y * (1 - y); u1[i] += hg * (hg > 0 ? 6 : 10); v1[i] += hg > 0 ? hg * 3.5 : -hg; }
  const dY = F(), dU = F(), dV = F(); for (let i = 0; i < n; i++) { const m = M[i]; dY[i] = (y1[i] - Ys[i]) * m; dU[i] = (u1[i] - Us[i]) * m; dV[i] = (v1[i] - Vs[i]) * m; fine[i] *= m; }
  if (k("mat")) { const e = k("mat"), Yn = blur(Y, Math.max(1.7, f * 0.03)); for (let i = 0; i < n; i++) if (eye[i] > 2) { const m = eye[i] / 255, w1 = ease((Y[i] - 70) / 60) * (1 - ease((Math.hypot(U[i], V[i]) - 14) / 16)); dY[i] += m * e * (22 * w1 + 0.45 * clamp(Y[i] - Yn[i], -30, 40)); dU[i] -= m * e * 0.7 * U[i] * w1; dV[i] -= m * e * 0.7 * V[i] * w1; } }
  if (k("rang")) { const t = k("rang"); for (let i = 0; i < n; i++) if (teeth[i] > 2) { const m = (teeth[i] / 255) * ease((Y[i] - 70) / 50) * (1 - ease((V[i] - 16) / 12)); dY[i] += m * t * 20; dU[i] -= m * t * 0.8 * U[i]; dV[i] -= m * t * 0.55 * V[i]; } }
  // Đưa phần thay đổi lên ảnh lớn, vân da thật của ảnh lớn giữ nguyên
  const tx = k("van"), P = [dY, dU, dV, M, soft, fine], o = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < H; y++) {
    const v = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1.001), y0 = v | 0, fy = v - y0;
    for (let x = 0; x < W; x++) {
      const u = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1.001), x0 = u | 0, fx = u - x0, j = y0 * w + x0; if (!(M[j] || M[j + 1] || M[j + w] || M[j + w + 1] || dY[j] || dY[j + 1] || dY[j + w] || dY[j + w + 1])) continue;
      const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, e = fx * fy; for (let q = 0; q < 6; q++) { const A = P[q]; o[q] = A[j] * a + A[j + 1] * b + A[j + w] * c + A[j + w + 1] * e; }
      const i = (y * W + x) * 4; let d = o[0]; if (o[3] > 0.01 && (tx || o[5] > 0.01)) { const q = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2] - o[4]; d += (o[3] * tx * (tx > 0 ? 1 : 0.8) - o[5]) * q * Math.exp(-((q / 26) ** 2)); }
      data[i] += d + 1.402 * o[2]; data[i + 1] += d - 0.34414 * o[1] - 0.71414 * o[2]; data[i + 2] += d + 1.772 * o[1];
    }
  }
  return { data };
}
if (typeof importScripts === "function") importScripts("lam-mo.js");
const ops = { fill: ({ d, who, w, h }) => ({ a: fillData(d, who, w, h) }), mo: ({ a, w, h, k }) => ({ a: floatBlur(a, w, h, k) }), skin, blemish, grade, flow, merge, parts, styleStats, styleApply, relight };
if (typeof self !== "undefined" && typeof document === "undefined" && self.postMessage)
  self.onmessage = (e) => {
    const { id, op, arg } = e.data;
    try {
      const r = ops[op](arg), t = [];
      for (const v of Object.values(r)) if (v && v.buffer && !t.includes(v.buffer)) t.push(v.buffer);
      self.postMessage({ id, r }, t);
    } catch (err) { self.postMessage({ id, error: err.message }); }
  };
