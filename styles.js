"use strict";
const collection = [];
function styleGroup(cat, items) {
  for (let entry of items.split("|")) {
    let [id, ...words] = entry.split(" ");
    collection.push({
      id,
      cat,
      title: words.join(" "),
      url: "looks/" + id + ".jpg",
    });
  }
}
styleGroup(
  "Ảnh cưới",
  "001 Vườn xanh|033 Khung hình tạp chí|034 Nắng trên biển|035 Sóng bạc đầu|036 Cưới ngoài trời|d003 Hoàng hôn mật ong|d004 Chiều hồng|d005 Giờ xanh|d006 Nắng vàng|w002 Studio kem",
);
styleGroup(
  "Trong trẻo",
  "001b Đồng cỏ xanh|010 Phố mùa hạ|016 Đảo trắng|018 Dã ngoại|020 Bờ cát|023 Công viên|024 Phố cảng|028 Hẻm trắng|030 Tuyết xanh|d021 Xanh đại dương",
);
styleGroup(
  "Phim",
  "002 Cận cảnh mộc|005 Cam và đen|011 Ga tàu|013 Bếp xưa|014 Vườn Nhật|015 Đường vắng|019 Đá đỏ|027 Sa mạc|029 Quán nhỏ|032 Chuyển động phố|d010 Phố vàng|d012 Dòng kênh|d015 Chiều hè|d020 Chuyến bay",
);
styleGroup(
  "Điện ảnh",
  "003 Chân dung tối|004 Ngược nắng|007 Rừng thu|009 Gió lạnh|021 Hổ phách|022 Mưa đêm|025 Phố cổ|026 Đèn trong sương|031 Hành lang|d002 Ánh cửa sổ|d008 Bình minh|d013 Đêm thành thị|d014 Xanh rêu|d017 Chạng vạng|d022 Phố neon|d023 Nắng cuối ngày",
);
styleGroup("Tranh vẽ", "017 Màu nước|d001 Gia đình minh họa");
styleGroup(
  "Đặc biệt",
  "006 Bóng đen trắng|008 Giấc mơ trên mây|012 Sương đơn sắc|d009 Thời trang ngoài trời|d011 Chân dung flash|d016 Đơn sắc đường phố|d018 Phông đỏ|d019 Hè rực rỡ",
);
styleGroup(
  "Hiệu ứng",
  "e001 Gió ngoài đồng|e002 Khung hoa|e003 Chuyển động mềm|e004 Tuyết rơi|e005 Mờ quanh chủ thể|e006 Vệt đèn|e007 Chân dung nét|e008 Chân dung dịu",
);
styleGroup(
  "Váy cưới",
  "d007 Trễ vai xòe|pv001 Dáng chữ A|pv002 Dáng công chúa|pv003 Xòe rủ|pv004 Đuôi cá",
);
styleGroup(
  "Voan",
  "vl001 Voan dài viền ren|vl002 Voan ngắn nhiều lớp|vl003 Voan lửng|vl004 Voan bay|vl005 Voan hoa|vl006 Voan thêu nổi|vl007 Voan dài rủ",
);
styleGroup(
  "Tóc",
  "h01 Tết lệch|h02 Búi cao|h03 Sóng dài|h04 Tết mềm|h05 Xõa tự nhiên|h06 Búi gọn|h07 Búi thấp cô dâu|h08 Vương miện và voan|h09 Búi cao cá tính|h10 Thẳng mượt|h11 Rẽ ngôi cài hoa",
);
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
function initialCat() {
  return (
    {
      1: "Trong trẻo",
      2: "Hiệu ứng",
      5: "Tóc",
      6: "Váy cưới",
      10: "Ảnh cưới",
      11: "Hiệu ứng",
    }[mode] || "Tất cả"
  );
}
function galleryPanel() {
  if (!tools || tools.querySelector(".lookShelf")) return;
  if (![1, 2, 3, 4, 5, 6, 8, 10, 11, 13, 14].includes(mode)) return;
  let group = document.createElement("div");
  group.className = "lookShelf";
  let title = btn("Ảnh mẫu · Xem tất cả ↗", () => openLooks(initialCat()));
  group.append(title);
  let row = document.createElement("div");
  row.className = "lookRail";
  let cat = initialCat();
  let examples =
    cat === "Tất cả"
      ? lookCategories.slice(1).map((k) => collection.find((t) => t.cat === k))
      : collection.filter((t) => t.cat === cat);
  for (let a of examples) {
    let b = btn("", () => openLooks(cat, a)),
      im = new Image();
    im.src = a.url;
    im.alt = a.title;
    b.title = a.title;
    b.append(im);
    row.append(b);
  }
  group.append(row);
  if (mode === 6) group.append(btn("Xem mẫu voan", () => openLooks("Voan")));
  tools.prepend(group);
}
function cleanStr(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
}
function openLooks(cat = "Tất cả", a = null) {
  if (busy) return msg("Chờ xử lý xong để đổi mẫu");
  chosenCategory = cat;
  lookFilter = "";
  activeLook = a || collection.find((t) => cat === "Tất cả" || t.cat === cat);
  libraryDialog.innerHTML =
    '<div class="bookTop"><h2>Thư viện ảnh mẫu</h2><input id="lookSearch" placeholder="Tìm mẫu…"><button onclick="libraryDialog.close()">Đóng ×</button></div><div id="lookCats"></div><div class="bookBody"><div id="lookCards"></div><div id="lookDetail"><img id="lookView" alt="Ảnh mẫu"><div id="lookTitle"></div><div id="lookNote"></div><div class="row"><button id="lookZoom">Xem lớn</button><button class="gold" id="lookAI">Dùng mẫu với AI</button></div><label id="mixText">Mức phối màu <output id="amount"></output><input type="range" min="0" max="100" id="mixLook"></label><div class="row"><button id="lookPreview">Xem thử màu</button><button id="oneLook">Áp màu</button><button id="manyLooks">Áp cả bộ</button></div><p id="lookMessage"></p></div></div>';
  $("lookSearch").oninput = (e) => {
    lookFilter = e.target.value;
    renderLooks();
  };
  $("mixLook").value = Math.round(lookStrength * 100);
  $("mixLook").oninput = (e) => {
    lookStrength = +e.target.value / 100;
    $("amount").value = e.target.value + "%";
    if ($("lookView").dataset.preview) previewLook();
  };
  $("amount").value = $("mixLook").value + "%";
  $("lookZoom").onclick = () => libraryDialog.classList.toggle("zoomed");
  $("lookView").onclick = $("lookZoom").onclick;
  $("oneLook").onclick = () => applyLook(false);
  $("manyLooks").onclick = () => applyLook(true);
  $("lookAI").onclick = useLook;
  $("lookPreview").onclick = () => {
    if ($("lookView").dataset.preview) selectLook(activeLook);
    else previewLook();
  };
  libraryDialog.classList.remove("zoomed");
  renderLooks();
  libraryDialog.showModal();
}
function renderLooks() {
  $("lookCats").replaceChildren();
  for (let cat of lookCategories)
    $("lookCats").append(
      btn(
        cat,
        () => {
          chosenCategory = cat;
          $("lookCards").scrollTop = 0;
          renderLooks();
        },
        cat === chosenCategory,
      ),
    );
  let items = collection.filter(
    (t) =>
      (chosenCategory === "Tất cả" || chosenCategory === t.cat) &&
      cleanStr(t.title + " " + t.cat + " " + t.id).includes(
        cleanStr(lookFilter),
      ),
  );
  $("lookCards").replaceChildren();
  $("lookDetail").hidden = !items.length;
  if (!items.length) {
    $("lookCards").textContent = "Không tìm thấy ảnh phù hợp";
    return;
  }
  for (let a of items) {
    let b = btn("", () => selectLook(a)),
      im = new Image();
    b.dataset.key = a.id;
    im.loading = "lazy";
    im.src = a.url;
    im.alt = a.title;
    b.append(im, document.createTextNode(a.title));
    $("lookCards").append(b);
  }
  selectLook(items.includes(activeLook) ? activeLook : items[0]);
}
function selectLook(a) {
  activeLook = a;
  let v = $("lookView");
  v.src = a.url;
  delete v.dataset.preview;
  $("lookPreview").textContent = "Xem thử màu";
  $("lookTitle").textContent = a.title;
  $("lookNote").textContent = a.cat + " · " + a.id;
  $("lookMessage").textContent =
    "";
  for (let b of $("lookCards").children)
    b.classList.toggle("active", b.dataset.key === a.id);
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
  $("lookPreview").textContent = "Xem mẫu";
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
async function useLook() {
  let a = activeLook;
  try {
    let file = await readLook(a);
    let configMap = {
      Tóc: [
        5,
        "Chỉ thay kiểu tóc theo ảnh mẫu. Giữ nguyên gương mặt và trang phục.",
      ],
      "Váy cưới": [
        6,
        "Chỉ thay phom và chất liệu váy theo ảnh mẫu. Giữ nguyên khuôn mặt, dáng, nền và ánh sáng.",
      ],
      Voan: [6, "Thêm voan theo ảnh mẫu. Giữ nguyên váy và khuôn mặt."],
      "Hiệu ứng": [
        11,
        "Áp hiệu ứng thị giác theo mẫu, giữ nguyên người và bối cảnh.",
      ],
      "Tranh vẽ": [
        8,
        "Minh họa ảnh chính theo chất liệu và nét vẽ của ảnh mẫu.",
      ],
    };
    let [dest, caption] = configMap[a.cat] || [
      a.cat === "Ảnh cưới" ? 10 : 3,
      "Áp màu, tương phản và ánh sáng của ảnh mẫu. Giữ nguyên danh tính, bố cục và nội dung ảnh chính.",
    ];
    let target = configMap[a.cat] ? refs : styleRefs;
    if (mode !== dest && mode !== 14 && mode !== 13) {
      if (
        refs.length + styleRefs.length + syncRefs.length &&
        !confirm("Đổi công cụ và thay các ảnh tham chiếu hiện tại?")
      )
        return;
      go(dest);
      target = configMap[a.cat] ? refs : styleRefs;
    }
    if (target.length >= 3) {
      if (!confirm("Đã chọn 3 mẫu. Thay mẫu cuối?")) return;
      target.pop();
    }
    target.push(file);
    if (mode !== 14) {
      prompts[mode] =
        caption + " Không sao chép chữ, logo hoặc người trong ảnh mẫu.";
      $("promptText").value = prompts[mode];
    }
    refInfo();
    libraryDialog.close();
    msg("Đã gắn mẫu " + a.title + " · Xem yêu cầu trước khi chạy");
  } catch (e) {
    $("lookMessage").textContent = e.message;
  }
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
galleryPanel();
