"use strict";
let custom = {};
function saveSettings() {
  if (location.protocol === "http:")
    fetch("settings", {
      method: "POST",
      body: JSON.stringify({
        custom,
        styles: JSON.parse(localStorage.lumiStyles || "{}"),
      }),
    }).catch(() => msg("Không lưu được thiết lập"));
}
if (location.protocol === "http:")
  fetch("settings")
    .then((r) => r.json())
    .then((o) => {
      custom = o.custom || {};
      localStorage.lumiStyles = JSON.stringify(o.styles || {});
    });
function home() {
  popup(
    "Synhon Studio · Không gian làm việc",
    '<div id="zones" class="grid"></div><button onclick="modal.close();library()">Dự án gần đây</button><button onclick="modal.close();pick.click()">Mở ảnh</button><button onclick="modal.close();generateBox()">Tạo ảnh từ mô tả</button>',
  );
  for (let [i, t] of [
    [3, "I · Chỉnh sửa AI"],
    [13, "II · AI Studio"],
    [14, "III · Studio Pro"],
    [10, "IV · Ảnh cưới"],
  ])
    $("zones").append(
      btn(t, () => {
        modal.close();
        go(i);
      }),
    );
}
function generateBox() {
  if (!$("keyInput").value.trim()) return config.showModal();
  popup(
    "Tạo ảnh · OpenLux",
    '<label>Mô hình tạo ảnh<input id="genModel" value="grok-imagine-image" list="ids"></label><textarea id="genText" placeholder="Mô tả ảnh cần tạo"></textarea><div class="row"><select id="aspect"><option>1:1</option><option>16:9</option><option>9:16</option><option>3:2</option></select><select id="genSize"><option>1k</option><option>2k</option></select><input id="num" type="number" min="1" max="10" value="1" style="width:75px"></div><p>Gửi mô tả tới OpenLux. Mỗi ảnh có thể phát sinh phí.</p><button id="createImages" class="gold">Tạo ảnh</button>',
  );
  $("createImages").onclick = () => {
    let params = {
      model: $("genModel").value,
      prompt: $("genText").value,
      aspect_ratio: $("aspect").value,
      resolution: $("genSize").value,
      n: Math.min(10, Math.max(1, Math.floor(+$("num").value))),
      response_format: "b64_json",
    };
    if (!params.prompt.trim() || busy) return;
    modal.close();
    run(async () => {
      job.hidden = false;
      progressText.textContent = "Tạo " + params.n + " ảnh…";
      controller = new AbortController();
      try {
        let data = await request(
            "images/generations",
            JSON.stringify(params),
            controller.signal,
          ),
          start = photos.length;
        for (let [i, v] of data.entries()) {
          let src = "data:image/png;base64," + v.b64_json;
          await decode(src);
          photos.push(photo("Studio-" + (i + 1) + ".png", src));
        }
        if (photos.length > start) await show(start);
      } finally {
        job.hidden = true;
      }
    });
  };
}
function previewPresets() {
  if (mode !== 1 || !current()) return;
  for (let b of tools.querySelectorAll(".grid button")) {
    let t = presets[b.textContent];
    if (!t) continue;
    let c = make(190, (190 * base.height) / base.width);
    adjust(c, base, t);
    let img = b.querySelector("img") || new Image();
    img.src = c.toDataURL("image/jpeg");
    b.prepend(img);
  }
}
function panel() {
  mainPanel();
  if (typeof galleryPanel === "function") galleryPanel();
  if (typeof engineTools === "function") engineTools();
  if (mode < 3) {
    previewPresets();
    return;
  }
  if (mode === 4) tools.prepend(btn("Tách nền tại máy · PNG", cutPerson));
  if (mode === 12)
    tools.insertAdjacentHTML(
      "afterbegin",
      '<label>Nới mỗi mép<select id="padSize"><option value=".1">10%</option><option value=".25">25%</option><option value=".5">50%</option></select></label>',
    );
  if (mode === 14) {
    $("scenario").hidden = true;
    tools.insertAdjacentHTML(
      "afterbegin",
      "<p>Studio Pro gửi nguyên văn yêu cầu của bạn. Không thêm kịch bản tự động.</p>",
    );
  }
  if (mode === 13 || mode === 14 || mode === 10) {
    for (let [k, t] of Object.entries(custom))
      $("recipes").add(new Option(k, t));
    tools.insertBefore(
      btn("Lưu yêu cầu thành preset", () => {
        let k = prompt("Tên preset");
        if (k && prompts[mode]) {
          custom[k] = prompts[mode];
          saveSettings();
          panel();
        }
      }),
      $("promptText").nextSibling,
    );
  }
  if (mode === 5) tools.prepend(btn("Ghép mặt thủ công", manualFace));
  if (mode === 5)
    tools.prepend(
      btn("Ghép lại mặt gốc trên máy", () =>
        operate("Mặt gốc", async (c, p) => {
          if (await restore(c, p)) return c;
          throw Error("Không khớp được khuôn mặt");
        }),
      ),
    );
}
for (let [name, icon, opts] of [
  [
    "Mở rộng",
    "⤢",
    ["Mở rộng cảnh vào bốn viền xám, nối tự nhiên ánh sáng và vật liệu."],
  ],
  [
    "AI Studio",
    "Ⅱ",
    [
      "Thay nền bằng bãi biển sáng, cân màu và bóng đổ.",
      "Chỉnh chân dung trang bìa với ánh sáng mềm.",
      "Tạo góc studio cưới hoa trắng và voan mỏng.",
    ],
  ],
  ["Studio Pro", "Ⅲ", ["Giữ nguyên chủ thể, chỉnh theo ảnh tham khảo."]],
]) {
  let i = modes.length;
  modes.push(name);
  icons.push(icon);
  prompts.push(opts[0]);
  examples[i] = opts;
  let b = btn(name, () => go(i));
  b.innerHTML = "<b>" + icon + "</b>" + name;
  nav.append(b);
}
nav.append(btn("＋ Tạo ảnh", generateBox));
panel();

