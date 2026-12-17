# PHIẾU NỘP BÀI – HACKATHON 01 (150 PHÚT)

- **Mã đề:** 01
- **Họ và tên:** Lê Bá Duy
- **Lớp:** CNTT4
- **Link repository GitHub:** https://github.com/duydep24022006/CNTT4_AIDD_Hackathon01
- **Hệ điều hành:** Windows 11 (Win64)
- **Phiên bản Java, Gradle, Node:** OpenJDK 17.0.19 (Temurin), Gradle 8.10.2, Node.js v24.18.0 (npm 11.16.0), MySQL 8.0.46

---

## 1. Tóm tắt quy trình AI-Driven & Tài liệu trong repository
Liệt kê đường dẫn các tệp quy ước, phân tích/đặc tả và kế hoạch bạn đã tạo trong repository:

```text
1. AGENTS.md
   - Quy ước dự án bắt buộc và kiểm chứng được cho AI agent: bảo vệ bí mật (.env), không sửa sample-agent.diff, bất biến ngày hệ thống PAWCARE_TODAY=2026-12-20, parse ngày nghiêm ngặt (ResolverStyle.STRICT), tách riêng sức chứa 4 chuồng cho SMALL/LARGE, chuẩn lỗi JSON { "error": "..." }.

2. docs/spec.md
   - Đặc tả kỹ thuật đầy đủ cho Vấn đề 1, 2, 3: lược đồ bảng MySQL (stays, reschedule_logs), hợp đồng API, công thức tính phí/giảm giá, toàn bộ trường hợp biên (400 / 404 / 409) và mục Out of Scope (phạm vi chủ động không làm để chống sửa lan).

3. docs/plan.md
   - Kế hoạch triển khai chia thành 8 bước dọc (vertical slices) có cổng kiểm chứng cụ thể: Commit gốc -> Tài liệu -> BE Vấn đề 1 -> BE Vấn đề 2 -> BE Vấn đề 3 -> Ghép nối React & npm run build -> Chạy kiểm chứng thật trên MySQL 8.0 + Spring Boot -> Phản biện sample-agent.diff & hoàn tất phiếu nộp bài.
```

---

## 2. Bằng chứng chạy thật – Vấn đề 1 (Quản lý đơn cốt lõi: Danh sách, Lọc, Tạo đơn, Huỷ đơn)
Dán đầu vào và kết quả chạy thực tế (cả ca thành công lẫn ca lỗi biên như tìm `" milo "`, trạng thái sai, đầy 4 chuồng, huỷ đơn đã huỷ):

