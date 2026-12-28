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
function boxBlur(a, w, h, r, tmp) {
  for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { tmp[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return a;
}
function fitLight(I, T, w, h, r, eps) {
  const n = w * h, tmp = new Float32Array(n), F = (f) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i); return boxBlur(a, w, h, r, tmp); };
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
function relight({ src, ai, w, h, data, W, H, amount = 1 }) {
  const n = w * h, U = (d) => [0, 1, 2].map((c) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = d[4 * i + c] / 255; return a; }), I = U(src), T = U(ai), r = Math.max(3, Math.round(Math.max(w, h) * 0.011));
  const [K, E] = fitLight(I, T, w, h, r, 0.0025), [G] = fitLight(I, T, w, h, r * 5, 0.004), tmp = new Float32Array(n);
  // Chỗ AI vẽ khác ảnh gốc: dựa vào vùng rộng hơn để không để lại vệt
  boxBlur(E, w, h, r, tmp);
  for (let i = 0; i < n; i++) { const q = E[i] / (E[i] + 0.012); for (let j = 0; j < 12; j++) K[j][i] += (G[j][i] - K[j][i]) * q; }
  for (const a of K) boxBlur(a, w, h, r, tmp);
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
  return { data };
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
function merge({ O, R, w, h, mask, mw, mh, field, mode, light = 0.65, strength = 1, radius = 2 }) {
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
        const cf = F ? clamp((grid(F.cf, F.gw, F.gh, x / w, y / h) - 0.55) / 0.3, 0, 1) : 1;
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
const ops = { grade, flow, merge, parts, styleStats, styleApply, relight };
if (typeof self !== "undefined" && typeof document === "undefined" && self.postMessage)
  self.onmessage = (e) => {
    const { id, op, arg } = e.data;
    try {
      const r = ops[op](arg), t = [];
      for (const v of Object.values(r)) if (v && v.buffer && !t.includes(v.buffer)) t.push(v.buffer);
      self.postMessage({ id, r }, t);
    } catch (err) { self.postMessage({ id, error: err.message }); }
  };
