"use strict";
// Khung chung của thư viện phong cách. Phần thêm, sửa, xóa nằm ở chandung.js
const collection = [];
const libraryDialog = document.createElement("dialog");
libraryDialog.id = "lookBook";
document.body.append(libraryDialog);
const lookCategories = ["Tất cả", ...new Set(collection.map((a) => a.cat))];
let activeLook = null,
  chosenCategory = "Tất cả",
  lookFilter = "",
  lookStrength = 0.72;
function drawFit(g, im, w, h) {
  let k = Math.min(w / im.width, h / im.height);
  g.drawImage(
    im,
    (w - im.width * k) / 2,
    (h - im.height * k) / 2,
    im.width * k,
    im.height * k,
  );
}
function fitImage(im, w, h) {
  let c = make(w, h);
  drawFit(ctx(c), im, c.width, c.height);
  return c;
}
function cleanStr(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
}
async function readLook(t) {
  let r = await fetch(t.url);
  if (!r.ok) throw Error("Không đọc được ảnh mẫu");
  return new File([await r.blob()], t.title + " · " + t.id + ".jpg", {
    type: "image/jpeg",
  });
}
function gradeLook(c, statsRef, mix) {
  let a = stats(c),
    g = ctx(c),
    im = g.getImageData(0, 0, c.width, c.height),
    d = im.data;
  let scale = a.map((v, i) =>
    Math.max(0.55, Math.min(1.8, statsRef[i][1] / v[1])),
  );
  for (let i = 0; i < d.length; i += 4)
    for (let k = 0; k < 3; k++) {
      let value = d[i + k],
        mapped = (value - a[k][0]) * scale[k] + statsRef[k][0];
      d[i + k] += mix * (mapped - value);
    }
  g.putImageData(im, 0, 0);
  return c;
}
async function previewLook() {
  if (!current())
    return ($("lookMessage").textContent = "Hãy mở ảnh trước khi xem thử màu.");
  let t = activeLook,
    ref = await decode(t.url);
  if (t !== activeLook) return;
  let v = $("lookView");
  v.dataset.preview = "1";
  v.src = gradeLook(
    scalePic(limit(out, 1100)),
    stats(ref),
    lookStrength,
  ).toDataURL("image/jpeg", 0.93);
  if ($("lookPreview")) $("lookPreview").textContent = "Xem mẫu";
}
async function applyLook(batch) {
  if (!current())
    return ($("lookMessage").textContent = "Hãy mở ảnh trước khi áp màu.");
  let a = activeLook,
    s = stats(await decode(a.url)),
    k = lookStrength;
  if (batch && !confirm("Áp màu lên " + targets().length + " ảnh?")) return;
  libraryDialog.close();
  operate(
    a.title + " · " + Math.round(k * 100) + "%",
    (c) => gradeLook(c, s, k),
    batch,
  );
}
function refThumbs() {
  if (!$("refText")) return;
  for (let group of [refs, styleRefs, syncRefs])
    for (let f of group) {
      let b = btn("×", () => {
          group.splice(group.indexOf(f), 1);
          refInfo();
        }),
        im = new Image(),
        url = URL.createObjectURL(f);
      im.onload = im.onerror = () => URL.revokeObjectURL(url);
      im.src = url;
      im.alt = f.name;
      b.className = "sampleItem";
      b.title = "Bỏ " + f.name;
      b.prepend(im);
      $("refText").append(b);
    }
}
