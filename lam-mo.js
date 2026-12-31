"use strict";
// Synhon · Làm mờ và lan màu phông trên mảng số, dùng chung cho giao diện và luồng nền
function floatBlur(a, w, h, k) {
  const r = Math.max(1, Math.round(Math.max(w, h) * k)); let s = Float32Array.from(a), t = new Float32Array(s.length); const sums = new Float64Array(w);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < h; j++) { const o = j * w; let sum = 0, c = 0;
      for (let i = 0; i < Math.min(r, w); i++) { sum += s[o + i]; c++; }
      for (let i = 0; i < w; i++) { if (i + r < w) { sum += s[o + i + r]; c++; } if (i - r > 0) { sum -= s[o + i - r - 1]; c--; } t[o + i] = sum / c; } }
    [s, t] = [t, s];
    // Chiều dọc đi theo hàng, cộng dồn cả hàng một lúc cho nhanh
    sums.fill(0); let c = 0;
    for (let i = 0; i < Math.min(r, h); i++) { const o = i * w; for (let x = 0; x < w; x++) sums[x] += s[o + x]; c++; }
    for (let i = 0; i < h; i++) { const o = i * w;
      if (i + r < h) { const q = (i + r) * w; for (let x = 0; x < w; x++) sums[x] += s[q + x]; c++; }
      if (i - r > 0) { const q = (i - r - 1) * w; for (let x = 0; x < w; x++) sums[x] -= s[q + x]; c--; }
      for (let x = 0; x < w; x++) t[o + x] = sums[x] / c; }
    [s, t] = [t, s];
  }
  return s;
}
// Màu phông ở mọi điểm, kể cả sau lưng người: lan dần từ phần phông trống
function fillData(d, who, w, h) {
  const far = floatBlur(who, w, h, 0.008), out = new Float32Array(w * h * 3), left = new Float32Array(w * h).fill(1);
  const v = far.map((x) => (x < 0.02 ? 1 : 0)), ch = [0, 1, 2].map((n) => v.map((x, i) => x * d[i * 4 + n]));
  for (const r of [0.012, 0.03, 0.08, 0.2, 0.5]) {
    const V = floatBlur(v, w, h, r), C = ch.map((c) => floatBlur(c, w, h, r));
    for (let i = 0; i < V.length; i++) if (left[i] > 0 && V[i] > 1e-4) { const t = r === 0.5 ? left[i] : left[i] * Math.min(1, V[i] * 4); for (let n = 0; n < 3; n++) out[i * 3 + n] += (t * C[n][i]) / V[i]; left[i] -= t; }
  }
  return out;
}
