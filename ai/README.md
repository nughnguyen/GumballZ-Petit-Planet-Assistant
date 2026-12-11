# Tích hợp công cụ AI

Hướng dẫn cấu hình đầy đủ: [Trợ lý AI và tích hợp MCP](../docs/vi/manual/ai-assistant.md). Định nghĩa gói tin và trường dữ liệu JSON-RPC 2.0: [Giao thức công cụ MCP](../docs/vi/protocol/mcp-protocol.md).

GumballZ Petit Planet Assistant không tích hợp sẵn mô hình AI. Người dùng Codex, Claude Code hoặc công cụ tương tự có thể dùng AI của mình để hỗ trợ cấu hình. Lệnh kết nối có sẵn trong ứng dụng tại **Cài đặt → Trợ lý AI**, đã điền đúng đường dẫn trên máy.

- `python -m gumballzpetitplanet.mcp` (mã nguồn tại `src/gumballzpetitplanet/mcp.py`): máy chủ MCP qua stdio, chạy bằng Python đi kèm bản phát hành, không cần mạng. File `ai/mcp_server.py` ở thư mục gốc là lớp tương thích đã lỗi thời cho cấu hình cũ (dự kiến gỡ ở `v0.4.0`).
- `skills/gumballzpetitplanet-setup/`: quy trình cấu hình lần đầu, sao chép vào thư mục skills của công cụ AI là dùng được.

## Quyền

| Chế độ | Tham số khởi động | Được làm gì |
| --- | --- | --- |
| Chỉ đọc (mặc định) | Không | Đọc nhiệm vụ, tùy chọn, trang cấu hình và sổ tay |
| Ghi | `--allow-write` | Thêm quyền sửa chọn nhiệm vụ, tùy chọn nhiệm vụ và phím game |

Mọi chế độ đều không thể khởi động nhiệm vụ, thao tác trong game, đọc thông tin đăng nhập tài khoản hay xác nhận điều khoản sử dụng.

Khi ghi:

- Nếu GumballZ Petit Planet Assistant đang chạy, thao tác ghi bị từ chối vì ứng dụng sẽ ghi đè thay đổi khi lưu.
- Trước mỗi lần ghi đều sao lưu vào `config/ai-backups/`, giữ 20 bản gần nhất. Muốn khôi phục, đóng ứng dụng rồi sao chép bản sao lưu về `config/mxu-GumballZ Petit Planet Assistant.json`.
- Giá trị tùy chọn được kiểm tra theo định nghĩa nhiệm vụ trước; không hợp lệ thì trả lý do và không ghi.

## Công cụ

| Công cụ | Chế độ | Công dụng |
| --- | --- | --- |
| `get_setup_status` | Chỉ đọc | Phiên bản, trạng thái chạy, trang cấu hình, việc cần xác nhận trước khi bắt đầu |
| `list_tasks` | Chỉ đọc | Nhiệm vụ dành cho người dùng và mô tả |
| `get_task_options` | Chỉ đọc | Tùy chọn của nhiệm vụ, giá trị chọn được, mặc định và hiện tại |
| `read_manual` | Chỉ đọc | Đọc sổ tay người dùng theo chương |
| `set_task_enabled` | Ghi | Bật hoặc tắt nhiệm vụ |
| `add_task` | Ghi | Thêm nhiệm vụ vào trang cấu hình |
| `set_task_option` | Ghi | Sửa tùy chọn nhiệm vụ |
| `set_game_keys` | Ghi | Sửa phím game toàn cục |

Giá trị tùy chọn dùng JSON thông thường: `switch` truyền boolean, `select` truyền tên case, `checkbox` truyền mảng tên case, `input` truyền đối tượng tên trường → chuỗi. Thông báo lỗi của công cụ viết cho người dùng, có thể chuyển tiếp nguyên văn.

## Quy ước tương tác

1. Gọi `get_setup_status` trước, không giả định cấu hình của người dùng.
2. Nội dung lấy theo công cụ và sổ tay trả về, không trả lời chi tiết nhiệm vụ theo trí nhớ.
3. Trước khi sửa, nói rõ sẽ sửa gì và được người dùng đồng ý.
4. Cài đặt không khôi phục được, như xóa thư đã đọc, phải do người dùng tự quyết định.
5. Tiến độ mở khóa trong game và tỉ lệ màn hình chỉ người dùng xác nhận được, để người dùng kiểm tra.