```text
=== Health Check ===
INPUT: GET /api/health
STATUS: 200
OUTPUT: {"ok":true,"today":"2026-12-20"}

=== P1.1 List all initial stays (sorted by id ASC) ===
INPUT: GET /api/stays
STATUS: 200
OUTPUT: [{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-22","nights":3,"totalPrice":600000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":3,"petName":"Lucky","ownerName":"Le Thu Ha","kennelType":"LARGE","checkInDate":"2026-12-20","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":4,"petName":"Kiki","ownerName":"Pham Gia Huy","kennelType":"SMALL","checkInDate":"2026-12-28","nights":1,"totalPrice":200000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":5,"petName":"Max","ownerName":"Do Hai Nam","kennelType":"LARGE","checkInDate":"2026-12-15","nights":2,"totalPrice":500000,"status":"COMPLETED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":6,"petName":"Su","ownerName":"Vo Lan Chi","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":7,"petName":"Bi","ownerName":"Hoang Duc Anh","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":8,"petName":"Na","ownerName":"Bui Thanh Mai","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":9,"petName":"Xoai","ownerName":"Dang Quang Vinh","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null}]

=== P1.2 Filter petName=' milo ' (trim + case-insensitive) ===
INPUT: GET /api/stays?petName=%20milo%20
STATUS: 200
OUTPUT: [{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null}]

=== P1.3 Filter status=BOOKED ===
INPUT: GET /api/stays?status=BOOKED
STATUS: 200
OUTPUT: [{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-25","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-22","nights":3,"totalPrice":600000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":3,"petName":"Lucky","ownerName":"Le Thu Ha","kennelType":"LARGE","checkInDate":"2026-12-20","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":6,"petName":"Su","ownerName":"Vo Lan Chi","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":7,"petName":"Bi","ownerName":"Hoang Duc Anh","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":8,"petName":"Na","ownerName":"Bui Thanh Mai","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},{"id":9,"petName":"Xoai","ownerName":"Dang Quang Vinh","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1,"totalPrice":200000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null}]

=== P1.4 Edge: Invalid status -> 400 ===
INPUT: GET /api/stays?status=PENDING
STATUS: 400
OUTPUT: {"error":"Invalid status 'PENDING'. Allowed values: BOOKED, CANCELLED, COMPLETED"}

=== P1.5 Create stay success (Coco, SMALL, 2026-12-24, 2 nights -> 400000) ===
INPUT: POST /api/stays | Body: {"petName":"Coco","ownerName":"Le Van An","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2}
STATUS: 201
OUTPUT: {"id":10,"petName":"Coco","ownerName":"Le Van An","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null}

=== P1.6 Edge: Invalid calendar date 2026-02-31 -> 400 ===
INPUT: POST /api/stays | Body: {"petName":"Coco","ownerName":"Le Van An","kennelType":"SMALL","checkInDate":"2026-02-31","nights":2}
STATUS: 400
OUTPUT: {"error":"checkInDate must be a valid calendar date in YYYY-MM-DD format: 2026-02-31"}

=== P1.7 Edge: Past checkInDate < TODAY (2026-12-19) -> 400 ===
INPUT: POST /api/stays | Body: {"petName":"Coco","ownerName":"Le Van An","kennelType":"SMALL","checkInDate":"2026-12-19","nights":2}
STATUS: 400
OUTPUT: {"error":"checkInDate cannot be before system date (2026-12-20)"}

=== P1.8 Edge: Invalid nights=31 -> 400 ===
INPUT: POST /api/stays | Body: {"petName":"Coco","ownerName":"Le Van An","kennelType":"SMALL","checkInDate":"2026-12-24","nights":31}
STATUS: 400
OUTPUT: {"error":"nights must be an integer between 1 and 30"}

=== P1.9 Edge: Full capacity SMALL on 2026-12-26 (4/4 BOOKED) -> 409 ===
INPUT: POST /api/stays | Body: {"petName":"Mimi","ownerName":"Tran Thi B","kennelType":"SMALL","checkInDate":"2026-12-26","nights":1}
STATUS: 409
OUTPUT: {"error":"Kennel type SMALL is at full capacity (4) on 2026-12-26"}

=== P1.10 Cancel newly created BOOKED stay #10 -> 200 (row retained in MySQL) ===
INPUT: POST /api/stays/10/cancel
STATUS: 200
OUTPUT: {"id":10,"petName":"Coco","ownerName":"Le Van An","kennelType":"SMALL","checkInDate":"2026-12-24","nights":2,"totalPrice":400000,"status":"CANCELLED","rescheduleCount":0,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null}

=== P1.11 Edge: Cancel already CANCELLED stay #4 -> 409 ===
INPUT: POST /api/stays/4/cancel
STATUS: 409
OUTPUT: {"error":"Only BOOKED stays can be cancelled (current status: CANCELLED)"}

=== P1.12 Edge: Cancel COMPLETED stay #5 -> 409 ===
INPUT: POST /api/stays/5/cancel
STATUS: 409
OUTPUT: {"error":"Only BOOKED stays can be cancelled (current status: COMPLETED)"}

=== P1.13 Edge: Cancel non-existent stay #999 -> 404 ===
INPUT: POST /api/stays/999/cancel
STATUS: 404
OUTPUT: {"error":"Stay not found: 999"}
```

---

## 3. Bằng chứng chạy thật – Vấn đề 2 (Đổi ngày nhận chuồng & Lịch sử đổi lịch)
Dán đầu vào và kết quả chạy thực tế (phí 0%, phí 15%, phí 30%, chặn lần 3, chặn đầy 4 chỗ cùng loại, lịch sử đổi):

