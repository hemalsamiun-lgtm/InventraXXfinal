# InventreXX automation integration status

## Implemented in this source package
- Persistent MongoDB-backed Admin/Staff notifications with user-scoped read and mark-read APIs.
- Admin low-stock alerts after stock movements and on scheduled inventory checks.
- Expiry notifications at 30-day, 7-day and 1-day milestones.
- Staff task-assignment notifications and reminders for tasks due within 24 hours.
- Optional Resend email and Meta WhatsApp Cloud API delivery adapters.
- Optional n8n webhook event integration backed by a MongoDB outbox with idempotency and retry/backoff.
- Admin Team form accepts an optional Staff WhatsApp phone number.
- Render Blueprint and Vercel SPA routing/build configuration.

## Checks performed
- Backend JavaScript syntax checks: passed.
- Backend unit tests: 3 passed (GS1 parser and TOTP vector).
- MongoDB Atlas connection was verified through the connected Atlas integration. Existing `inventrexx` database has two user records (one active Admin and one active Staff), plus existing audit logs. Product, warehouse, task and stock-movement collections were empty at audit time.

## Not yet live / requires provider authorization and secrets
- This source package has not been deployed by this build step.
- Vercel team access is now authorized. Six Vercel projects were found; five similarly named projects point to the same GitHub repository (`samiun22/InventraXXfinal`), so avoid creating more duplicates.
- The existing `inventra-x-xfinal` Vercel project's `VITE_API_URL` production/preview variable is blank. Its latest deployment is READY, but the frontend is not configured with a backend API URL through that variable.
- The GitHub repository is linked to Vercel, but the GitHub write/commit connector is not available in this session, so the modified source has not been pushed to the repository.
- Render deployment access/service details were not available to this session; the Render app was surfaced for connection, but no verified backend service URL was retrieved.
- The Atlas project has a running free cluster and an existing `inventrexx` database. The application runtime still needs a database URI credential stored in the backend host's secret environment settings.
- Resend API key + verified sender domain are needed for live email delivery.
- Meta WhatsApp Cloud API token, phone-number ID, recipient phone number and any required approved message templates/opt-in are needed for WhatsApp delivery.
- n8n production webhook URL and shared secret are optional; internal dashboard notifications and scheduled checks do not depend on n8n.
- Frontend production build was not run because the package registry was unreachable during dependency installation (`EAI_AGAIN`). Re-run `npm ci` and `npm run build` when network access is available.

## Important
Do not run `seed:admin` against the existing database without checking the current administrator account. The database already contained an active Admin and an active Staff account at audit time. No existing records were deleted or modified by this audit.
