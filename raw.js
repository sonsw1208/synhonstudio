"use strict";
// Đọc ảnh RAW bằng LibRaw, chạy nền trong worker nên giao diện không đứng. Bộ giải mã nằm ở thư mục raw/
async function readRaw(f) {
  const { default: LibRaw } = await import("./raw/index.js"), set = { useCameraWb: true, outputBps: 16, outputColor: 1 };
  const open = async (more) => { const r = new LibRaw(); try { await r.open(new Uint8Array(await f.arrayBuffer()), { ...set, ...more }); return r; } catch (e) { r.dispose(); throw e; } };
  let raw, pix;
  try {
    // Tắt tự tăng sáng để giữ vùng sáng, độ sáng lấy theo ảnh xem trước của máy
    raw = await open({ noAutoBright: true });
    let t = null; try { t = await raw.thumbnailData(); } catch {}
    const thumb = t?.data?.length > 5000 && t.data[0] === 0xff && t.data[1] === 0xd8 ? t.data : null;
    if (!thumb) { raw.dispose(); raw = await open({}); }
    const a = await raw.imageData();
    raw.dispose(); raw = null;
    if (!a?.data?.length || a.bits !== 16 || a.data.length < a.width * a.height * a.colors) throw Error("dữ liệu ảnh thiếu");
    pix = new Worker("raw/pixel.js");
    return await new Promise((ok, no) => {
      pix.onmessage = ({ data: d }) => (d.src ? ok(d.src) : no(Error(d.error)));
      pix.onerror = (e) => no(Error(e.message || "không đổi được điểm ảnh"));
      pix.postMessage({ a, thumb }, [a.data.buffer]);
    });
  } catch (e) {
    console.error(f.name, e); throw Error("Chưa giải mã được RAW này: " + e.message);
  } finally { raw?.dispose(); pix?.terminate(); }
}
