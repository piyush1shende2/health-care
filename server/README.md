# Healthcare Connect – identity & admin server

Zero-dependency Node 22+ API (built-in `node:http`, `node:sqlite`, `node:crypto`). The existing React app is unchanged except for new routes and a Sign-in link.

## Run (development)
    npm run server                 # API on :4000  (SQLite file in server/data, secrets auto-generated there)
    npm run dev                    # Vite on :5173, proxies /api to :4000
    npm test                       # 15 integration tests (in-memory DB)

First Super Admin (one time, then remove the password from the environment):

    SUPER_ADMIN_EMAIL=you@example.org SUPER_ADMIN_PASSWORD='long!Passw0rd#here' npm run server

Admin sign-in page: `/admin/login` (not linked anywhere public). First sign-in forces authenticator (TOTP) enrolment.
Demo data (optional, labelled DEMO): `node server/seed-demo.js`.

## Production environment
`APP_ENV=production JWT_SECRET=<64 hex> DATA_ENCRYPTION_KEY=<64 hex> OTP_PEPPER=<hex> APP_URL=https://… ALLOWED_ORIGINS=https://… DB_PATH=… STORAGE_DIR=…`
With `APP_ENV=production` the server refuses to start without those secrets and **does not echo OTPs**. Serve over HTTPS behind a reverse proxy.

## Break-glass recovery (shell access only, never over HTTP)
    NEW_ADMIN_PASSWORD='…' npm run admin:reset-password -- admin@example.org
    npm run admin:reset-mfa -- admin@example.org

## Not done / needs your configuration
- SMS and email delivery: add an adapter in `server/services/core.js → deliver()` (e.g. MSG91 / SMTP). Until then, production returns 503 instead of pretending to send. DEV mode writes to `dev_outbox` and echoes the code.
- Password hashing is scrypt (memory-hard). Argon2id is not built into Node 22; swap `hashPassword` if you add the `argon2` package (hashes are algorithm-tagged).
- Aadhaar: format check only. `VERIFIED_BY_AUTHORISED_PROCESS` is never set by any code path; it needs a legally authorised UIDAI integration (AUA/KUA) and legal review.
- Rate limiting is in-memory (single instance). Use a shared store for several instances.
- Messages, connections and organisation workflows are placeholders (tables exist).
- Backups: back up `server/data/healthcare.db` and `server/data/documents` together with the encryption key.

## Registration form: verification, phone codes, addresses
- `POST /api/v1/auth/pre-verify/send|confirm` issue 10-minute codes for a mobile, email or Aadhaar typed on the form *before* the account exists. A correct code returns a signed proof that `register` checks; without a proof the contact is saved as NOT_VERIFIED.
- Mobile numbers are stored as E.164 (`+91…`, `+44…`). Any country code is accepted; India keeps the stricter 10-digit rule.
- Address: country, state, district, city/village, locality, PIN, free-text home address and latitude/longitude. Both coordinates or neither.
- Location lists live in `src/data/india.js` (all Indian states/UTs and districts; city/taluka lists only for Nagpur district so far). Other countries use typed text. Add more localities to `LOCALITIES`, or load the official Local Government Directory.
