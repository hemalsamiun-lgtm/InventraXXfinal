# InventreXX automation integrations

The Express backend includes dashboard notifications and scheduled checks. Optional delivery providers are configured in `server/.env` or the hosting environment:

- Resend: `RESEND_API_KEY`, `EMAIL_FROM` (sender domain must be verified in Resend)
- WhatsApp Cloud API: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`; Staff phone numbers are set in Admin → Team. `WHATSAPP_DEFAULT_TO` is an Admin fallback recipient.
- n8n: `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`. The backend queues event records in MongoDB's `eventoutboxes` collection and retries webhook delivery. Configure an n8n production Webhook node to accept POST JSON and validate the `X-InventreXX-Secret` header. Use the `Idempotency-Key` header to avoid duplicate downstream actions.

No credentials are included. Do not commit secrets to Git or paste them into chat.
