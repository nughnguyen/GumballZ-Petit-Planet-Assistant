# Bắt đầu nhanh & cài đặt

**Tiếng Việt** · [English](../../en-us/manual/quick-start.md) · [Trung tâm tài liệu](../README.md)

Trang này hướng dẫn giải nén bản đóng gói, kiểm tra màn hình/quyền và chạy nhiệm vụ đầu tiên trên Windows.

## Yêu cầu hệ thống

| Yêu cầu | Chi tiết |
| --- | --- |
| **Hệ điều hành** | Windows 10 hoặc Windows 11 (64-bit / x64) |
| **Thư viện hệ thống** | [Microsoft Visual C++ Redistributable (x64, v14)](https://aka.ms/vc14/vc_redist.x64.exe) bản mới nhất. Ứng dụng tự phát hiện thư viện thiếu/cũ khi khởi động và hiện nút cài bản chính thức |
| **Client game** | *Petit Planet* bản PC. Ứng dụng nhận diện cả tiêu đề cửa sổ bản quốc tế `Petit Planet` lẫn bản Trung Quốc, nhưng mẫu OCR/giao diện tích hợp sẵn hiện khớp **chữ tiếng Trung trong game** |
| **Màn hình & HDR** | **16:9 cửa sổ** (mặc định; khuyến nghị `1920x1080` hoặc `1280x720`) hoặc **16:10 toàn màn hình** (ví dụ `2560x1600`). Màn hình HDR của Windows được hỗ trợ sẵn qua ánh xạ tông màu WGC FP16. Hãy tắt bộ lọc GPU của bên thứ ba (NVIDIA Game Filter, ReShade) và overlay màn hình |
| **Quyền** | Nếu *Petit Planet* chạy quyền quản trị (Administrator), hãy chạy ứng dụng cũng bằng quyền quản trị để Windows cho phép giả lập chuột/bàn phím |

> [!IMPORTANT]
> Giao diện ứng dụng mặc định tiếng Việt, có thêm English. Nhưng vì OCR khớp giao diện game tiếng Trung, nếu bạn chơi client tiếng Việt/Anh hãy thử từng nhiệm vụ trên máy thật và theo dõi vài lượt đầu trước khi để chạy tự động dài.

## Tải & giải nén

1. Vào [GitHub Releases](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases) tải **bản đầy đủ Windows x64** (file `.zip` bản full, không phải bản vá).
2. Giải nén toàn bộ vào một thư mục riêng có quyền ghi bình thường, ví dụ `D:\Apps\GumballZPetit\`.

> [!WARNING]
> Không dùng file `*-from-v*.patch.zip` để cài mới: đó là bản vá tăng dần cho trình cập nhật tích hợp sẵn, thiếu framework gốc và Python đóng gói kèm. Cũng tránh chạy ứng dụng ngay trong trình xem zip, ở thư mục gốc ổ đĩa (`C:\`, `D:\`) hoặc trong `C:\Program Files\`.

## Danh sách kiểm tra lần chạy đầu

1. Mở ứng dụng. Nếu Windows báo thiếu/cũ thư viện Visual C++, hoàn tất bước cài theo hướng dẫn rồi khởi động lại nếu được yêu cầu.
2. Đọc thông báo lần chạy đầu (tuyên bố miễn phí & mã nguồn mở, lưu ý sử dụng) rồi bấm tiếp để vào cửa sổ chính. Giao diện mặc định là tiếng Việt; muốn đổi sang English vào **Cài đặt → Giao diện → Ngôn ngữ**.
3. Vào **Cài đặt → Cài đặt nhiệm vụ → Hành vi chạy** kiểm tra **Cấu hình màn hình game** khớp với game của bạn (`16:9 cửa sổ` mặc định hoặc `16:10 toàn màn hình`).
4. Nếu bạn đã đổi phím tắt trong game, đồng bộ lại ở **Cài đặt → Cài đặt nhiệm vụ → Phím game & hỗ trợ hội thoại** (phím điện thoại, bản đồ, ba lô, tương tác, tiến hội thoại).
5. Vào một màn hình tương tác được trong *Petit Planet* (đừng thu nhỏ xuống thanh tác vụ), chọn tab preset như **Nhận thưởng hằng ngày**, tích các nhiệm vụ muốn chạy rồi bấm **Bắt đầu** (hoặc phím `F10`).

![Hộp thoại thông báo lần chạy đầu](../../images/first-run-notice.png)

## Chạy thử từ mã nguồn (nhà phát triển)

Cần Node 24.13 + pnpm, Rust (theo `rust-toolchain.toml`), Visual Studio 2022 với workload C++ và `uv`. Tóm tắt:

```powershell
uv sync
cd client
pnpm install
pnpm dev:app
```

Đóng gói bản phát hành: `scripts/build.ps1 -Action Package`. Chi tiết xem [Build & đóng gói tại máy](../develop/build.md) (bản chi tiết tiếng Anh: [Build & Packaging](../../en-us/develop/build.md)).

> [!NOTE]
> GumballZ Petit Planet Assistant là dự án mã nguồn mở không chính thức, không liên kết với nhà phát triển game. Ứng dụng chỉ chụp cửa sổ và giả lập chuột/bàn phím, không sửa file game hay đọc/ghi bộ nhớ. Tự động hóa của bên thứ ba vẫn có thể trái điều khoản dịch vụ của game; hãy tự cân nhắc rủi ro trước khi dùng.
