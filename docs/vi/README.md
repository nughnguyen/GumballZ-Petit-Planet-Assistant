# Tài liệu GumballZ Petit Planet Assistant

**Tiếng Việt** (mặc định) · [English](../en-us/README.md) · [Trang chủ repo](../../README.md) · [Nhật ký thay đổi](../../CHANGELOG.md)

Đây là thư mục tài liệu tiếng Việt của **GumballZ Petit Planet Assistant** — trợ lý tự động hóa cho game *Petit Planet* trên Windows, tác giả **Nguyễn Quốc Hưng (GumballZ)**. Giao diện ứng dụng mặc định tiếng Việt, có thêm English; tài liệu cũng theo thứ tự đó: tiếng Việt là bản chính, [bản tiếng Anh](../en-us/README.md) là bản đối chiếu chi tiết.

![Giao diện chính GumballZ Petit Planet Assistant](../images/overview-light.png)

> [!IMPORTANT]
> Mẫu nhận diện hình ảnh và OCR hiện khớp giao diện game tiếng Trung. Nếu bạn chơi client game tiếng Việt hoặc tiếng Anh, một số nhiệm vụ có thể nhận diện sai — cần kiểm chứng trên máy thật trước khi để chạy tự động dài.

## Hướng dẫn sử dụng

- [Tổng quan & giao diện chính](manual/README.md): bố cục cửa sổ, các tab preset và lối vào nhanh.
- [Bắt đầu nhanh & cài đặt](manual/quick-start.md): yêu cầu hệ thống, giải nén bản đầy đủ, thư viện Visual C++ và danh sách kiểm tra lần chạy đầu.
- [Kết nối, màn hình & HDR](manual/connection.md): gắn cửa sổ game, cấu hình 16:9 / 16:10, HDR WGC, hành vi mất tiêu điểm và quyền quản trị.
- [Tính năng & hàng đợi nhiệm vụ](manual/features/README.md): preset có sẵn, thao tác hàng đợi, tự mở/đóng game, hẹn giờ và Webhook.
  - [Nhận thưởng hằng ngày & tìm đường tự động](manual/features/daily.md): hộp thư, Trung tâm sự kiện, Sổ chân Loomi, Bách khoa, Chợ Ngân Hà, mã quà tặng và tìm đường 3D theo cột mốc.
  - [Câu cá tự động](manual/features/fishing.md): tuần tra bờ biển, vòng cầu Chợ Ngân Hà, câu tại điểm, lọc cá và tự ăn khi hết thể lực.
  - [Nấu ăn tự động](manual/features/cooking.md): nấu liên tục tại bếp với khoảng phẩm chất nguyên liệu tự chọn.
  - [Trợ lý thường trú (12 mục)](manual/features/resident-assist.md): 12 công tắc hỗ trợ khám phá chạy nền cùng phím tắt toàn cục.
  - [Bàn làm việc lập kế hoạch](manual/features/workbenches.md): cây trồng & phân bón, lai hoa, 165 công thức nấu ăn và sổ tay offline.
- [Cài đặt, giao diện & cập nhật](manual/settings.md): ngôn ngữ (tiếng Việt mặc định, English), màu giao diện, phím game, máy chủ web cục bộ và cập nhật.
- [Trợ lý AI & kết nối MCP](manual/ai-assistant.md): nối công cụ AI của riêng bạn qua MCP stdio cục bộ.
- [Câu hỏi thường gặp & xử lý lỗi](manual/faq.md): màn hình đen, nhập liệu bị chặn, HDR, diệt virus báo nhầm và cách gửi log.

## Giao thức

- [Tổng quan giao thức](protocol/README.md)
- [Interface & cấu hình nhiệm vụ](protocol/interface-schema.md)
- [Quy ước Pipeline & mô hình](protocol/pipeline-schema.md)
- [Giao thức công cụ MCP](protocol/mcp-protocol.md)

## Phát triển

- [Hướng dẫn cho nhà phát triển](develop/README.md)
- [Kiến trúc hệ thống](develop/architecture.md)
- [Build & đóng gói tại máy](develop/build.md)
- [Phát triển Agent mở rộng](develop/custom-agent.md)
- [Kiểm thử, CI & phát hành](develop/testing-and-ci.md)
- [Đóng góp & hướng dẫn PR](develop/contributing.md)
- [Quy chuẩn viết tài liệu](develop/documentation-guidelines.md)

## Ủng hộ tác giả

Nếu công cụ giúp ích cho bạn, có thể ủng hộ tác giả **Nguyễn Quốc Hưng (GumballZ)** qua VietQR OCB `0388205003`, [Zalo](https://zalo.me/0388205003) hoặc [trang ủng hộ](https://zypage.com/gumballz). Discord: sắp cập nhật. Chi tiết và mã QR nằm ở [README](../../README.md#ủng-hộ-tác-giả).

## Nguồn gốc & giấy phép

Dự án phát triển từ MaaPetit của architect9331 và phát hành theo giấy phép AGPL-3.0. Xem [LICENSE](../../LICENSE) và [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).