async function manualFace() {
  if (!check()) return;
  let p = current(),
    a = await decode(p.layers[0].src),
    b = await full(p);
  popup(
    "Ghép thủ công từ ảnh gốc",
    '<p>Trên mỗi ảnh, lần lượt bấm vào mắt bên trái và mắt bên phải theo góc nhìn của bạn. Với mặt nghiêng, chọn cùng hai điểm mốc tương ứng.</p><label>Gốc</label><canvas id="pointA"></canvas><label>Lớp hiện tại</label><canvas id="pointB"></canvas><button id="resetPoints">Chọn lại</button><button id="pasteFace" class="gold" disabled>Ghép thành lớp mới</button>',
  );
  let coords = [[], []];
  for (let [i, pic] of [a, b].entries()) {
    let c = i ? $("pointB") : $("pointA");
    c.style.maxHeight = "none";
    c.style.cursor = "crosshair";
    c.width = pic.width;
    c.height = pic.height;
    let g = ctx(c);
    g.drawImage(pic, 0, 0);
    c.onclick = (e) => {
      let pts = coords[i];
      if (pts.length === 2) {
        pts.length = 0;
        g.drawImage(pic, 0, 0);
      }
      let xy = [
        (e.offsetX * c.width) / c.clientWidth,
        (e.offsetY * c.height) / c.clientHeight,
      ];
      pts.push(xy);
      g.fillStyle = "#ffbc37";
      g.beginPath();
      g.arc(...xy, (3 * c.width) / c.clientWidth, 0, 7);
      g.fill();
      $("pasteFace").disabled = coords.some((p) => p.length !== 2);
    };
  }
  $("resetPoints").onclick = () => {
    modal.close();
    manualFace();
  };
  $("pasteFace").onclick = () => {
    let [s, t] = coords.map(([[x, y], [u, v]]) => [
      (x + u) / 2,
      (y + v) / 2,
      Math.atan2(v - y, u - x),
      Math.hypot(u - x, v - y),
    ]);
    if (Math.min(s[3], t[3]) < 2) return alert("Hai điểm quá gần nhau");
    let c = make(b.width, b.height),
      g = ctx(c);
    g.translate(t[0], t[1]);
    g.rotate(t[2]);
    g.filter = "blur(" + t[3] * 0.14 + "px)";
    g.beginPath();
    g.ellipse(0, t[3] * 0.27, t[3] * 0.99, t[3] * 1.26, 0, 0, 7);
    g.fill();
    g.filter = "none";
    g.globalCompositeOperation = "source-in";
    g.rotate(-s[2]);
    g.scale(t[3] / s[3], t[3] / s[3]);
    g.drawImage(a, -s[0], -s[1]);
    ctx(b).drawImage(c, 0, 0);
    result(p, "Ghép mặt thủ công", b);
    modal.close();
    show(index);
  };
}
