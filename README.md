# InventreXX — MERN Inventory & Warehouse Management

This source package connects the React client to the Express/Mongoose API. It includes role-based Admin/Staff workspaces, inventory and stock movements, warehouse transfers, task scheduling, GS1 identifier fields and lookup, barcode/QR camera lookup (where the browser supports `BarcodeDetector`), audit logs, low-stock/expiry alerts, OpenAI assistant integration, and TOTP-based Google Authenticator sign-in.

## Requirements
- Node.js **20.19+** (recommended Node 22 LTS) and npm
- MongoDB Atlas cluster (Atlas free/shared clusters are suitable for development)
- OpenAI API key for chatbot responses

## 1. MongoDB Atlas setup
1. Sign in at https://cloud.mongodb.com and create a project and cluster.
2. In **Database Access**, create a database user with a strong password and `readWrite` access to the `inventrexx` database. Do not use your Atlas account password.
3. In **Network Access**, add your current public IP. For a deployed backend, add the backend host's outbound IP range. Avoid `0.0.0.0/0` except for short, controlled testing.
4. Open **Connect → Drivers → Node.js**, copy the connection string, replace the username/password placeholders, and append `/inventrexx?retryWrites=true&w=majority`. URL-encode reserved characters in the database password (for example `@` becomes `%40`).

## 2. Configure and start the backend (Terminal 1)
From the extracted project root in PowerShell:

```powershell
cd server
Copy-Item .env.example .env
notepad .env
npm install
```

Set these values in `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://DB_USER:DB_PASSWORD@YOUR_CLUSTER.mongodb.net/inventrexx?retryWrites=true&w=majority
JWT_SECRET=PASTE_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
JWT_EXPIRES_IN=1d
TOTP_ENCRYPTION_KEY=PASTE_A_DIFFERENT_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
CLIENT_URL=http://localhost:5173
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_MODEL=gpt-4o-mini
```

Generate strong secrets in PowerShell (run twice and use different values):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Create the first admin and default warehouse (each command connects to Atlas):

```powershell
npm run seed:admin
npm run seed:warehouse
npm run dev
```

The admin seed script prompts for name, email and password. Passwords are hashed with bcrypt. The default warehouse uses code `MAIN`.

Backend health check: http://localhost:5000/api/health

## 3. Configure and start the frontend (Terminal 2)
Open a second terminal at the project root:

```powershell
cd client
Copy-Item .env.example .env
notepad .env
npm install --include=optional
npm run dev
```

`client/.env` should contain:

```env
VITE_API_URL=http://localhost:5000/api
```

Open http://localhost:5173 and sign in with the admin credentials created in step 2. Create staff accounts from **Team**.

## 4. Enable Google Authenticator
1. Sign in and open **Security**.
2. Select **Set up Google Authenticator**.
3. In Google Authenticator, choose **Enter a setup key** (manual entry).
4. Account name: `InventreXX` (or the displayed account label); key: the manual setup key shown by the app; type: time-based.
5. Enter the six-digit code to verify and enable 2FA.
6. Next login requires password and the current six-digit authenticator code.

The TOTP secret is encrypted at rest using `TOTP_ENCRYPTION_KEY`. Keep that key safe: rotating it without re-encrypting stored secrets will make existing 2FA secrets unreadable. Recovery codes are not included in this build.

## 5. Main functions
- **Admin:** create/edit/archive products, add warehouses, stock IN/OUT/adjustment, transfer stock, create/assign tasks, manage users, view audit logs and reports.
- **Staff:** view catalogue and stock, record stock OUT, scan/lookup products, update assigned tasks, and use the AI assistant.
- **Inventory:** opening quantities create an opening-stock movement. Stock movements are recorded with user, date, warehouse and type.
- **Alerts:** dashboard and reports calculate low-stock and products expiring within 30 days from MongoDB records.
- **OpenAI assistant:** sends a bounded recent chat history plus a read-only inventory summary to OpenAI. It cannot perform database mutations.
- **GS1:** product records can store GTIN, barcode, lot/batch, serial and expiry. Lookup parses common GS1 AIs `(01)`, `(17)`, `(10)`, `(21)`; it is not a complete GS1 standards certification/parser.

## 6. Tests and build
Backend syntax checks and GS1 parser tests are included:

```powershell
cd server
npm test
```

Frontend production build:

```powershell
cd client
npm run build
```

Camera access requires localhost or HTTPS. Native browser barcode format support varies; manual barcode/SKU lookup is provided as a fallback.

## 7. MongoDB notes
- Stock IN/OUT and warehouse transfer use MongoDB transactions. MongoDB Atlas supports transactions on replica-set deployments. A standalone local MongoDB server may not.
- Do not delete or rename collections manually after the app is in use. Back up the Atlas database before schema/index changes.
- Existing product `sku` is globally unique. Warehouse transfer creates a destination-specific SKU and records the original SKU in `sourceSku`.

