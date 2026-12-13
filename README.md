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

## Environment variables
The app reads all database settings from environment variables, so the same code
runs locally and in the cloud.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8000` | Web server port |
| `ORACLE_USER` | `MHIT` | Database schema/user |
| `ORACLE_PASSWORD` | `615260` | Database password |
| `ORACLE_CONNECT` | `localhost:1521/XEPDB1` | Connect string or TNS alias |
| `ORACLE_CONFIG_DIR` | _(none)_ | Wallet folder (for Oracle Cloud ADB) |
| `ORACLE_WALLET_PASSWORD` | _(none)_ | Wallet password, if encrypted |
| `ORACLE_CREATE_USER` | `true` | `false` to skip user creation (use existing schema) |
| `ORACLE_ADMIN_USER` | `SYSTEM` | Admin user for DB init |
| `ORACLE_ADMIN_PASSWORD` | `615260` | Admin password for DB init |
| `ORACLE_QUOTA_TABLESPACE` | `USERS` | Tablespace for new user quota |

## Deploy live for free (Oracle Cloud + Render)
GitHub only stores code. To make the site live with a real database you need a
Node host and a cloud database. Both can be free:

1. **Oracle Cloud Always Free database**
   - Create an Autonomous Database on the *Always Free* tier.
   - Download the **Instance Wallet** and note the TNS alias (e.g. `mydb_high`),
     the username (`ADMIN` or your own user) and the password.
2. **Initialize the cloud database** (once, from your PC)
   ```powershell
   $env:ORACLE_USER="ADMIN"
   $env:ORACLE_PASSWORD="<adb-password>"
   $env:ORACLE_CONNECT="<tns-alias>"
   $env:ORACLE_CONFIG_DIR="C:\path\to\wallet"
   $env:ORACLE_CREATE_USER="false"
   npm run db:init
   ```
3. **Render (free Web Service)**
   - New → Web Service → connect this GitHub repo.
   - Build command: `npm install`, Start command: `node server.js`.
   - Add the same environment variables as above, plus
     `ORACLE_CONFIG_DIR=/etc/secrets`.
   - Upload the wallet files (`tnsnames.ora`, `cwallet.sso`, `ewallet.pem`,
     `sqlnet.ora`) under **Secret Files**. They mount at `/etc/secrets`.
   - Deploy. The site is served by the backend at the Render URL.

Notes:
- Free Render services sleep after ~15 minutes without traffic (first request
  is slower).
- Data stored in the cloud database is permanent and shared by all visitors.
- For a public site you should add real authentication to the API; the current
  login is client-side only.
