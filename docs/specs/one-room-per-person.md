# Đặc tả quy tắc: Một người không giữ hai phòng cùng giờ (`one-room-per-person`)

## 1. Bối cảnh & Vấn đề
Hiện tại ứng dụng chỉ kiểm tra trùng lịch theo từng phòng (`room_id`). Vì vậy một người dùng (ví dụ `Nam`) vẫn có thể đặt đồng thời `Phòng Sen` và `Phòng Trúc` trong cùng khung giờ, gây giữ chỗ ảo và lãng phí phòng họp.

## 2. Quy tắc nghiệp vụ
- Một người (`owner`) không được giữ hai lịch ở trạng thái `Đã đặt` (`booked`) có khung giờ chồng lên nhau (`existing.startTime < newEndTime && existing.endTime > newStartTime`) trong cùng một ngày, kể cả ở hai phòng khác nhau.
- **Ranh giới không tính là chồng giờ:**
  - Hai lịch **liền kề** (ví dụ `09:00–10:00` và `10:00–11:00`).
  - Lịch trước đó đang ở trạng thái `Đã hủy` (`cancelled`).
- Quy tắc áp dụng cho **cả đặt một buổi lẫn đặt lặp hằng tuần**.

## 3. Quyết định xử lý tuần bị vướng khi đặt lặp hằng tuần
- Khi tạo chuỗi lặp hằng tuần, mỗi ngày trong chuỗi được kiểm tra cả hai điều kiện: (1) phòng đang chọn đã có người đặt, hoặc (2) người đặt (`owner`) đã có lịch `Đã đặt` chồng giờ ở phòng khác.
- Nếu **toàn bộ các tuần** đều bị vướng (do trùng phòng hoặc trùng lịch cá nhân ở phòng khác): từ chối với HTTP `409`, không tạo bản ghi nào, thông báo rõ lý do (nếu do người dùng đã có lịch ở phòng khác trong các tuần đó, thông báo khác với thông báo trùng phòng).
- Nếu **một phần tuần bị vướng** và vẫn còn ít nhất 1 tuần trống: trả về `409` kèm `partialConflict: true`, danh sách `conflictDates` và `availableDates` để người dùng chọn **"Đặt các tuần còn trống"** (`skipConflicts: true`) hoặc **"Hủy thao tác"**.
- **Lý do quyết định:** Giữ trải nghiệm nhất quán với luồng xử lý xung đột của `weekly-booking.md`, giúp người dùng linh hoạt bỏ qua tuần đã có lịch cá nhân ở phòng khác mà không phải nhập lại từ đầu, đồng thời vẫn tuyệt đối không tạo hai lịch chồng giờ cho cùng một người.

## 4. Tiêu chí nghiệm thu (đường đúng, đường từ chối, ranh giới)

1. **Tiêu chí 1 (Đường đúng – Khác người hoặc không chồng giờ):**
   - Người dùng khác (`Hà`) đặt `Phòng Trúc` cùng giờ với lịch `Nam` đang giữ ở `Phòng Sen` -> **Thành công (`201`)**.
   - Cùng một người (`Nam`) đặt `Phòng Trúc` vào khung giờ không chồng với lịch ở `Phòng Sen` -> **Thành công (`201`)**.
2. **Tiêu chí 2 (Đường từ chối – Chồng giờ khác phòng):**
   - Khi `Nam` đã có lịch `booked` ở `Phòng Sen` (`09:00–10:00`), nếu `Nam` đặt `Phòng Trúc` cùng ngày với khung giờ chồng lên (`09:00–10:00` hoặc lệch một phần như `09:30–10:30` hoặc bao trùm `08:30–10:30`) -> **Từ chối (`409`)**, không tạo lịch mới.
   - Thông báo lỗi trả về phải giải thích rõ do người dùng đã có lịch ở phòng khác trong khung giờ này (ví dụ: `"Bạn đã có lịch đặt phòng khác trong khung giờ này"`), **khác** với thông báo `"Phòng đã có người đặt trong giờ này"`.
3. **Tiêu chí 3 (Ranh giới – Liền kề & Đã hủy):**
   - `Nam` đã đặt `Phòng Sen` lúc `09:00–10:00`, sau đó đặt `Phòng Trúc` lúc `10:00–11:00` cùng ngày -> **Thành công (`201`)** (liền kề không tính chồng giờ).
   - `Nam` đã đặt `Phòng Sen` lúc `09:00–10:00` rồi hủy lịch đó (`cancelled`), sau đó đặt `Phòng Trúc` lúc `09:00–10:00` cùng ngày -> **Thành công (`201`)** (lịch đã hủy không tính).
4. **Tiêu chí 4 (Đặt lặp hằng tuần trùng lịch cá nhân ở phòng khác):**
   - `Nam` có sẵn một lịch ở `Phòng Sen` vào tuần 2 của chuỗi; khi `Nam` đặt lặp 3 tuần ở `Phòng Trúc` cùng giờ:
     - Lần gửi thường (`skipConflicts: false`): **Từ chối (`409`)** với `partialConflict: true`, `conflictDates` chứa ngày tuần 2, chưa lưu buổi nào.
     - Nếu gửi kèm `skipConflicts: true`: **Thành công (`201`)**, chỉ tạo tuần 1 và tuần 3, bỏ qua tuần 2.
   - Nếu `Nam` đã có lịch ở `Phòng Sen` trùng toàn bộ các tuần của chuỗi ở `Phòng Trúc`: **Từ chối (`409`)**, không có `partialConflict`, thông báo rõ do người dùng đã có lịch ở phòng khác, không lưu buổi nào.
