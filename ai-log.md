# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Hoàn thiện S11 Bài 07 – Một người giữ hai phòng cùng giờ trên `starter-booking-app` theo TDD (viết đặc tả `docs/specs/one-room-per-person.md`, viết test pha Đỏ & commit riêng, triển khai code pha Xanh, thử làm yếu quy tắc, lưu `answers.md`, `ai-log.md`, `evidence/`, commit `ex7` và đẩy lên `CNTT3_AIDD_Session11_Ex07`). | Đã hoàn thành đặc tả 4 tiêu chí, thêm `tests/one-room-per-person.test.js` (pha Đỏ 11 pass / 3 fail, commit `5e001d5`), triển khai `server/index.js` (pha Xanh 14/14 pass), thử làm yếu quy tắc `start_time = ?` (7 pass / 7 fail), khôi phục đạt 14/14 pass. | Kiểm tra `evidence/01-baseline.txt` đến `05-final-tests.txt`, kiểm tra `git log` và `git diff -- tests`. Chấp nhận phần code và test; ghi nhận bước bấm thử trình duyệt cần mở Chrome trực tiếp. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | Không có | `ed70cc0` |
| Đỏ | `npm test` | `tests 14, pass 11, fail 3` | `AssertionError [ERR_ASSERTION]: 201 !== 409` | `5e001d5` |
| Xanh | `npm test` | `tests 14, pass 14, fail 0` | Không có | `ex7` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Làm yếu `ownerClashStmt` trong `server/index.js`: đổi `start_time < ? AND end_time > ?` thành `start_time = ?` | ĐỎ (`tests 14, pass 7, fail 7`, test lệch giờ bắt đầu báo `201 !== 409`) | Lưu `evidence/04-weaken-rule.txt`, khôi phục điều kiện chồng giờ đầy đủ và chạy lại `npm test` đạt 14/14 pass (`evidence/05-final-tests.txt`). |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Thiếu gì:** Chưa chụp được ảnh màn hình bấm thử trực tiếp trên trình duyệt Chrome.
- **Phát hiện bằng cách nào:** Agent báo lỗi kết nối Chrome DevTools (`Could not find DevToolsActivePort`).
- **Đã xử lý và kiểm lại ra sao:** Đã build frontend (`npm run build`) và kiểm chứng toàn bộ luồng đơn & lặp qua 14 test API thật (`evidence/05-final-tests.txt`), đồng thời ghi rõ bước mở web để kiểm tra thủ công nếu cần chụp ảnh bổ sung.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `hai người khác nhau đặt hai phòng khác nhau cùng giờ vẫn thành công`: `Nam` và `Hà` đặt phòng 1 và 2 cùng giờ -> `201`.
  - `cùng một người không được đặt hai phòng khác nhau chồng giờ (lệch giờ bắt đầu)`: `Nam` đặt phòng 1 (`09:00–10:00`) rồi đặt phòng 2 (`09:30–10:30`) -> `409` với câu lỗi riêng khác lỗi trùng phòng.
  - `cùng một người đặt hai phòng khác nhau ở hai khung giờ liền kề vẫn thành công`: `09:00–10:00` và `10:00–11:00` -> `201`.
  - `cùng một người đặt phòng khác cùng giờ sau khi lịch cũ đã hủy vẫn thành công`: hủy lịch phòng 1 rồi đặt phòng 2 cùng giờ -> `201`.
  - Hai test đặt lặp hằng tuần: kiểm tra tuần vướng cá nhân trả `partialConflict: true` (cho phép `skipConflicts: true`) và trùng toàn bộ tuần trả `409` rõ lý do.
- **Bộ test còn chưa canh điều gì?**
  - Chưa có test E2E trình duyệt tự động cho giao diện web (`BookingForm.jsx`).
