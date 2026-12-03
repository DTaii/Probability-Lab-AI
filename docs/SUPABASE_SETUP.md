# Thiết lập Supabase

1. Tạo project Supabase bằng tài khoản của đơn vị vận hành và chọn gói phù hợp. Trong SQL Editor chạy toàn bộ 001_classroom.sql rồi 002_templates.sql và 003_browser_organizers.sql ở supabase/migrations. Cần quyền tạo pg_cron và trigger trong project. Mỗi migration chạy một lần.
2. Trong Authentication, tạo người dùng giáo viên bằng email và mật khẩu, xác nhận email theo cấu hình project. Sao chép UUID của tài khoản. Cấp quyền trong SQL Editor:

```sql
insert into public.teacher_profiles(id) values ('UUID-CUA-GIAO-VIEN');
```

3. Trong môi trường server, điền NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (anon JWT của project) và SUPABASE_SERVICE_ROLE_KEY. Hai biến NEXT_PUBLIC được đưa vào bundle lúc build. Khóa service role chỉ ở server. Đặt NEXT_PUBLIC_APP_URL bằng URL học sinh sẽ mở.
4. Tại Realtime Settings, bật private channels/authorization và tắt cho phép kênh public nếu project chỉ phục vụ ứng dụng này. Migration tạo policy nhận Broadcast cho topic chứa join token hợp lệ đang còn hạn. Trigger realtime.send chỉ gửi số revision. Không cấp SELECT cho client trên rooms, templates, hạn mức hoặc hồ sơ quyền. Trình duyệt mở lại API bằng cookie để nhận dữ liệu của chính phiên.
5. Đăng nhập bằng hai tài khoản giáo viên riêng. Tạo phòng ở tài khoản thứ nhất và đối chiếu danh sách phòng ở tài khoản thứ hai. Dùng cửa sổ học sinh khác để kiểm tra /teacher yêu cầu đăng nhập và khi tải lại /play vẫn là cùng biệt danh.
6. Kiểm tra cron.job có lab-retention và xem lịch sử thực thi. Job dọn phòng hết hạn và các cửa sổ hạn mức đã cũ mỗi giờ. Bản ghi hết hạn bị lọc ngay khi đọc. Mẫu do giáo viên lưu được giữ đến khi xóa.

Dữ liệu của một phòng nằm trong một snapshot JSONB để câu hỏi, lượt thử, điểm và deadline được cập nhật cùng một lần ghi có điều kiện revision. Schema này ưu tiên lớp nhỏ và đơn giản hóa xóa dữ liệu theo phiên. SQLite local dùng cùng cấu trúc. Các kiểm tra quyền nằm trong route server trước khi sử dụng service role.

Tham khảo cách quản lý topic và quyền nhận sự kiện. [Supabase Realtime Authorization](https://supabase.com/docs/guides/realtime/authorization) · [Database Broadcast](https://supabase.com/docs/guides/realtime/broadcast)

Quản lý lớp không cần tài khoản. Nếu project đã chạy 001 và 002, chạy thêm 003_browser_organizers.sql trong SQL Editor. Dùng cùng trình duyệt để quản lý phòng đã tạo. Tài khoản giáo viên vẫn dùng cho AI và cài đặt.
