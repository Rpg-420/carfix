# Changelog

## v1.2.0 — 2026-12-09

- Added Bluetooth Classic ELM327 support (Android SPP) alongside Wi-Fi OBD-II
- Added bonded-device picker, Bluetooth permission flow and adapter settings shortcut
- Shared ELM327 protocol session between Wi-Fi and Bluetooth transports

## v1.1.1 — 2026-12-08

- Fixed the local repair-shop panel so POST responses are flushed before closing the connection
- Allowed HTTP WebDAV servers on trusted local networks via `expo-build-properties`
- Verified on a physical Android phone: records, attachments, PDF/CSV export, WebDAV, shop panel and OBD-II

## v1.1.0 — 2026-12-08

### New
- Edit service records; deleting a record restores the plan's previous baseline
- Attach invoice photos to records and show them in history/PDF
- Search and filter history by text, month, year and attachments
- PDF and CSV export for service history
- Predict mileage-based due date from average daily driving
- WebDAV cloud backup/restore with optional auto-sync
- Local repair-shop panel over Wi-Fi for adding records from a browser
- OBD-II / ELM327 Wi-Fi connection: VIN, DTCs, RPM and speed
- New custom app icon and logo

### Quality
- Added unit tests for record baseline recomputation, report generation, WebDAV round-trip, shop panel HTTP and OBD parsing
- TypeScript strict typecheck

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
