// Đổi điểm ảnh RAW 16 bit thành PNG. Có ảnh xem trước thì dựng đường cong sáng theo ảnh đó,
// chỉ mượn mức sáng: mọi điểm ảnh vẫn lấy từ dữ liệu RAW.
const N = 11;
function quantiles(lum, at) { lum.sort(); return at.map((q) => lum[Math.min(lum.length - 1, Math.floor(q * lum.length))]); }
async function curve(a, thumb) {
  const im = await createImageBitmap(new Blob([thumb], { type: "image/jpeg" })), k = Math.min(1, 512 / Math.max(im.width, im.height));
  const c = new OffscreenCanvas(Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k))), g = c.getContext("2d");
  g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height); im.close();
  const d = g.getImageData(0, 0, c.width, c.height).data, want = new Float32Array(d.length / 4);
  for (let i = 0; i < want.length; i++) want[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255;
  // Lấy trung bình từng ô để nhiễu và độ nét không làm lệch phép so
  const s = Math.max(1, Math.floor(Math.max(a.width, a.height) / 512)), w = Math.floor(a.width / s), h = Math.floor(a.height / s), have = new Float32Array(w * h), n = a.colors, t = Math.max(1, s >> 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0, m = 0;
    for (let j = 0; j < s; j += t) for (let i = 0; i < s; i += t) { const p = ((y * s + j) * a.width + x * s + i) * n; v += n < 3 ? a.data[p] : 0.299 * a.data[p] + 0.587 * a.data[p + 1] + 0.114 * a.data[p + 2]; m++; }
    have[y * w + x] = v / m / 65535;
  }
  const at = Array.from({ length: 197 }, (_, i) => 0.01 + i * 0.005), X = quantiles(have, at), Y = quantiles(want, at);
  // Mốc đều trên trục căn bậc hai để vùng tối đủ mịn
  const kx = Array.from({ length: N }, (_, i) => (i / (N - 1)) ** 1.6), lerp = (x) => {
    if (x <= X[0]) return X[0] > 0 ? (Y[0] * x) / X[0] : 0;
    const e = X.length - 1; if (x >= X[e]) return X[e] < 1 ? Y[e] + ((1 - Y[e]) * (x - X[e])) / (1 - X[e]) : 1;
    let i = 1; while (X[i] < x) i++; return Y[i - 1] + ((Y[i] - Y[i - 1]) * (x - X[i - 1])) / (X[i] - X[i - 1] || 1);
  };
  let ky = kx.map(lerp); ky[0] = 0; ky[N - 1] = 1;
  for (let r = 0; r < 2; r++) ky = ky.map((v, i) => (i && i < N - 1 ? (ky[i - 1] + 2 * v + ky[i + 1]) / 4 : v));
  for (let i = 1; i < N; i++) ky[i] = Math.max(ky[i], ky[i - 1]);
  // Nội suy đơn điệu (Fritsch-Carlson) để đường cong không gợn
  const dx = [], sl = []; for (let i = 0; i < N - 1; i++) { dx.push(kx[i + 1] - kx[i]); sl.push((ky[i + 1] - ky[i]) / dx[i]); }
  const m = ky.map((_, i) => (!i ? sl[0] : i === N - 1 ? sl[N - 2] : sl[i - 1] * sl[i] <= 0 ? 0 : (2 * sl[i - 1] * sl[i]) / (sl[i - 1] + sl[i])));
  const lut = new Uint8ClampedArray(65536);
  for (let v = 0, i = 0; v < 65536; v++) {
    const x = v / 65535; while (i < N - 2 && x > kx[i + 1]) i++;
    const u = (x - kx[i]) / dx[i], q = 1 - u;
    lut[v] = 255 * (ky[i] * (1 + 2 * u) * q * q + m[i] * dx[i] * u * q * q + ky[i + 1] * u * u * (3 - 2 * u) - m[i + 1] * dx[i] * u * u * q);
  }
  return lut;
}
onmessage = async ({ data: { a, thumb } }) => {
  try {
    let lut = null;
    if (thumb) lut = await curve(a, thumb);
    else { lut = new Uint8ClampedArray(65536); for (let v = 0; v < 65536; v++) lut[v] = v / 257; }
    const c = new OffscreenCanvas(a.width, a.height), g = c.getContext("2d"), im = new ImageData(a.width, a.height), d = im.data, s = a.data, n = a.colors, G = n < 3 ? 0 : 1, B = n < 3 ? 0 : 2;
    for (let i = 0, j = 0; i < d.length; i += 4, j += n) { d[i] = lut[s[j]]; d[i + 1] = lut[s[j + G]]; d[i + 2] = lut[s[j + B]]; d[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    postMessage({ src: new FileReaderSync().readAsDataURL(await c.convertToBlob({ type: "image/png" })) });
  } catch (e) { postMessage({ error: String(e?.message || e) }); }
};
