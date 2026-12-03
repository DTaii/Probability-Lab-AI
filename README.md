# Math Lab AI

Phòng thí nghiệm xác suất dành cho giáo viên Toán 6. Bài học “Khám phá kết quả, sự kiện và xác suất thực nghiệm” ghép Bài 42 và 43 thành sáu hoạt động có thể trình chiếu. Học sinh chỉ cần biệt danh và liên kết phòng.

## Chạy Demo Local trên Windows

1. Cài Node.js 24 LTS và npm. Dự án dùng SQLite tích hợp trong Node.js, yêu cầu tối thiểu Node 22.13.
2. Giải nén ZIP vào thư mục có quyền ghi. Trong thư mục chứa package.json, chạy `setup.bat` rồi `start.bat`.
3. Mở http://localhost:3000, dashboard giáo viên mở trực tiếp khi chạy start.bat. LAN và Vercel xác thực tại /teacher. Có thể đổi LAB_TEACHER_USERNAME và LAB_DEMO_PASSWORD trong .env.local.
4. Chọn **Bắt đầu giảng dạy** hoặc mở một trong sáu mô hình. Dùng phím mũi tên trong bài học để chuyển bước. Các thí nghiệm và lớp học local chạy được khi chưa cấu hình AI và Supabase.

Có thể dùng terminal:

```bash
npm install
npm run dev
```

Để các điện thoại cùng Wi-Fi tham gia, dừng server trên bằng Ctrl+C rồi chạy `start-lan.bat`. Chọn đúng giao diện mạng khi máy có nhiều địa chỉ. Mở URL LAN được in ra trên máy giáo viên và dùng tài khoản giáo viên như khi chạy local. QR mới dùng IP này. Điện thoại cần truy cập được cổng 3000 của máy giáo viên. Công cụ không chỉnh tường lửa.

## Một phiên dạy học

Trong **Phòng thí nghiệm**, chọn sự kiện, thực hiện các lượt thử và đối chiếu bảng, biểu đồ, lịch sử. Nút tạo trò chơi chuyển cấu hình hiện tại sang bài tập. Trong **Tổ chức trò chơi**, lọc ngân hàng theo mô hình, thêm câu, sắp xếp, chỉnh đề và mở xem thử. Có thể nhờ AI tạo bản nháp. Chọn nhịp chơi và thời gian rồi tạo phòng. Nút **Lưu mẫu** lưu bộ câu hỏi cho lần dạy sau. Học sinh quét QR hoặc nhập sáu chữ số ở /join. Giáo viên bắt đầu, chuyển câu, công bố điểm, xuất CSV và xóa phiên sau giờ học.

## Kiến trúc

- Next.js App Router, React và TypeScript phục vụ cả dashboard lẫn giao diện học sinh. CSS responsive, SVG tự vẽ, Lucide và QRCodeSVG vẽ dụng cụ, biểu đồ và QR trực tiếp trong trình duyệt.
- `src/lib/simulation.ts` xác định kết quả, miền giá trị, trọng số và sự kiện. `questions.ts` biên soạn ngân hàng từ mẫu, suy ra đáp án và chấm từng phần. Cùng một bộ quy tắc dùng cho xem thử và chấm thật.
- `src/app/api/lab/route.ts` kiểm tra Origin, phiên, quyền sở hữu và đầu vào Zod. Trong phòng có điểm, máy chủ sinh và lưu lượt thử cho mỗi người, xác thực hạn nộp và chỉ ghi một đáp án cho mỗi câu.
- Demo dùng SQLite trong `.lab/`. Production dùng Supabase Auth, PostgreSQL và kênh Realtime riêng. Mỗi phòng là một bản ghi có phiên bản, gồm câu hỏi đóng băng, người chơi, nhật ký và bài nộp. Ghi có so sánh phiên bản ngăn mất cập nhật đồng thời. Mẫu trò chơi và bộ đếm hạn mức có bảng riêng.
- Kênh Realtime chỉ báo thay đổi phiên bản. Client đọc lại trạng thái đã lọc qua API. Chu kỳ đọc dự phòng 1,8 giây cũng phục vụ Demo Local và việc nối lại mạng.
- `src/lib/server/ai.ts` gọi gateway khi giáo viên yêu cầu. Mẫu số, tử số, trạng thái sự kiện và điểm lấy từ dữ liệu thực nghiệm.
- Demo dùng session ngẫu nhiên, cookie HttpOnly và lưu hash token. Production cần người dùng Supabase có bản ghi teacher_profiles. Phòng tự hết hạn sau bảy ngày. Giáo viên có thể xóa sớm.

## Cấu hình và triển khai

Sao chép .env.example thành .env.local hoặc chạy setup.bat. Điền AI_API_KEY để thử model theo gateway do bạn chỉ định. Thiết lập NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY và SUPABASE_SERVICE_ROLE_KEY để dùng Supabase. Chạy hai migration SQL theo thứ tự rồi tạo tài khoản giáo viên và hồ sơ quyền. Chọn Next.js trên Vercel, đặt Node 24 và domain HTTPS thực vào NEXT_PUBLIC_APP_URL. Khởi động lại hoặc triển khai lại sau khi thay đổi biến môi trường.

| Tài liệu | Nội dung |
|---|---|
| [Đối chiếu SGK](docs/CURRICULUM_MAPPING.md) | Trang in 89–96, hoạt động tương ứng |
| [Hướng dẫn giáo viên](docs/TEACHER_GUIDE.md) | Giảng dạy, phòng, điểm và dữ liệu |
| [Hướng dẫn học sinh](docs/STUDENT_GUIDE.md) | Vào lớp và làm bài |
| [Cấu hình AI](docs/AI_CONFIG.md) | Model, khóa, hạn mức và xử lý lỗi |
| [Thiết lập Supabase](docs/SUPABASE_SETUP.md) | Auth, SQL, quyền và vòng đời |
| [Triển khai](docs/DEPLOYMENT.md) | GitHub, Vercel và kiểm tra trên điện thoại |
| [Kiểm thử](docs/TEST_REPORT.md) | Kết quả thực chạy và ảnh giao diện |
| [Kịch bản demo](docs/DEMO_SCRIPT.md) | Trình diễn trong sáu phút |
| [Giới hạn](docs/LIMITATIONS.md) | Điều kiện vận hành và phần chưa xác nhận |

## Xử lý lỗi thường gặp

- Nếu Node báo thiếu node:sqlite, kiểm tra `node -v` rồi cập nhật Node 24. Cảnh báo SQLite experimental ở một số bản Node vẫn cho phép ứng dụng chạy.
- Nếu máy học sinh không vào được QR, mở chính URL được in bởi start-lan.bat trong trình duyệt điện thoại. Kiểm tra Wi-Fi, mạng khách có cô lập thiết bị, IP và cổng. Với bản public, cập nhật domain HTTPS rồi redeploy.
- Nếu production yêu cầu đăng nhập sau thời gian dài, đăng nhập lại cùng tài khoản. Dữ liệu phòng vẫn gắn với tài khoản đó. Nếu không thấy quyền giáo viên, kiểm tra teacher_profiles.
- Nếu gateway lỗi, xem mã HTTP trong giao diện; ngân hàng và bộ sinh theo mẫu vẫn hoạt động. Nếu trình duyệt đã xóa cookie học sinh, phiên trước không tự khôi phục.
