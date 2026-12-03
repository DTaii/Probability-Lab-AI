# Đưa lớp học lên Vercel

1. Giải nén ZIP. Tạo repository GitHub của bạn. Từ thư mục chứa package.json, chạy git init, git add . rồi git status. Kiểm tra danh sách chỉ chứa source, migration, tài liệu và cấu hình ví dụ. Commit rồi thêm remote của repository và push nhánh main.
2. Thiết lập project Supabase theo SUPABASE_SETUP.md. Hoàn tất hai migration, quyền RLS, cron và tài khoản giáo viên.
3. Trong Vercel, chọn Add New Project và import repo. Chọn thư mục gốc chứa package.json, framework Next.js và Node.js 24.x. Dùng npm ci để cài, npm run build để build. Deploy bằng runtime Node.js cho API.
4. Điền các biến Supabase trong môi trường Production. Để dùng AI, thêm các biến AI phía server. Đặt NEXT_PUBLIC_APP_URL bằng domain HTTPS của project. Sau lần deploy đầu, nếu domain thay đổi hãy cập nhật biến và redeploy. Có thể dùng domain mặc định của Vercel.
5. Đăng nhập, tạo trò chơi ngắn rồi mở URL QR trên điện thoại qua mạng khác. Quét QR, thử cả nhập mã sáu chữ số. Vào phòng từ hai thiết bị, nộp câu trả lời đồng thời, chuyển câu, tải lại một trang học sinh, kết thúc và kiểm tra CSV. Với Realtime, xác minh kết nối WebSocket nhận broadcast khi có lượt tham gia. Polling dự phòng có thể che lỗi cấu hình kênh.
6. Nếu đã chủ động cấu hình gateway, kiểm tra kết nối rồi tạo một bản nháp có số lượt thử nhỏ. Kiểm tra timeout thực tế của Vercel Function phù hợp AI_TIMEOUT_MS. Đối chiếu lượt gọi với dashboard của gateway.

Trước buổi dạy, xem giới hạn hiện tại về yêu cầu, thời lượng Vercel Functions, kết nối/message Realtime, kích thước cơ sở dữ liệu, lưu lượng ra và tình trạng tạm dừng project. Dữ liệu một phòng tăng theo số học sinh và câu hỏi. Chạy thử với quy mô và mạng cần dùng. [Next.js trên Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Hạn mức và thanh toán Supabase](https://supabase.com/docs/guides/platform/billing-on-supabase)
