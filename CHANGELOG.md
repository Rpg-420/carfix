# Changelog

## v1.0.0 — 2026-12-08

First public release of **Khodroyar (خودرویار)**.

### Features
- Multiple vehicles with model, plate and odometer
- Service reminders based on Jalali date, mileage, or whichever comes first
- Overdue / due-soon / OK status with progress and urgency sorting
- Complete-service flow that records cost and advances both baselines
- Service history, monthly cost and total cost
- Local notifications for time-based reminders and mileage-threshold checks
- Persian RTL UI with IRANSans, Persian digits, Toman and Jalali calendar
- Offline AsyncStorage persistence and JSON backup/restore
- Sample data for a quick tour

### Quality
- 22 unit tests for calendar, numbers, service logic and backup
- TypeScript strict typecheck
- Release APK/AAB built and smoke-tested on a Samsung Galaxy A70