```text
=== P2.1 Edge: Reschedule to FULL SMALL date 2026-12-26 (Stay #1 Milo SMALL) -> 409 ===
INPUT: POST /api/stays/1/reschedule | Body: {"newDate":"2026-12-26"}
STATUS: 409
OUTPUT: {"error":"Kennel type SMALL is at full capacity (4) on 2026-12-26"}

=== P2.2 Edge: Reschedule to same checkInDate 2026-12-25 (Stay #1) -> 400 ===
INPUT: POST /api/stays/1/reschedule | Body: {"newDate":"2026-12-25"}
STATUS: 400
OUTPUT: {"error":"newDate must be different from current checkInDate (2026-12-25)"}

=== P2.3 Edge: Reschedule to past date 2026-12-19 (Stay #1) -> 400 ===
INPUT: POST /api/stays/1/reschedule | Body: {"newDate":"2026-12-19"}
STATUS: 400
OUTPUT: {"error":"newDate cannot be before system date (2026-12-20)"}

=== P2.4 Edge: Reschedule CANCELLED stay #4 -> 409 ===
INPUT: POST /api/stays/4/reschedule | Body: {"newDate":"2026-12-27"}
STATUS: 409
OUTPUT: {"error":"Only BOOKED stays can be rescheduled (current status: CANCELLED)"}

=== P2.5 Reschedule Stay #1 (Milo, 2026-12-25 -> 2026-12-27, 5 days notice -> 0% fee = 0) ===
INPUT: POST /api/stays/1/reschedule | Body: {"newDate":"2026-12-27"}
STATUS: 200
OUTPUT: {"stay":{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-27","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":1,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},"fee":0,"history":[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"performedDate":"2026-12-20"}]}

=== P2.6 Reschedule Stay #1 2nd time (2026-12-27 -> 2026-12-28, 7 days notice -> 0% fee = 0) ===
INPUT: POST /api/stays/1/reschedule | Body: {"newDate":"2026-12-28"}
STATUS: 200
OUTPUT: {"stay":{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-28","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":2,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},"fee":0,"history":[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"performedDate":"2026-12-20"},{"id":2,"stayId":1,"oldDate":"2026-12-27","newDate":"2026-12-28","daysBefore":7,"fee":0,"performedDate":"2026-12-20"}]}

=== P2.7 Edge: Block 3rd reschedule on Stay #1 -> 409 ===
INPUT: POST /api/stays/1/reschedule | Body: {"newDate":"2026-12-30"}
STATUS: 409
OUTPUT: {"error":"Maximum reschedule limit (2) reached for stay #1"}

=== P2.8 Reschedule Stay #2 (Bong, 2026-12-22 -> 2026-12-29, 2 days notice -> 15% of 600000 = 90000) ===
INPUT: POST /api/stays/2/reschedule | Body: {"newDate":"2026-12-29"}
STATUS: 200
OUTPUT: {"stay":{"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-29","nights":3,"totalPrice":600000,"status":"BOOKED","rescheduleCount":1,"totalFee":90000,"loyaltyCode":null,"discount":0,"finalAmount":null},"fee":90000,"history":[{"id":3,"stayId":2,"oldDate":"2026-12-22","newDate":"2026-12-29","daysBefore":2,"fee":90000,"performedDate":"2026-12-20"}]}

=== P2.9 Reschedule Stay #3 (Lucky LARGE, 2026-12-20 -> 2026-12-26, 0 days notice -> 30% of 500000 = 150000, LARGE allowed on 2026-12-26) ===
INPUT: POST /api/stays/3/reschedule | Body: {"newDate":"2026-12-26"}
STATUS: 200
OUTPUT: {"stay":{"id":3,"petName":"Lucky","ownerName":"Le Thu Ha","kennelType":"LARGE","checkInDate":"2026-12-26","nights":2,"totalPrice":500000,"status":"BOOKED","rescheduleCount":1,"totalFee":150000,"loyaltyCode":null,"discount":0,"finalAmount":null},"fee":150000,"history":[{"id":4,"stayId":3,"oldDate":"2026-12-20","newDate":"2026-12-26","daysBefore":0,"fee":150000,"performedDate":"2026-12-20"}]}

=== P2.10 View persistent reschedule history of Stay #1 (2 entries) ===
INPUT: GET /api/stays/1/reschedules
STATUS: 200
OUTPUT: {"stay":{"id":1,"petName":"Milo","ownerName":"Nguyen Minh Anh","kennelType":"SMALL","checkInDate":"2026-12-28","nights":2,"totalPrice":400000,"status":"BOOKED","rescheduleCount":2,"totalFee":0,"loyaltyCode":null,"discount":0,"finalAmount":null},"history":[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"performedDate":"2026-12-20"},{"id":2,"stayId":1,"oldDate":"2026-12-27","newDate":"2026-12-28","daysBefore":7,"fee":0,"performedDate":"2026-12-20"}]}

--- MySQL reschedule_logs persistence query ---
id	stay_id	old_date	new_date	days_before	fee	performed_date
1	1	2026-12-25	2026-12-27	5	0	2026-12-20
2	1	2026-12-27	2026-12-28	7	0	2026-12-20
3	2	2026-12-22	2026-12-29	2	90000	2026-12-20
4	3	2026-12-20	2026-12-26	0	150000	2026-12-20
```

