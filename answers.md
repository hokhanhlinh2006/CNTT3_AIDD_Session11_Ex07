# Báo cáo S11 Bài 07 – Một người giữ hai phòng cùng giờ

## 1. Quy tắc & Quyết định thiết kế
- **Đặc tả:** [docs/specs/one-room-per-person.md](docs/specs/one-room-per-person.md) gồm 4 tiêu chí nghiệm thu (đường đúng, đường từ chối kèm thông báo lỗi riêng, ranh giới liền kề & đã hủy, và đặt lặp hằng tuần).
- **Quyết định xử lý tuần bị vướng khi đặt lặp hằng tuần:**
  - Mỗi ngày trong chuỗi lặp được kiểm tra cả 2 điều kiện: phòng đang chọn đã có người đặt, hoặc người đặt (`owner`) đã có lịch `Đã đặt` (`booked`) chồng giờ ở phòng khác.
  - Nếu **một phần tuần** bị vướng (còn ít nhất 1 tuần trống): trả `409` với `partialConflict: true`, liệt kê `conflictDates` để người dùng chọn **"Đặt các tuần còn trống"** (`skipConflicts: true`) hoặc **"Hủy thao tác"**.
  - Nếu **toàn bộ các tuần** bị vướng do trùng lịch cá nhân ở phòng khác: trả `409` với thông báo `"Bạn đã có lịch đặt ở phòng khác cho tất cả các tuần được chọn"`, không tạo bản ghi nào.

## 2. Quá trình TDD & Kết quả kiểm thử

| Mốc kiểm thử | Lệnh | Kết quả | Chi tiết / Bằng chứng |
|---|---|---|---|
| Baseline (trước khi làm) | `npm test` | **8/8 PASS** | `evidence/01-baseline.txt` |
| Pha Đỏ (sau khi thêm `tests/one-room-per-person.test.js`) | `npm test` | **11 pass, 3 fail** | 3 test mới đều FAIL (`201 !== 409`). Đã commit riêng test ở `5e001d5`. Xem `evidence/02-red-tests.txt`. |
| Pha Xanh (sau khi triển khai `server/index.js`, không sửa test) | `npm test` | **14/14 PASS** | `git diff -- tests` trống. Xem `evidence/03-green-tests.txt`. |
| Thử làm yếu quy tắc (chỉ so `start_time = ?`) | `npm test` | **7 pass, 7 fail** | Test lệch giờ bắt đầu (`09:00–10:00` vs `09:30–10:30`) bắt được ngay (`201 !== 409`). Xem `evidence/04-weaken-rule.txt`. |
| Khôi phục quy tắc đầy đủ | `npm test` | **14/14 PASS** | Xem `evidence/05-final-tests.txt`. |

## 3. Câu báo lỗi khi bị từ chối
- **Trùng phòng:** `"Phòng đã có người đặt trong giờ này"` (hoặc `"Tất cả các tuần được chọn đều đã có lịch đặt"`).
- **Trùng lịch cá nhân ở phòng khác (đơn):** `"Bạn đã có lịch đặt phòng khác trong khung giờ này"`.
- **Trùng lịch cá nhân ở phòng khác (toàn bộ chuỗi lặp):** `"Bạn đã có lịch đặt ở phòng khác cho tất cả các tuần được chọn"`.

## 4. Kiểm thử trên web
- Đã build giao diện (`npm run build`) và khởi động server tại `http://127.0.0.1:5191`.
- Ghi chú: Trình duyệt Chrome trên máy chưa bật remote debugging (`DevToolsActivePort`) nên thao tác bấm thử tự động trên giao diện web chưa thực hiện được trong phiên này.
