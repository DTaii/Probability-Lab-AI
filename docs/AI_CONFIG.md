# Gemini qua gateway

Gateway do người dùng cung cấp sử dụng giao thức OpenAI-compatible. Trong .env.local trên server hoặc mục Environment Variables của Vercel, đặt AI_ENABLED=true, AI_BASE_URL=https://ai.starimg.ru/v1, AI_MODEL=gemini-3.8-flash và AI_API_KEY bằng khóa của bạn. Khởi động lại server. Khả năng phục vụ model phụ thuộc tài khoản và gateway. Đổi AI_MODEL nếu nhà cung cấp đặt tên khác.

Mở **Cài đặt → Kiểm tra kết nối** để chủ động gửi yêu cầu ngắn. Trạng thái cấu hình chỉ xác nhận server có khóa. Nút kiểm tra xác nhận server đọc được JSON hợp lệ. Trong trình thiết kế trò chơi, ví dụ nhập “Tạo 4 câu về sự kiện chẵn và xác suất thực nghiệm với xúc xắc, đồng xu”. Duyệt mô hình, số lượt, nội dung và đáp án suy ra trong bản xem thử trước khi tạo phòng.

Máy chủ gửi POST /chat/completions với Bearer token, model, giới hạn output và hai vai trò system/user. Bộ sinh chỉ nhận loại mô hình, loại bài, số lần thử và biến thể hợp lệ. Bộ câu hỏi tạo đề tương ứng bằng tiếng Việt. Gateway không quyết định câu trả lời cho các lượt ngẫu nhiên. Phân tích kết quả dùng số lượng tổng hợp theo câu và mục tiêu, không có biệt danh hoặc nội dung học sinh tự nhập.

Mặc định timeout 60 giây, 4096 token, 10 yêu cầu/phút và 100/ngày theo giáo viên. Hạn mức dùng cùng SQLite hoặc PostgreSQL với server. Hai lần gọi để sửa JSON được tính riêng. Bộ nhớ đệm năm phút theo giáo viên, model và dữ liệu giúp dùng lại kết quả trong cùng tiến trình. Ngày giới hạn dùng UTC.

401/403 thường liên quan khóa hoặc quyền. Với 404, kiểm tra đường dẫn và model. Với 429, chờ hạn mức phục hồi. Với 5xx hoặc timeout, thử lại sau. JSON sai schema được yêu cầu tạo lại tối đa một lần. Có thể đặt AI_ENABLED=false để tắt gọi AI. Chỉ dùng khóa ở môi trường máy chủ.
