# PawCare Clinic – Technical Specification & Edge Cases

## 1. Scope & Context
Build the full-stack internal pet boarding management application (`pawcare-clinic`) using:
- **Backend**: Java 17 + Spring Boot 3.3.5 + Spring Data JPA + MySQL 8 (`:8080`)
- **Frontend**: React 18 + Vite (`:5173`, proxying `/api` to `:8080`)
- **Default System Date**: `PAWCARE_TODAY=2026-12-20`

### Out of Scope (Explicitly Not Built)
- User authentication, role-based access control, or login screens.
- Payment gateway integration or invoice PDF export.
- Multi-night calendar range overlap capacity (capacity is strictly per `check_in_date` + `kennel_type` per requirements).
- Automated email/SMS notifications or editing `sample-agent.diff`.

---

## 2. Database Schema (`pawcare_db`)

### Table `stays`
- `id BIGINT AUTO_INCREMENT PRIMARY KEY`
- `pet_name VARCHAR(100) NOT NULL`
- `owner_name VARCHAR(100) NOT NULL`
- `kennel_type VARCHAR(10) NOT NULL` (`SMALL` | `LARGE`)
- `check_in_date DATE NOT NULL`
- `nights INT NOT NULL`
- `total_price INT NOT NULL`
- `status VARCHAR(20) NOT NULL DEFAULT 'BOOKED'` (`BOOKED` | `CANCELLED` | `COMPLETED`)
- `reschedule_count INT NOT NULL DEFAULT 0`
- `total_fee INT NOT NULL DEFAULT 0`
- `loyalty_code VARCHAR(30) NULL`
- `discount INT NOT NULL DEFAULT 0`
- `final_amount INT NULL`

### Table `reschedule_logs`
- `id BIGINT AUTO_INCREMENT PRIMARY KEY`
- `stay_id BIGINT NOT NULL` (FK → `stays.id`)
- `old_date DATE NOT NULL`
- `new_date DATE NOT NULL`
- `days_before INT NOT NULL`
- `fee INT NOT NULL`
- `performed_date DATE NOT NULL`

---

## 3. API Specification & Edge Cases

### Problem 1: Core Stay Management
1. **`GET /api/stays?petName=&status=`**
   - Returns stays sorted by `id ASC`.
   - `petName`: trimmed; case-insensitive partial match (`" milo "` matches `"Milo"`).
   - `status`: trimmed; must be `BOOKED`, `CANCELLED`, or `COMPLETED`; any other non-empty value → `400`.
2. **`POST /api/stays`**
   - Body: `{ petName, ownerName, kennelType, checkInDate, nights }`
   - Validation (`400`):
     - `petName`, `ownerName` non-blank.
     - `kennelType` in `{SMALL, LARGE}` (`SMALL = 200,000`, `LARGE = 250,000` VND/night).
     - `checkInDate` strict `YYYY-MM-DD` calendar date (`2026-02-31` → `400`), `>= TODAY` (`< TODAY` → `400`).
     - `nights` integer in `[1, 30]`.
   - Capacity (`409`): `count(checkInDate, kennelType, BOOKED) >= 4`.
   - Success (`201`): computes `totalPrice = pricePerNight * nights`, saves with `BOOKED`.
3. **`POST /api/stays/{id}/cancel`**
   - Not found → `404`.
   - `status != BOOKED` (`CANCELLED` or `COMPLETED`) → `409`.
   - Success (`200`): updates `status = CANCELLED` (row retained in MySQL).

### Problem 2: Reschedule Stay & History
4. **`POST /api/stays/{id}/reschedule`**
   - Body: `{ newDate }`
   - Not found → `404`.
   - `status != BOOKED` → `409`.
   - `newDate` validation (`400`): strict `YYYY-MM-DD`, `>= TODAY`, `!= stay.checkInDate`.
   - Limit (`409`): `rescheduleCount >= 2` (3rd reschedule blocked).
   - Overdue (`409`): `daysBefore = DAYS.between(TODAY, oldCheckInDate) < 0`.
   - Capacity (`409`): `count(newDate, stay.kennelType, BOOKED) >= 4` (separate per `SMALL`/`LARGE`).
   - Fee formula (`daysBefore = DAYS.between(TODAY, oldCheckInDate)`):
     - `daysBefore >= 3` → `0`
     - `daysBefore in [1, 2]` → `Math.round(totalPrice * 0.15)`
     - `daysBefore == 0` → `Math.round(totalPrice * 0.30)`
   - Persistence: updates `checkInDate`, `rescheduleCount + 1`, `totalFee + fee`; inserts row in `reschedule_logs`.
   - Response (`200`): `{ stay, fee, history }`.
5. **`GET /api/stays/{id}/reschedules`**
   - Not found → `404`.
   - Response (`200`): `{ stay, history }` ordered by `id ASC`.

### Problem 3: Complete Stay (PAW10) & Daily Report
6. **`POST /api/stays/{id}/complete`**
   - Body (optional): `{ loyaltyCode }`
   - Not found → `404`.
   - `status != BOOKED` → `409`.
   - Loyalty validation:
     - Blank/null → `discount = 0`.
     - `"PAW10"` with `nights >= 2` → `discount = min(Math.round(totalPrice * 0.10), 100000)`.
     - `"PAW10"` with `nights < 2` → `400`.
     - Any other code → `400`.
   - `finalAmount = totalPrice + totalFee - discount`; `status = COMPLETED`.
   - Response (`200`): updated `Stay`. Subsequent cancel/reschedule calls return `409`.
7. **`GET /api/reports/daily?date=YYYY-MM-DD`**
   - Missing or invalid strict date → `400`.
   - Capacity (`BOOKED` on `date`):
     - `small`: `{ used, available, max: 4 }`
     - `large`: `{ used, available, max: 4 }`
   - Revenue (`COMPLETED` with `checkInDate == date`):
     - `completedCount`, `baseRevenue` (sum `totalPrice`), `totalRescheduleFee` (sum `totalFee`), `totalDiscount` (sum `discount`), `netRevenue` (sum `finalAmount`).
