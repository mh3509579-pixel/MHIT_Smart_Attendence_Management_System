# MHIT Attendance Management System

## Login
- Email: `www.nfrk@gmail.com`
- Password: `nfrk123`

## Requirements
- [Node.js](https://nodejs.org/) installed
- Oracle Database XE running with a `XEPDB1` pluggable database (port `1521`)

## One-time setup
```powershell
npm install
npm run db:init
```
`npm run db:init` creates the `MHIT` database user and all tables inside Oracle.

## Run locally
```powershell
node server.js
```
Then open `http://localhost:8000/index.html`

You can also double-click `run-local.bat` or run `.\run-local.ps1`.

## Database (Oracle)
The frontend stores data in `localStorage`, and `db-client.js` automatically
syncs it with the Oracle database through a REST API served by `server.js`.
Any student/class/attendance you add in the UI is saved into real Oracle tables
that you can browse in SQL Developer.

Connection details:

| Setting | Value |
|---|---|
| Host       | `localhost` |
| Port       | `1521` |
| Service    | `XEPDB1` |
| User       | `MHIT` |
| Password   | `615260` |

Tables:

| Table | Description |
|---|---|
| `STUDENTS` | Student records |
| `CLASSES` | Class records |
| `TIMETABLE` | Timetable slots |
| `STUDY_SESSIONS` | Study sessions |
| `ATTENDANCE_SESSIONS` | Attendance sessions |
| `ATTENDANCE_RECORDS` | Per-student attendance status (P/A/L) |
| `TRASH` | Items moved to trash |

API endpoints:
- `GET /api/all` — all collections
- `GET /api/:resource` — one collection
- `POST /api/:resource` — replace a collection

Resources: `students`, `classes`, `timetable`, `studySessions`, `attendanceSessions`, `trash`.
