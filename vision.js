"use strict";
let points = [],
  backupMask,
  strokeMode,
  maskHistory = [],
  netReady;
function clearMask() {
  ctx(mask).clearRect(0, 0, mask.width, mask.height);
  marked = false;
  maskHistory = [];
}
const point = (e) => {
  let b = mask.getBoundingClientRect();
  return [
    ((e.clientX - b.left) * mask.width) / b.width,
    ((e.clientY - b.top) * mask.height) / b.height,
  ];
};
function maskSave() {
  backupMask = scalePic(mask);
  maskHistory.push(backupMask);
  if (maskHistory.length > 10) maskHistory.shift();
}
function undoMask() {
  let c = maskHistory.pop();
  if (!c) return;
  ctx(mask).clearRect(0, 0, mask.width, mask.height);
  ctx(mask).drawImage(c, 0, 0);
  marked = maskHistory.length > 0;
}
function invertMask() {
  if (!check()) return;
  if (!marked) return msg("Tô vùng trước rồi mới đảo");
  setMask(scalePic(mask), true);
}
function draw(e) {
  let g = ctx(mask),
    [x, y] = point(e),
    [a, b] = points[0];
  points.push([x, y]);
  g.save();
  g.clearRect(0, 0, mask.width, mask.height);
  g.drawImage(backupMask, 0, 0);
  g.globalCompositeOperation =
    e.altKey || erase ? "destination-out" : "source-over";
  g.fillStyle = g.strokeStyle = "#ff3956";
  g.lineCap = g.lineJoin = "round";
  g.lineWidth = (brushSize * mask.width) / mask.clientWidth;
  g.beginPath();
  if (strokeMode === "rect") g.fillRect(a, b, x - a, y - b);
  else {
    g.moveTo(a + 0.01, b);
    for (let p of points) g.lineTo(...p);
    if (strokeMode === "lasso") {
      g.closePath();
      g.fill();
    } else g.stroke();
  }
  g.restore();
  marked = true;
}
mask.onpointerdown = (e) => {
  if (busy) return;
  mask.setPointerCapture(e.pointerId);
  maskSave();
  strokeMode = $("shape").value;
  points = [point(e)];
  painting = true;
  draw(e);
};
mask.onpointermove = (e) => {
  if (painting) draw(e);
};
mask.onlostpointercapture = () => (painting = false);
function softened(n) {
  let z = make(mask.width, mask.height);
  ctx(z).filter = "blur(" + (n * mask.width) / mask.clientWidth + "px)";
  ctx(z).drawImage(mask, 0, 0);
  return z;
}
async function detectAt(im, dim = 512) {
  if (!netReady)
    netReady = (async () => {
      await faceapi.tf.setBackend("cpu");
      await faceapi.tf.ready();
      for (let [i, net] of [
        faceapi.nets.tinyFaceDetector,
        faceapi.nets.faceLandmark68TinyNet,
      ].entries()) {
        let [spec, b64] = netData[i],
          map = faceapi.tf.io.decodeWeights(
            Uint8Array.from(atob(b64), (x) => x.charCodeAt(0)).buffer,
            spec,
          );
        net.loadFromWeightMap(map);
      }
    })();
  await netReady;
  let small = limit(im, 960),
    r = await faceapi
      .detectAllFaces(
        small,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: dim,
          scoreThreshold: 0.32,
        }),
      )
      .withFaceLandmarks(true);
  return r
    .map((v) => {
      let b = v.detection.box;
      return [
        b.x / small.width,
        b.y / small.height,
        b.width / small.width,
        b.height / small.height,
        v.landmarks.positions.map((q) => [
          q.x / small.width,
          q.y / small.height,
        ]),
      ];
    })
    .sort((a, b) => a[0] - b[0]);
}
function facePath(g, c, f, hair = false) {
  let [x, y, w, h] = f;
  g.beginPath();
  g.ellipse(
    (x + w * 0.5) * c.width,
    (y + h * (hair ? 0.1 : 0.5)) * c.height,
    w * c.width * (hair ? 0.7 : 0.46),
    h * c.height * (hair ? 0.54 : 0.53),
    0,
    0,
    2 * Math.PI,
  );
  g.fill();
}
function quick(kind) {
  if (!check()) return;
  run(async () => {
    $("region").checked = true;
    $("region").onchange();
    maskSave();
    let g = ctx(mask);
    g.fillStyle = "#ff3956";
    if (kind === "skin") {
      let d = ctx(out).getImageData(0, 0, out.width, out.height),
        a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        let [r, b, c] = [a[i], a[i + 1], a[i + 2]];
        a[i + 3] =
          r > 55 &&
          r > b &&
          b > c * 0.83 &&
          r - c > 12 &&
          r - b > 6 &&
          r - b < 94 &&
          r - c < 145
            ? 255
            : 0;
        a[i] = 255;
        a[i + 1] = 57;
        a[i + 2] = 86;
      }
      g.putImageData(d, 0, 0);
    } else {
      let list = await faces(out);
      if (!list.length)
        throw Error("Không tìm thấy mặt. Hãy tô vùng thủ công.");
      for (let f of list) facePath(g, mask, f, kind === "hair");
    }
    marked = true;
  });
}
async function restore(c, p) {
  let src = await decode(p.layers[0].src),
    a = await alignedFaces(src),
    b = await alignedFaces(c);
  if (!a.length || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    let to = b[i],
      from = a[i],
      clip = make(c.width, c.height),
      g = ctx(clip);
    g.filter = "blur(" + Math.max(1, to[2] * c.width * 0.045) + "px)";
    facePath(g, clip, to);
    g.filter = "none";
    g.globalCompositeOperation = "source-in";
    let eyes = (f, img) => {
        let [x, y] = f[4][36],
          [u, v] = f[4][45];
        return [
          ((x + u) * img.width) / 2,
          ((y + v) * img.height) / 2,
          Math.atan2((v - y) * img.height, (u - x) * img.width),
          Math.hypot((u - x) * img.width, (v - y) * img.height),
        ];
      },
      s = eyes(from, src),
      t = eyes(to, c);
    if (!s[3]) continue;
    g.translate(t[0], t[1]);
    g.rotate(t[2] - s[2]);
    g.scale(t[3] / s[3], t[3] / s[3]);
    g.drawImage(src, -s[0], -s[1]);
    ctx(c).drawImage(clip, 0, 0);
  }
  return true;
}
function resizeLong(n) {
  operate("Nội suy " + n + " px", (c) => limit(c, n, true), true);
}
function stats(c) {
  let s = scalePic(c, 96, 96),
    d = ctx(s).getImageData(0, 0, 96, 96).data;
  return [0, 1, 2].map((k) => {
    let x = 0,
      y = 0;
    for (let i = k; i < d.length; i += 4) {
      x += d[i];
      y += d[i] ** 2;
    }
    x /= 9216;
    return [x, Math.sqrt(Math.max(1, y / 9216 - x * x))];
  });
}
function matchColor(f, all = true) {
  if (!f) return;
  operate(
    "Theo màu mẫu",
    async (c) => {
      let a = stats(c),
        b = stats(await decode(await read(f))),
        g = ctx(c),
        im = g.getImageData(0, 0, c.width, c.height),
        d = im.data;
      for (let i = 0; i < d.length; i += 4)
        for (let k = 0; k < 3; k++)
          d[i + k] =
            (d[i + k] - a[k][0]) *
              Math.max(0.5, Math.min(2, b[k][1] / a[k][1])) +
            b[k][0];
      g.putImageData(im, 0, 0);
      return c;
    },
    all,
  );
}
function smoothBg() {
  let vals = ["wall", "floorAmt", "soft"].map((id) => +$(id).value / 100);
  operate("Phông trơn", (c) => smoothCanvas(c, vals), true);
}
// vals: phông, sàn, mịn chuyển sắc, từ 0 đến 1
function smoothCanvas(c, vals) {
  let w = c.width,
    h = c.height,
    g = ctx(c),
    im = g.getImageData(0, 0, w, h),
    d = im.data,
    blur = make(w, h),
    q = ctx(blur);
  q.filter = "blur(" + Math.max(1, vals[2] * w * 0.025) + "px)";
  q.drawImage(c, 0, 0);
  let a = q.getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y++) {
    let k = y * w * 4,
      m = k + (w - 1) * 4,
      t = Math.min(1, Math.max(0, (y / h - 0.55) * 5)),
      amount = (1 - t) * vals[0] + t * vals[1];
    for (let x = 0; x < w; x++) {
      let i = k + 4 * x,
        j = x < w / 2 ? k : m,
        dist =
          Math.abs(d[i] - d[j]) +
          Math.abs(d[i + 1] - d[j + 1]) +
          Math.abs(d[i + 2] - d[j + 2]),
        v = amount * Math.max(0, 1 - dist / 150);
      for (let n = 0; n < 3; n++)
        d[i + n] += v * (a[i + n] * 0.7 + d[j + n] * 0.3 - d[i + n]);
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}
// Làm sạch phông của ảnh AI: chỉ là đều phông trơn. Giữ nguyên người, tóc tơ quanh người, đồ vật và phông có vân
// Mức làm mịn đổi rất chậm theo vị trí, vì tính theo từng điểm thì chỗ mịn chỗ không, thành vết loang
async function cleanBackdrop(c, zone) {
  const W = c.width, H = c.height, k = Math.min(1, 1200 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), N = w * h;
  const S = stretch(c, w, h), d = pixels(S), who = Float32Array.from(alphaOf(await segment(c, "person"), w, h), (v) => (v > 90 ? 1 : 0));
  const near = floatBlur(who, w, h, 0.015), free = near.map((v) => (v > 0.02 ? 0 : 1)), y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]);
  const part = floatBlur(free, w, h, 0.012), mean = (a) => floatBlur(a.map((v, i) => v * free[i]), w, h, 0.012).map((v, i) => (part[i] > 0.02 ? v / part[i] : 0));
  const m1 = mean(y), m2 = mean(y.map((v) => v * v)), dev = m1.map((v, i) => Math.sqrt(Math.max(0, m2[i] - v * v))), list = []; for (let i = 0; i < N; i += 7) if (free[i]) list.push(dev[i]);
  if (list.length < 50) return c;
  cleanBackdrop.vein = list.sort((a, b) => a - b)[list.length >> 1]; if (cleanBackdrop.vein > 2) throw Error("phông có vân nên để nguyên");
  const plain = floatBlur(dev.map((v, i) => (free[i] ? 1 - sat((v - 4) / 5) : 0)), w, h, 0.012), F = fillFrom(S, near.map((v) => (v > 0.02 ? 1 : 0)), w, h);
  const fresh = make(w, h), g = ctx(fresh), im = g.createImageData(w, h); for (let i = 0; i < N; i++) { for (let n = 0; n < 3; n++) im.data[4 * i + n] = F[3 * i + n] + Math.random(); im.data[4 * i + 3] = 217 * free[i] * sat(plain[i] * 1.6 - 0.6); }
  g.putImageData(im, 0, 0); const soft = blurMask(fresh, Math.max(1, w * 0.004));
  if (zone) { const q = ctx(soft); q.globalCompositeOperation = "destination-in"; q.drawImage(zone, 0, 0, w, h); }
  const q = ctx(c); q.imageSmoothingQuality = "high"; q.drawImage(soft, 0, 0, W, H); fresh.width = soft.width = 1;
  return c;
}
function atmosphere(kind) {
  operate(
    kind,
    (c) => {
      let g = ctx(c),
        w = c.width,
        h = c.height;
      g.save();
      if (["Sương", "Nắng xiên"].includes(kind)) {
        let grad = g.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, kind === "Sương" ? "#ffffff11" : "#ffd48499");
        grad.addColorStop(1, kind === "Sương" ? "#eaf3ff88" : "transparent");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
      } else {
        for (let i = 0; i < 190; i++) {
          g.globalAlpha = 0.25 + Math.random() * 0.6;
          g.fillStyle = kind === "Tuyết" ? "white" : "#ffc0d3";
          let r = w * (0.001 + Math.random() * 0.004);
          g.beginPath();
          g.ellipse(
            Math.random() * w,
            Math.random() * h,
            r,
            kind === "Tuyết" ? r : 2.5 * r,
            Math.random() * 3,
            0,
            7,
          );
          g.fill();
        }
      }
      g.restore();
      return c;
    },
    true,
  );
}
