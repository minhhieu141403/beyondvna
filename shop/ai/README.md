# Làm nét bằng AI

Trong trình thiết kế, chọn Ảnh, tải ảnh lên và bấm Làm nét bằng AI.
Chỉ khi bấm nút này, trình duyệt mới gửi ảnh JPEG qua server đến Cloudflare Workers AI.
Chế độ thường xử lý ảnh trong trình duyệt.

## Cấu hình

Điền CLOUDFLARE_ACCOUNT_ID và CLOUDFLARE_API_TOKEN trong .env rồi khởi động lại shop.
CLOUDFLARE_IMAGE_MODEL mặc định là @cf/black-forest-labs/flux-2-klein-4b.
Thiếu thông tin kết nối thì nút AI tự ẩn. Chatbot vẫn dùng Gemini.

## Giới hạn

Trong config.js, mặc định mỗi IP có 2 lượt/ngày, cả shop 15 lượt/ngày và 150 lượt/tháng.
Bộ đếm lưu ở usage.json theo giờ Việt Nam. Yêu cầu lỗi được hoàn lượt nội bộ.
Hạn mức và chi phí của Cloudflare được tính riêng.
