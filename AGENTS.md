# PawCare Clinic – AI-Driven Development Project Rules

## 1. Security & Repository Hygiene (Hard Constraints)
- **NEVER** open, read, print, or commit `.env` (or any secret file).
- **NEVER** modify `sample-agent.diff` (read-only artifact for Problem 4).
- **NEVER** commit `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, or `frontend/dist/`.
- Every code change must stay strictly within the requested problem scope; review `git diff --stat` before committing.

## 2. System Invariants (Verifiable)
- **System date (`TODAY`)**: Always read from `pawcare.today` (`${PAWCARE_TODAY:2026-12-20}`). Never use `LocalDate.now()` in business logic.
- **Strict date parsing**: Parse all `YYYY-MM-DD` inputs using `ResolverStyle.STRICT` (`uuuu-MM-dd`) so invalid calendar dates such as `2026-02-31` always return HTTP `400`.
- **Error response contract**: All handled errors return JSON `{ "error": "<clear message>" }` with exact HTTP status codes (`400` validation, `404` not found, `409` state/capacity/limit conflict).
- **Kennel capacity**: Maximum `4` `BOOKED` stays per `(checkInDate, kennelType)`. `SMALL` and `LARGE` capacities are always counted independently.
- **Soft state transitions**: Cancelling a stay never deletes the database row; it transitions `BOOKED -> CANCELLED`.
- **Naming convention**: All new files, Java classes, methods, variables, API fields, and MySQL columns use clear English names.

## 3. Workflow & Verification Discipline
1. **Spec before code**: All edge cases, HTTP status codes, formulas, and out-of-scope items are defined in `docs/spec.md` before implementation.
2. **Vertical slices**: Implement and commit incrementally in the order defined in `docs/plan.md` (Docs → Problem 1 → Problem 2 → Problem 3 → Frontend → Verification & Submission).
3. **Evidence over claims**: Every endpoint and edge case must be verified against the real MySQL database + Spring Boot server + `npm run build`, and real outputs recorded verbatim in `submission.md`.
