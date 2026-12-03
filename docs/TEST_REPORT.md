# Kiểm chứng bàn giao

npm install, lint, typecheck và bản build production đã chạy thành công. Vitest đạt 27/27 kiểm thử toán học, chấm điểm, điều khiển phòng và xử lý gateway bằng mock.

Playwright chạy Chrome trên máy Windows. Bài thử tải tạo 40 phiên HTTP riêng, sinh lượt thử riêng, gửi lại đáp án đồng thời và kiểm tra mỗi học sinh nhận đúng 100 điểm. Bài thử giao diện dùng hai trình duyệt học sinh độc lập và một phiên giáo viên. Ảnh dashboard ở bốn chiều rộng 390, 768, 1024 và 1440 pixel cùng ảnh phòng thí nghiệm, tổng kết nằm trong thư mục screens.

Các bài kiểm tra nguồn ngoài và thiết bị vật lý còn lại được ghi trong LIMITATIONS.md.
Lần chạy bàn giao đạt 3/3 Playwright, gồm giải mã ảnh QR và mở URL thực, thử sáu mô hình trên mobile, trình chiếu và lưu mẫu.