## 8. Deployment
Deploy `server/` to a Node host (Render, Railway, or similar) and `client/` to Vercel/Netlify. Set backend environment variables on the host; never commit `.env`. Set `CLIENT_URL` to the deployed frontend origin and frontend `VITE_API_URL` to the deployed backend `/api` URL. Use HTTPS, restrict Atlas Network Access, configure backups, monitor logs, and rotate credentials if any were ever committed or shared.



## 9. Automated notifications (email, WhatsApp and dashboard)
The automation layer is additive and keeps the existing MongoDB/Mongoose database. It includes persistent per-user dashboard notifications, low-stock and expiry checks, task assignment notifications, task reminders, stock-event webhooks, and a retryable MongoDB event outbox for n8n.

Add these optional variables to `server/.env` (or the backend host):

```env
AUTOMATION_ENABLED=true
RESEND_API_KEY=YOUR_RESEND_API_KEY
EMAIL_FROM=InventreXX <notifications@your-verified-domain.com>
WHATSAPP_TOKEN=YOUR_META_WHATSAPP_CLOUD_API_TOKEN
WHATSAPP_PHONE_NUMBER_ID=YOUR_WHATSAPP_PHONE_NUMBER_ID
WHATSAPP_DEFAULT_TO=8801XXXXXXXXX
N8N_WEBHOOK_URL=https://YOUR-N8N-HOST/webhook/inventrexx-events
N8N_WEBHOOK_SECRET=GENERATE_A_LONG_RANDOM_SECRET
```

- **Dashboard:** works with the MongoDB `notifications` collection once the backend is deployed. Admin and Staff have separate authenticated notification lists.
- **Email:** uses Resend's email API. Create an API key and verify the sender domain in Resend before setting `RESEND_API_KEY` and `EMAIL_FROM`.
- **WhatsApp:** uses Meta WhatsApp Cloud API. Add the Cloud API token and phone-number ID. Add a Staff member's WhatsApp number in Admin → Team; `WHATSAPP_DEFAULT_TO` is a fallback recipient for Admin notifications. Automated business-initiated messages may require approved WhatsApp message templates and recipient opt-in; the simple text message path is intended for eligible active customer-service windows.
- **n8n:** create a production Webhook trigger at the URL above. InventreXX sends signed events using `X-InventreXX-Secret` and an `Idempotency-Key`. Configure the same secret in n8n and make downstream actions idempotent. Failed webhook deliveries are retried with backoff; after 12 failed attempts they are marked failed in `eventoutboxes` for review.
- The scheduler checks low stock, expiry dates (within 30 days), and tasks due within 24 hours every five minutes. Duplicate reminders are suppressed per user and day.

The Gmail connector inside ChatGPT is not automatically an email credential for the deployed InventreXX server. Do not paste provider secrets into chat or commit them to Git. Configure secrets only in the hosting provider's environment-variable settings. If provider credentials are absent, dashboard notifications still work while external delivery remains disabled.

## 10. Production deployment checklist
1. Deploy `server/` as the backend service and set all required secrets (`MONGODB_URI`, `JWT_SECRET`, `TOTP_ENCRYPTION_KEY`, `CLIENT_URL`).
2. Deploy `client/` with `VITE_API_URL` pointing to the backend's `/api` URL.
3. Set `AUTOMATION_ENABLED=true` and add provider variables only after the respective provider accounts are authorized and configured.
4. Create the first admin using `npm run seed:admin` against the intended production database. Do not use sample credentials.
5. Verify `/api/health`, admin login, Staff permissions, stock movement, dashboard notifications, email, WhatsApp and webhook delivery in staging before live warehouse use.
6. Configure Atlas backups and restrict Network Access to the backend's required egress IPs. Rotate any secrets that were previously exposed.

## Known production hardening still required
This package is an integrated development release, not a certified production deployment. Before handling real warehouse operations, add and test recovery codes, password reset/email verification, formal automated integration tests against a staging Atlas replica set, a complete GS1-128/GS1 DataMatrix scanner compatibility matrix, backup/restore drills, and external monitoring. No real Atlas or OpenAI credentials are included.

## 11. Hosting configuration files
- `render.yaml` defines a Singapore-region Render free web service for the Express API. It intentionally uses `autoDeploy: false` until the first manual deployment is reviewed.
- For Vercel, import the repository and set the project Root Directory to `client`; Vercel detects Vite. `client/vercel.json` provides SPA route fallback. Set `VITE_API_URL` to the deployed Render API URL plus `/api`.
- Render requires `MONGODB_URI` and `CLIENT_URL` values before the backend can serve real requests. Other provider variables can be left empty until those services are configured.

## Integration work in this updated package
This ZIP adds persistent Admin/Staff dashboard notifications, optional Resend email and WhatsApp Cloud API delivery, task assignment alerts, scheduled low-stock/expiry/task reminders, a MongoDB event outbox with retrying n8n webhook delivery, WhatsApp phone fields for staff accounts, and Render/Vercel hosting configuration. These are code-level integrations; live external delivery requires valid provider credentials and a deployed backend. No passwords, API keys, or production tokens are embedded in this archive.
