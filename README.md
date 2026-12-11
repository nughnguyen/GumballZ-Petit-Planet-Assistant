<div align="center">

<img src="resource/icon.png" alt="GumballZ Petit Planet Assistant" width="220" height="220" />

# GumballZ Petit Planet Assistant

**Tiếng Việt** · [English](README.en.md)

Trợ lý tự động hóa cho game *Petit Planet* trên Windows — nhận thưởng hằng ngày, tìm đường 3D, câu cá, nấu ăn, trợ lý thường trú và sổ tay lập kế hoạch, giao diện tiếng Việt mặc định.

Tác giả: **Nguyễn Quốc Hưng (GumballZ)**

[![GitHub](https://img.shields.io/badge/GitHub-nughnguyen%2FGumballZ--Petit--Planet--Assistant-2f7d57)](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-237483)](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases)
[![License](https://img.shields.io/badge/license-AGPL--3.0-54665e)](LICENSE)

[Tải bản mới nhất](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases) · [Tài liệu tiếng Việt](docs/vi/README.md) · [Hướng dẫn sử dụng](docs/vi/manual/README.md) · [Bắt đầu nhanh](docs/vi/manual/quick-start.md) · [Nhật ký thay đổi](CHANGELOG.md)

</div>

## Giới thiệu

**GumballZ Petit Planet Assistant** chạy hoàn toàn trên máy của bạn: chụp cửa sổ game, nhận diện hình ảnh/OCR cục bộ và giả lập chuột/bàn phím. Ứng dụng không sửa file game, không đọc/ghi bộ nhớ tiến trình.

- Giao diện mặc định **tiếng Việt**, có thêm **English** (Cài đặt → Giao diện → Ngôn ngữ). Không còn ngôn ngữ giao diện khác.
- Giao diện neo-brutalism/bento với thanh bên điều hướng, dễ nhìn, thao tác nhanh.
- Có mục **Ủng hộ tác giả** ngay trong ứng dụng (thanh bên và Cài đặt).

> [!IMPORTANT]
> Mẫu nhận diện hình ảnh và OCR hiện khớp giao diện game tiếng Trung. Nếu bạn chơi client game tiếng Việt hoặc tiếng Anh, một số nhiệm vụ dựa nhiều vào chữ trên màn hình có thể nhận diện sai — hãy kiểm chứng từng nhiệm vụ trên máy thật và theo dõi vài lượt đầu trước khi để chạy tự động dài.

## Tính năng

- **Nhận thưởng hằng ngày (daily)**: hộp thư, Trung tâm sự kiện, Sổ chân Loomi, Bách khoa, giao lưu Chợ Ngân Hà, đổi mã quà tặng; hỗ trợ tự mở/đóng game, chạy nền cho nhiệm vụ chỉ thao tác giao diện và hẹn giờ.
- **Tìm đường 3D tự động**: bám cột mốc trên bản đồ để chạy, tăng tốc, nhảy qua vật cản thấp, leo cầu thang bến tàu; đi tới Chợ Ngân Hà hoặc tới thẳng một người hàng xóm chỉ định.
- **Câu cá tự động**: ba chế độ — tuần tra bờ biển, vòng cầu Chợ Ngân Hà, câu tại điểm; lọc cá thường/cá viền vàng, thống kê cá rực rỡ, chống đứt dây và tự ăn khi thể lực về 0.
- **Nấu ăn tự động**: nấu liên tục tại bếp theo công thức đã chọn, giới hạn khoảng phẩm chất nguyên liệu, dừng an toàn khi xuất hiện hộp xác nhận phẩm chất cao.
- **Trợ lý thường trú (12 mục)**: hỗ trợ khi bạn tự chơi — tự hội thoại, tự nhặt đồ, tự giật cần câu, tự ăn, tự chạy nhanh... bật/tắt bằng phím tắt toàn cục (mặc định `F9`).
- **Sổ tay & bàn làm việc offline**: cây trồng & phân bón, lai hoa, 165 công thức nấu ăn, người hàng xóm, sinh vật và đảo Biển Sao — tra cứu, tính toán và theo dõi tiến độ sưu tầm không cần vào game.
- **Hỗ trợ màn hình HDR** của Windows (ánh xạ tông màu WGC), cấu hình 16:9 cửa sổ / 16:10 toàn màn hình, máy chủ web cục bộ và kết nối MCP cho công cụ AI của riêng bạn.

Chi tiết từng tính năng: [Hướng dẫn sử dụng](docs/vi/manual/README.md) (trang chi tiết có bản tóm tắt tiếng Việt và bản đầy đủ tiếng Anh).

## Cài đặt cho người dùng

1. Vào [GitHub Releases](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/releases) tải **bản đầy đủ Windows x64** (file `.zip` bản full).
2. Giải nén toàn bộ vào thư mục riêng có quyền ghi, ví dụ `D:\Apps\GumballZPetit\`. Không dùng file `*-from-v*.patch.zip` để cài mới.
3. Mở ứng dụng, cài thư viện Visual C++ nếu được nhắc, kiểm tra cấu hình màn hình khớp game rồi chọn preset và bấm **Bắt đầu**.

Hướng dẫn đầy đủ: [Bắt đầu nhanh & cài đặt](docs/vi/manual/quick-start.md).

## Chạy thử / build từ mã nguồn (Windows)

Yêu cầu: **Node 24.13** + **pnpm**, **Rust** (theo `rust-toolchain.toml`), **Visual Studio 2022** với workload C++ (Desktop development with C++), và **uv**.

```powershell
# 1) Môi trường Python cho Agent
uv sync

# 2) Chạy thử giao diện desktop (Tauri dev)
cd client
pnpm install
pnpm dev:app
```

Đóng gói bản phát hành:

```powershell
scripts/build.ps1 -Action Package
```

Chi tiết build, các hành động của `build.ps1` và đồng bộ client: [Build & đóng gói tại máy](docs/vi/develop/build.md) / [Build & Packaging](docs/en-us/develop/build.md).

## Ủng hộ tác giả

Công cụ hoàn toàn miễn phí. Nếu nó giúp ích cho bạn, hãy ủng hộ tác giả **Nguyễn Quốc Hưng (GumballZ)** để mình có thêm động lực duy trì và phát triển:

<img src="https://img.vietqr.io/image/OCB-0388205003-compact2.png?accountName=NGUYEN%20QUOC%20HUNG&addInfo=Ung%20Ho%20GumballZ" alt="Mã QR VietQR ủng hộ GumballZ" width="260" />

- **VietQR / chuyển khoản**: ngân hàng **OCB**, số tài khoản **0388205003**, chủ tài khoản **NGUYEN QUOC HUNG**, nội dung: `Ung Ho GumballZ`
- **Zalo**: [zalo.me/0388205003](https://zalo.me/0388205003)
- **Trang ủng hộ**: [zypage.com/gumballz](https://zypage.com/gumballz)
- **GitHub**: [github.com/nughnguyen/GumballZ-Petit-Planet-Assistant](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant)
- **Discord**: sắp cập nhật

Cảm ơn bạn rất nhiều!

## Lưu ý

- Đây là dự án không chính thức, không liên kết với nhà phát triển *Petit Planet*. Tự động hóa của bên thứ ba có thể trái điều khoản dịch vụ của game — hãy tự cân nhắc rủi ro trước khi dùng.
- Báo lỗi: gửi kèm gói log xuất từ **Cài đặt → Gỡ lỗi** (nhớ che UID trong game) qua [GitHub Issues](https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant/issues) hoặc [Zalo](https://zalo.me/0388205003).

## Nguồn gốc & giấy phép

Dự án này phát triển từ **MaaPetit** của **architect9331** (bản rebrand tiếng Việt của GumballZ). Toàn bộ mã nguồn phát hành theo giấy phép **GNU Affero General Public License v3.0 (AGPL-3.0)** — xem [LICENSE](LICENSE). Thông báo giấy phép của các thành phần bên thứ ba: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) và thư mục `licenses/`.
