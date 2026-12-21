# Thư mục ai — nút "Làm nét bằng AI" (Gemini) có giới hạn lượt

Khách tải ảnh lên trang thiết kế, bấm "Làm nét bằng AI": server gửi ảnh cho Gemini và nhận về tranh nét.
Mỗi lần gọi AI có tốn tiền, nên có giới hạn lượt. Không có khoá API thì nút tự ẩn, mọi thứ khác vẫn chạy.

## Cài đặt (1 lần)
1. Chép thư mục `ai` vào dự án, ngang hàng file server (cùng chỗ với thư mục `payment`).
2. Trong file server, thêm dòng này **trước** dòng `app.use(express.json())` (vì ảnh khá lớn):

       app.use('/api/ai', require('./ai/server')());

   Server cần Node 18 trở lên (có sẵn `fetch`). Kiểm tra bằng lệnh `node -v`.
3. Tạo khoá API: vào https://aistudio.google.com → Get API key. Bật thanh toán cho dự án chứa khoá đó
   (model tạo ảnh không dùng được ở gói miễn phí). Nên đặt cảnh báo ngân sách trong Google Cloud Billing.
4. Đặt khoá vào biến môi trường (KHÔNG ghi vào code):

       GEMINI_API_KEY=khoá-của-bạn node server.js

   Nếu chạy trên hosting thì điền vào mục Environment Variables.
5. Khởi động lại server.

## Giới hạn lượt (sửa trong `config.js`)
- `perIpPerDay`: mỗi khách tối đa bao nhiêu lần mỗi ngày (mặc định 2)
- `globalPerDay`: tổng cả shop mỗi ngày (mặc định 15)
- `globalPerMonth`: tổng cả shop mỗi tháng (mặc định 150)
Chi phí tối đa mỗi tháng ≈ `globalPerMonth` × giá một ảnh (xem bảng giá Gemini API hiện hành).
Hết lượt thì nút báo "hết lượt" và khách dùng bản thường (miễn phí).
Số lượt đã dùng lưu trong `usage.json`. Nếu hosting xoá file sau mỗi lần deploy, bộ đếm sẽ về 0.

## Lưu ý
- Đổi model bằng biến môi trường `GEMINI_MODEL` nếu Google đổi tên model.
- Giới hạn theo địa chỉ mạng có thể bị lách (đổi mạng), nên giới hạn tổng ngày và tháng mới là chốt chặn chi phí thật sự.
- Ảnh khách chỉ được gửi tới Gemini để xử lý, server không lưu ảnh.
