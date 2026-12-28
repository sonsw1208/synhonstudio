"use strict";
const moduleVision = () => import("./vision_bundle.mjs");
const wasmPaths = {
  wasmLoaderPath: new URL("vision_wasm_internal.js", location.href).href,
  wasmBinaryPath: new URL("vision_wasm_internal.wasm", location.href).href,
};
let detector, segmenter;
async function faces(im) {
  try {
    const { FaceDetector } = await moduleVision();
    detector ??= await FaceDetector.createFromOptions(wasmPaths, {
      baseOptions: { modelAssetPath: "detect.tflite" },
      minDetectionConfidence: 0.38,
      runningMode: "IMAGE",
    });
    let image = limit(im, 2000),
      w = image.width,
      h = image.height,
      list = [];
    let matte;
    try {
      let m = await segment(image, "person");
      matte = ctx(m).getImageData(0, 0, w, h).data;
    } catch {}
    function scan(input, x, y, mirror = false) {
      for (let item of detector.detect(input).detections) {
        let box = item.boundingBox,
          X =
            (x +
              (mirror ? input.width - box.originX - box.width : box.originX)) /
            w,
          Y = (y + box.originY) / h,
          U = box.width / w,
          V = box.height / h;
        if (matte) {
          let n = 0;
          for (let u = 1; u <= 5; u++)
            for (let v = 1; v <= 6; v++) {
              let a = Math.floor((X + (u * U) / 6) * w),
                b = Math.floor((Y + (v * V) / 6) * h);
              if (matte[(a + b * w) * 4 + 3] > 100) n++;
            }
          if (n < 9) continue;
        }
        if (
          list.some(
            (f) =>
              Math.abs(f[0] + f[2] / 2 - X - U / 2) < U * 0.65 &&
              Math.abs(f[1] + f[3] / 2 - Y - V / 2) < V * 0.65,
          )
        )
          continue;
        let pts = item.keypoints
            .slice(0, 2)
            .map((k) => [
              (x + (mirror ? 1 - k.x : k.x) * input.width) / w,
              (y + k.y * input.height) / h,
            ])
            .sort((a, b) => a[0] - b[0]),
          a = [];
        a[36] = pts[0];
        a[45] = pts[1];
        list.push([X, Y, U, V, a]);
      }
    }
    scan(image, 0, 0);
    if (!list.length || list.every((f) => f[2] < 0.15))
      for (let e of [530, 210, 145]) {
        let edge = Math.min(e, w, h),
          tile = make(edge, edge),
          nx = Math.ceil((w - edge) / (edge * 0.74)),
          ny = Math.ceil((h - edge) / (edge * 0.74));
        for (let j = 0; j <= ny; j++) {
          if (stopped && queueActive) break;
          for (let i = 0; i <= nx; i++) {
            let x = Math.round((i * (w - edge)) / (nx || 1)),
              y = Math.round((j * (h - edge)) / (ny || 1));
            ctx(tile).drawImage(image, -x, -y);
            scan(tile, x, y);
            let g = ctx(tile);
            g.save();
            g.translate(edge, 0);
            g.scale(-1, 1);
            g.drawImage(image, -x, -y);
            g.restore();
            scan(tile, x, y, true);
          }
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    if (list.length) return list.sort((a, b) => a[0] - b[0]);
  } catch (e) {
    console.warn(e.message);
  }
  return detectAt(im);
}
async function segment(c, kind) {
  const { ImageSegmenter } = await moduleVision();
  segmenter ??= await ImageSegmenter.createFromOptions(wasmPaths, {
    baseOptions: { modelAssetPath: "segment.tflite" },
    runningMode: "IMAGE",
    outputCategoryMask: true,
    outputConfidenceMasks: false,
  });
  let s = segmenter.segment(limit(c, 1200));
  try {
    let m = s.categoryMask,
      arr = m.getAsUint8Array(),
      tile = make(m.width, m.height),
      g = ctx(tile),
      d = g.createImageData(tile.width, tile.height),
      n = 0;
    let ids = {
      skin: [2, 3],
      hair: [1],
      outfit: [4],
      bg: [0],
      person: [1, 2, 3, 4, 5],
      face: [3],
    }[kind];
    for (let i = 0; i < arr.length; i++)
      if (ids.includes(arr[i])) {
        d.data.set([255, 57, 86, 255], i * 4);
        n++;
      }
    if (!n) throw Error("Không tách được vùng này. Hãy thử dùng cọ.");
    g.putImageData(d, 0, 0);
    return scalePic(tile, c.width, c.height);
  } finally {
    s.close();
  }
}
function chooseMask(kind) {
  if (!check()) return;
  run(async () => {
    $("region").checked = true;
    $("region").onchange();
    let m = await segment(out, kind);
    maskSave();
    ctx(mask).drawImage(m, 0, 0);
    marked = true;
  });
}
function cutPerson() {
  operate(
    "Tách nền",
    async (c) => {
      let m = await segment(c, "person");
      ctx(c).globalCompositeOperation = "destination-in";
      ctx(c).drawImage(m, 0, 0);
      return c;
    },
    true,
  );
}
