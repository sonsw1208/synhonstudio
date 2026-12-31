"use strict";
// Synhon · Các bộ nhận diện trên máy (mặt, lưới mặt, tay, dáng, tách vùng) chạy ở luồng nền để giao diện không khựng
let mp, line = Promise.resolve();
const at = (f) => new URL(f, location.href).href, pad = {}, paths = { wasmLoaderPath: at("vision_wasm_internal.js"), wasmBinaryPath: at("vision_wasm_internal.wasm") }, nets = {};
const MAKE = {
  face: (op) => mp.FaceDetector.createFromOptions(paths, { canvas: pad[op], baseOptions: { modelAssetPath: at("detect.tflite") }, minDetectionConfidence: 0.38, runningMode: "IMAGE" }),
  hand: (op) => mp.HandLandmarker.createFromOptions(paths, { canvas: pad[op], baseOptions: { modelAssetPath: at("models/hand.task") }, numHands: 6, minHandDetectionConfidence: 0.35 }),
  mesh: (op) => mp.FaceLandmarker.createFromOptions(paths, { canvas: pad[op], baseOptions: { modelAssetPath: at("models/mesh.task") }, numFaces: 8, minFaceDetectionConfidence: 0.4 }),
  pose: (op) => mp.PoseLandmarker.createFromOptions(paths, { canvas: pad[op], baseOptions: { modelAssetPath: at("models/pose.task") }, numPoses: 2, minPoseDetectionConfidence: 0.4, runningMode: "IMAGE" }),
  seg: (op) => mp.ImageSegmenter.createFromOptions(paths, { canvas: pad[op], baseOptions: { modelAssetPath: at("segment.tflite") }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false }),
};
const RUN = {
  face: (n, c) => n.detect(c).detections.map((d) => ({ boundingBox: { ...d.boundingBox }, keypoints: d.keypoints.map((k) => ({ x: k.x, y: k.y })) })),
  hand: (n, c) => n.detect(c).landmarks,
  mesh: (n, c) => n.detect(c).faceLandmarks,
  pose: (n, c) => { const r = n.detect(c), l = r.landmarks; r.close?.(); return l; },
  seg: (n, c) => { const s = n.segment(c); try { const m = s.categoryMask; return { w: m.width, h: m.height, a: m.getAsUint8Array().slice() }; } finally { s.close(); } },
};
// Vùng đồ họa bị ngắt thì bộ nhận diện vẫn trả số nhưng là số bậy, nên phải dựng lại rồi đo lại
const lost = (op) => !!pad[op]?.getContext("webgl2")?.isContextLost();
async function ready(op) {
  if (nets[op] && lost(op)) { try { nets[op].close(); } catch {} nets[op] = null; }
  if (!nets[op]) { pad[op] = new OffscreenCanvas(1, 1); nets[op] = await MAKE[op](op); }
  return nets[op];
}
async function work({ id, op, pic }) {
  try {
    mp ??= await import(at("vision_bundle.mjs")); await ready(op);
    const c = new OffscreenCanvas(pic.width, pic.height); c.getContext("2d").drawImage(pic, 0, 0); pic.close();
    let r = RUN[op](nets[op], c); if (lost(op)) { console.warn("Dựng lại bộ nhận diện " + op); r = RUN[op](await ready(op), c); if (lost(op)) throw Error("Card màn hình đang bận, bộ nhận diện bị ngắt"); } postMessage({ id, r }, r.a ? [r.a.buffer] : []);
  } catch (e) { postMessage({ id, error: e?.message || String(e) }); }
}
onmessage = (e) => { line = line.then(() => work(e.data)); };
