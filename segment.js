"use strict";
// Gửi ảnh cho luồng nền nhận diện. op: face, hand, mesh, pose, seg
// Mỗi bộ một luồng riêng: trình duyệt chỉ cho mỗi luồng nền giữ 4 vùng đồ họa, dồn 5 bộ vào một luồng thì bộ lâu chưa dùng bị ngắt và trả vị trí sai
const soiLanes = {};
async function soi(op, c) {
  const pic = await createImageBitmap(c), L = (soiLanes[op] ??= { w: new Worker("soi-worker.js"), wait: new Map(), seq: 0 });
  L.w.onmessage ??= ({ data: d }) => { const q = L.wait.get(d.id); L.wait.delete(d.id); d.error ? q?.[1](Error(d.error)) : q?.[0](d.r); };
  L.w.onerror ??= () => { for (const q of L.wait.values()) q[1](Error("Bộ nhận diện trên máy bị dừng")); L.wait.clear(); L.w.terminate(); if (soiLanes[op] === L) delete soiLanes[op]; };
  return new Promise((ok, no) => { L.wait.set(++L.seq, [ok, no]); L.w.postMessage({ id: L.seq, op, pic }, [pic]); });
}
async function faces(im) {
  try {
    let image = limit(im, 2000),
      w = image.width,
      h = image.height,
      list = [];
    let matte;
    try {
      let m = await segment(image, "person");
      matte = ctx(m).getImageData(0, 0, w, h).data;
    } catch {}
    async function scan(input, x, y, mirror = false) {
      for (let item of await soi("face", input)) {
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
    await scan(asCanvas(image), 0, 0);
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
            await scan(tile, x, y);
            let g = ctx(tile);
            g.save();
            g.translate(edge, 0);
            g.scale(-1, 1);
            g.drawImage(image, -x, -y);
            g.restore();
            await scan(tile, x, y, true);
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
  const m = await soi("seg", limit(c, 1200)), arr = m.a, tile = make(m.w, m.h), g = ctx(tile), d = g.createImageData(m.w, m.h), px = new Uint32Array(d.data.buffer);
  let n = 0;
  {
    let ids = {
      skin: [2, 3],
      hair: [1],
      outfit: [4],
      bg: [0],
      person: [1, 2, 3, 4, 5],
      face: [3],
    }[kind];
    const on = new Uint8Array(256); for (const v of ids) on[v] = 1;
    for (let i = 0; i < arr.length; i++) if (on[arr[i]]) { px[i] = 0xff5639ff; n++; }
    if (!n) throw Error("Không tách được vùng này. Hãy thử dùng cọ.");
    g.putImageData(d, 0, 0);
    return scalePic(tile, c.width, c.height);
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