---

## 4. Bằng chứng chạy thật – Vấn đề 3 (Hoàn tất đơn với PAW10 & Báo cáo theo ngày)
Dán đầu vào và kết quả chạy thực tế (hoàn tất đơn #2 có PAW10, từ chối mã sai/đơn 1 đêm, báo cáo ngày 2026-12-29 & 2026-12-26):

```text
=== P3.1 Edge: Reject PAW10 on 1-night stay (Stay #6 Su, 1 night) -> 400 ===
INPUT: POST /api/stays/6/complete | Body: {"loyaltyCode":"PAW10"}
STATUS: 400
OUTPUT: {"error":"Loyalty code PAW10 requires a stay of at least 2 nights (current: 1)"}

=== P3.2 Edge: Reject invalid loyalty code VIP50 (Stay #2) -> 400 ===
INPUT: POST /api/stays/2/complete | Body: {"loyaltyCode":"VIP50"}
STATUS: 400
OUTPUT: {"error":"Invalid loyalty code 'VIP50'"}

=== P3.3 Complete Stay #2 (Bong, 3 nights, price 600000, fee 90000) with PAW10 -> discount 60000, finalAmount 630000 ===
INPUT: POST /api/stays/2/complete | Body: {"loyaltyCode":"PAW10"}
STATUS: 200
OUTPUT: {"id":2,"petName":"Bong","ownerName":"Tran Quoc Bao","kennelType":"SMALL","checkInDate":"2026-12-29","nights":3,"totalPrice":600000,"status":"COMPLETED","rescheduleCount":1,"totalFee":90000,"loyaltyCode":"PAW10","discount":60000,"finalAmount":630000}

=== P3.4 Edge: Block reschedule after COMPLETED (Stay #2) -> 409 ===
INPUT: POST /api/stays/2/reschedule | Body: {"newDate":"2026-12-30"}
STATUS: 409
OUTPUT: {"error":"Only BOOKED stays can be rescheduled (current status: COMPLETED)"}

=== P3.5 Edge: Block cancel after COMPLETED (Stay #2) -> 409 ===
INPUT: POST /api/stays/2/cancel
STATUS: 409
OUTPUT: {"error":"Only BOOKED stays can be cancelled (current status: COMPLETED)"}

=== P3.6 Daily Report for 2026-12-29 (1 COMPLETED stay #2: 600000 base, 90000 fee, 60000 discount, 630000 net) ===
INPUT: GET /api/reports/daily?date=2026-12-29
STATUS: 200
OUTPUT: {"date":"2026-12-29","capacity":{"small":{"used":0,"available":4,"max":4},"large":{"used":0,"available":4,"max":4}},"revenue":{"completedCount":1,"baseRevenue":600000,"totalRescheduleFee":90000,"totalDiscount":60000,"netRevenue":630000}}

=== P3.7 Daily Report for 2026-12-26 (BOOKED: SMALL 4/4 used 0 free, LARGE 1/4 used 3 free) ===
INPUT: GET /api/reports/daily?date=2026-12-26
STATUS: 200
OUTPUT: {"date":"2026-12-26","capacity":{"small":{"used":4,"available":0,"max":4},"large":{"used":1,"available":3,"max":4}},"revenue":{"completedCount":0,"baseRevenue":0,"totalRescheduleFee":0,"totalDiscount":0,"netRevenue":0}}

=== P3.8 Edge: Missing date query param -> 400 ===
INPUT: GET /api/reports/daily
STATUS: 400
OUTPUT: {"error":"date is required (YYYY-MM-DD)"}

=== P3.9 Edge: Invalid date 2026-02-31 -> 400 ===
INPUT: GET /api/reports/daily?date=2026-02-31
STATUS: 400
OUTPUT: {"error":"date must be a valid calendar date in YYYY-MM-DD format: 2026-02-31"}

--- MySQL stays table verification (rows #1, #2, #3, #10) ---
id	pet_name	kennel_type	check_in_date	nights	total_price	reschedule_count	total_fee	loyalty_code	discount	final_amount	status
1	Milo	SMALL	2026-12-28	2	400000	2	0	NULL	0	NULL	BOOKED
2	Bong	SMALL	2026-12-29	3	600000	1	90000	PAW10	60000	630000	COMPLETED
3	Lucky	LARGE	2026-12-26	2	500000	1	150000	NULL	0	NULL	BOOKED
10	Coco	SMALL	2026-12-24	2	400000	0	0	NULL	0	NULL	CANCELLED
```

---

## 5. Phản biện mã agent – Vấn đề 4 (`sample-agent.diff`)

| STT | Vị trí / Đoạn mã lỗi | Hậu quả khi chạy thực tế | Cách sửa đúng |
|---|---|---|---|
| 1 | Trong `cancelStay(Long stayId)` (dòng 9–11 của diff): Agent tự ý xoá khối kiểm tra `if (stay.getStatus() != StayStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled"); }` | Sửa lan ngoài phạm vi gây lỗi hồi quy nghiêm trọng: cho phép huỷ cả đơn đã `CANCELLED` hoặc đã `COMPLETED` (trả về `200` thay vì `409 Conflict`), ghi đè đơn `COMPLETED` thành `CANCELLED` và làm sai lệch số liệu doanh thu/báo cáo ngày. | Khôi phục nguyên vẹn điều kiện kiểm tra `if (stay.getStatus() != StayStatus.BOOKED)` ném `ApiException(HttpStatus.CONFLICT, ...)` trước khi đặt `stay.setStatus(StayStatus.CANCELLED)`. |
| 2 | Trong `rescheduleStay` (dòng 17 & 27–30 của diff): Gọi `stayRepository.countByCheckInDateAndStatus(newDate, StayStatus.BOOKED)` (thiếu lọc theo `kennelType`) và thiếu kiểm tra `newDate` trùng ngày cũ hoặc nhỏ hơn `today`. | Đếm gộp sức chứa của cả chuồng `SMALL` và `LARGE` vào chung một trần `MAX_CAPACITY_PER_TYPE` (4). Ví dụ ngày `2026-12-26` có 4 đơn `SMALL` và 0 đơn `LARGE`, khách đổi đơn `LARGE` (#3 Lucky) sang `2026-12-26` sẽ bị chặn oan `409`. Ngoài ra còn cho phép đổi lùi về ngày quá khứ (`< TODAY`) hoặc đổi sang chính ngày nhận chuồng hiện tại (vừa không trả `400`, vừa bị thu oan 30% phí). | Bổ sung kiểm tra `if (newDate.isBefore(today) \|\| newDate.equals(stay.getCheckInDate()))` ném `400 BAD_REQUEST`; đổi truy vấn sức chứa thành `stayRepository.countByCheckInDateAndKennelTypeAndStatus(newDate, stay.getKennelType(), StayStatus.BOOKED)`. |
| 3 | Trong `rescheduleStay` (dòng 32–35 & 41 của diff): Tính `ChronoUnit.DAYS.between(stay.getCheckInDate(), newDate)` và trả về `new RescheduleResponse(stay, fee, List.of())` không lưu bảng lịch sử. | (1) Tính sai bản chất `daysBefore`: lấy khoảng cách từ *ngày nhận cũ đến ngày nhận mới* thay vì từ *`TODAY` đến ngày nhận cũ*, khiến phí đổi lịch sai hoàn toàn (ví dụ đơn ngày `2026-12-20` đổi ngay trong ngày `TODAY=2026-12-20` sang `2026-12-26` ra `daysBefore = 6` → thu 0 VND thay vì 30%; đổi sang ngày sớm hơn ra số âm cũng thu 0 VND; đơn đã quá ngày nhận `< TODAY` không bị chặn `409`). (2) Không lưu bản ghi vào bảng `reschedule_logs` trong MySQL và luôn trả về mảng rỗng `List.of()`, làm mất toàn bộ lịch sử đổi lịch. | Tính `long daysBefore = ChronoUnit.DAYS.between(today, oldCheckInDate)`; nếu `daysBefore < 0` ném `409 CONFLICT`; áp dụng mức phí `>= 3` ngày (0%), `1..2` ngày (15%), `0` ngày (30%); lưu bản ghi `RescheduleLog` vào MySQL (`rescheduleLogRepository.save(...)`) trong `@Transactional` và truy vấn danh sách lịch sử thật trả về cho Frontend. |

---

## 6. Rà soát thay đổi, Build React & Lịch sử Git
Dán kết quả `git log --oneline`, `git diff --stat` (hoặc `git log --stat -n 3`), `git status` và kết quả `npm run build` ở `frontend/`:

```text
=== git log --oneline ===
1efda0e docs: complete submission.md with verification evidence and diff review
4248684 chore: ignore IDE bin output directory
a2609e9 feat(frontend): connect PawCare UI to all backend APIs
1dfb1ea feat(backend): implement stay completion and daily report (problem 3)
9b76e99 feat(backend): implement stay rescheduling and history (problem 2)
ead9e0e feat(backend): implement core stay management (problem 1)
6e7c6f2 docs: add project rules, specification, and implementation plan
4531d45 chore: initial starter-kit baseline

=== git diff 4531d45 --stat ===
 .gitignore                                         |   2 +
 AGENTS.md                                          |  20 +
 docs/plan.md                                       |  12 +
 docs/spec.md                                       | 103 +++++
 .../com/pawcare/controller/ReportController.java   |  25 +
 .../com/pawcare/controller/StayController.java     |  67 +++
 .../java/com/pawcare/dto/CompleteStayRequest.java  |   3 +
 .../java/com/pawcare/dto/CreateStayRequest.java    |   9 +
 .../java/com/pawcare/dto/DailyReportResponse.java  |  21 +
 .../java/com/pawcare/dto/RescheduleHistoryResponse.java |  10 +
 .../java/com/pawcare/dto/RescheduleRequest.java    |   3 +
 .../java/com/pawcare/dto/RescheduleResponse.java   |  11 +
 .../java/com/pawcare/exception/ApiException.java   |  16 +
 .../pawcare/exception/GlobalExceptionHandler.java  |  37 ++
 .../main/java/com/pawcare/model/KennelType.java    |  16 +
 .../main/java/com/pawcare/model/RescheduleLog.java | 109 +++++
 .../src/main/java/com/pawcare/model/Stay.java      | 162 +++++++
 .../main/java/com/pawcare/model/StayStatus.java    |   7 +
 .../repository/RescheduleLogRepository.java        |   9 +
 .../com/pawcare/repository/StayRepository.java     |  32 ++
 .../main/java/com/pawcare/service/StayService.java | 322 +++++++++++++
 pawcare-clinic/database/init.sql                   |  18 +-
 pawcare-clinic/frontend/src/App.jsx                | 511 ++++++++++++++++++---
 pawcare-clinic/frontend/src/styles.css             |  67 ++-
 24 files changed, 1523 insertions(+), 69 deletions(-)

=== git status ===
On branch master
nothing to commit, working tree clean

=== cd pawcare-clinic/frontend; npm run build ===
> pawcare-frontend@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 31 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-BK_v0Kd4.css    1.96 kB │ gzip:  0.78 kB
dist/assets/index-Cy5qNexA.js   153.39 kB │ gzip: 48.99 kB
✓ built in 593ms
```
