# Synhon Studio

App chỉnh ảnh cưới chạy trên Windows: một máy chủ Node cục bộ (`server.cjs`) mở giao diện bằng Microsoft Edge.

## Mở trên máy khác

1. Cài [Git](https://git-scm.com) và [Node.js LTS](https://nodejs.org).
2. `git clone https://github.com/sonsw1208/synhonstudio.git "Synhon Studio"`
3. Bấm đúp `Chay thu.bat`. Lần đầu sẽ tự cài thư viện.
4. Trong app: Cài đặt > dán khóa Google AI Studio, OpenLux hoặc APIVN > Kết nối. Khóa không được ghi ra máy.

Sửa xong chạy `Day len GitHub.bat`. Sang máy khác chạy `Lay ban moi.bat` để lấy bản mới.

Sửa tệp nào thì đóng app rồi mở lại để thấy thay đổi. Không có bước build.

## Phần không nằm trong repo

| Thư mục | Dùng cho | Lấy ở đâu |
|---|---|---|
| `Lumi Studio 3/models/*.onnx` | Bấm chọn vật, tách nền, phóng nét | Chép từ máy cũ |
| `Lumi Studio 3/Advanced` (khoảng 30 GB) | SAM 3.1, SeedVR2 | Chép từ máy cũ |
| `Kho model` | ViTMatte, SeedVR2 bản nhẹ | Tải trong app: Sửa > Trên máy > Kho model |
| `Du an`, `Concept`, `Qua dem` | Ảnh khách và dữ liệu riêng | Tự chép nếu cần, không đưa lên GitHub |
| `Mau rieng` | Ảnh mẫu tự thêm | Repo có sẵn vài phong cách, ảnh thêm sau không tự lên GitHub |

Đặt thư mục `Lumi Studio 3` nằm cạnh thư mục này (`paths.cjs` tự tìm). Thiếu các thư mục trên thì phần AI trực tuyến, chỉnh màu và nhận diện mặt vẫn chạy.

## Bản đồ mã nguồn

Các tệp giao diện là script thường, nạp theo thứ tự trong `index.html`, dùng chung biến toàn cục. Tệp nạp sau ghi đè hàm của tệp trước bằng `window.ten = ...`.

| Tệp | Việc |
|---|---|
| `server.cjs`, `paths.cjs` | Máy chủ cục bộ, cầu nối Google, OpenLux và APIVN, tự lưu. Tệp giao diện mới phải thêm vào danh sách `assets` |
| `synhon.js`, `synhon.css`, `icons.js` | Bố cục, dock trái, thẻ tính năng |
| `google.js` | Chọn model, giá tiền, chạy qua đêm |
| `queue.js`, `keep.js` | Hàng chờ, quy trình chỉnh ảnh AI, ghép mặt và chi tiết gốc |
| `khung.js` | Giữ cỡ cảnh: dặn AI, bù tỉ lệ khung và căn ảnh AI theo ảnh gốc |
| `mau.js` | Màu AI: các gu, màu phông, hiệu ứng, giữ nét gốc |
| `grade.js`, `fx-worker.js` | Bảng chỉnh tay và lõi tính màu |
| `may.js`, `kho.cjs`, `engine.cjs`, `inference.cjs` | Công cụ trên máy, tải model |
| `advanced.cjs`, `sam-mo-ta.py` | SeedVR2, SAM 3.1 (cần card NVIDIA) |
| `styles.js`, `chandung.js` | Kho phong cách: thêm, sửa, nhân bản, xóa, dùng mẫu |
| `phim.js` | Phím tắt kiểu Lightroom |
| `panel4.js`, `plus4.js`, `set4.js`, `extras.js`, `script4.js` | Bảng công cụ, concept, lọc ảnh, kịch bản |

`node server.cjs --test` in ra địa chỉ để mở bằng trình duyệt bất kỳ, không tự mở Edge.
Các tệp `*-LICENSE.txt` là giấy phép của thư viện đi kèm.
