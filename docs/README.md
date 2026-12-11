# Tài liệu GumballZ Petit Planet Assistant / Documentation

**Tiếng Việt** (mặc định) · [English](en-us/README.md)

## Ngôn ngữ / Languages

- **Tiếng Việt** (mặc định): [Trung tâm tài liệu](vi/README.md)
  - [Hướng dẫn sử dụng](vi/manual/README.md) · [Bắt đầu nhanh & cài đặt](vi/manual/quick-start.md) · [Kết nối, màn hình & HDR](vi/manual/connection.md) · [Câu hỏi thường gặp](vi/manual/faq.md)
  - [Giao thức](vi/protocol/README.md) · [Phát triển](vi/develop/README.md)
- **English**: [Documentation Hub](en-us/README.md)
  - [User Manual](en-us/manual/README.md) · [Quick Start & Install](en-us/manual/quick-start.md) · [Connection, Display & HDR](en-us/manual/connection.md) · [FAQ & Troubleshooting](en-us/manual/faq.md)
  - [Protocols](en-us/protocol/README.md) · [Development](en-us/develop/README.md)

## Cấu trúc thư mục / Directory Tree

Tài liệu tiếng Việt (`vi/`, mặc định) và tiếng Anh (`en-us/`) giữ cấu trúc file tương ứng một-một, điều hướng khai báo tập trung trong [`nav.json`](nav.json). Trang chi tiết tiếng Việt có thể là bản tóm tắt trỏ sang bản tiếng Anh đầy đủ.

```text
docs/
├── README.md          # Mục lục tài liệu song ngữ
├── nav.json           # Điều hướng dùng chung (mặc định vi)
├── images/            # Ảnh chụp giao diện dùng chung
├── manual.md          # Chỉ mục tương thích bản cũ (tiếng Việt)
├── manual.en.md       # Chỉ mục tương thích bản cũ (English)
├── vi/                # Tiếng Việt (mặc định)
│   ├── README.md
│   ├── manual/        # Hướng dẫn sử dụng
│   ├── protocol/      # Giao thức
│   └── develop/       # Phát triển
└── en-us/             # English (cấu trúc tương ứng vi/)
    ├── README.md
    ├── manual/
    ├── protocol/
    └── develop/
```

Quay lại trang chủ repo: [Tiếng Việt](../README.md) · [English](../README.en.md)
