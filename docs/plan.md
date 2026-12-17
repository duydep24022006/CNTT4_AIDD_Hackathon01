# PawCare Clinic – Verifiable Implementation Plan

| Step | Scope | Key Files | Verification Gate |
| :--- | :--- | :--- | :--- |
| **1. Baseline** | Initialize Git repo with strict `.gitignore` (excluding `.env`, build, `node_modules`) | `.gitignore` | `git status` clean, `.env` untracked/ignored, Commit #1 recorded |
| **2. Docs** | Project rules, full spec with edge cases & out-of-scope, execution plan | `AGENTS.md`, `docs/spec.md`, `docs/plan.md` | Commit #2 recorded |
| **3. Problem 1 (BE)** | Domain enums, `Stay` entity, `StayRepository`, `ApiException` + `GlobalExceptionHandler`, `StayService` (list/filter/create/cancel), `StayController`, `database/init.sql` | `backend/.../model/`, `repository/`, `service/`, `controller/`, `exception/` | `gradle compileJava` passes; Commit #3 |
| **4. Problem 2 (BE)** | `RescheduleLog` entity & repository, `rescheduleStay` & `getRescheduleHistory` with fee rules, limit & per-type capacity | `RescheduleLog.java`, `RescheduleLogRepository.java`, `StayService.java`, `StayController.java` | `gradle compileJava` passes; Commit #4 |
| **5. Problem 3 (BE)** | `completeStay` (`PAW10` discount & `finalAmount`) and `GET /api/reports/daily` | `StayService.java`, `StayController.java`, `ReportController.java`, DTOs | `gradle test` / `compileJava` passes; Commit #5 |
| **6. Frontend** | Connect `App.jsx` & `styles.css` to all APIs (create, filter, cancel, reschedule + history modal/panel, complete with loyalty code, daily report) | `frontend/src/App.jsx`, `frontend/src/styles.css` | `npm run build` passes with 0 errors; Commit #6 |
| **7. Real Verification** | Load `database/init.sql` into MySQL, run Spring Boot with `PAWCARE_TODAY=2026-12-20`, execute all success & edge-case HTTP tests | Live MySQL + Spring Boot + HTTP verification script | All expected status codes (`200/201/400/404/409`) and payloads verified |
| **8. Critique & Submission** | Analyze 3 bugs in `sample-agent.diff`, record real outputs + `git diff --stat` + `npm run build` in `submission.md` | `submission.md` | `git status` clean, `>= 3` commits, Commit #7 |
