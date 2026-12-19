# Wizz-Me Security & Disaster Recovery Runbook

## 1. Secrets Rotation SOP (Every 90 Days)
1. **JWT Access Secret (Zero-Downtime):**
   - Generate a 64-byte hex key: `openssl rand -hex 32`
   - In Render (`weechat-api` -> Environment): copy current `JWT_SECRET` to `JWT_SECRET_PREVIOUS`, set `JWT_SECRET` to the new value, and redeploy.
   - Wait 24 hours, then delete `JWT_SECRET_PREVIOUS`.
2. **TURN Credentials (`TURN_SECRET` / `TURN_CREDENTIAL`):**
   - Rotate credential in Metered.ca / Coturn (`/etc/turnserver.conf`), update `TURN_CREDENTIAL` / `TURN_SECRET` in Render, and redeploy.
3. **Cloudinary / Mail / Google OAuth Secrets:**
   - Rotate `CLOUDINARY_API_SECRET` and `SMTP_PASS` / `RESEND_API_KEY` from each provider dashboard and update Render environment variables.

## 2. MongoDB Atlas Security & Encryption at Rest
- Verify in **MongoDB Atlas -> Cluster -> Security / Overview** that **Encryption at Rest** (AWS/GCP/Azure managed keys) is enabled (enabled by default on Atlas M0+ clusters).
- Ensure **TLS/SSL in transit** (`mongodb+srv://`) is enforced and the backend DB user has `readWrite` restricted to the application database (`chat-app`) only.

## 3. Disaster Recovery (Backup & Restore Drill)
- **Automated Backups:** Upgrade from M0 to **M2+** on MongoDB Atlas when ready for managed Continuous Cloud Backups.
- **Manual Scheduled Snapshots (M0/Staging or pre-migration):**
  ```bash
  # Backup (run outside git repo, store encrypted offline)
  mongodump --uri="$MONGODB_URL" --gzip --archive=wizzme-backup-$(date +%F).gz

  # Restore to staging/recovery cluster
  mongorestore --uri="$RECOVERY_MONGODB_URL" --gzip --archive=wizzme-backup-YYYY-MM-DD.gz --drop
  ```
- **Restore Verification Checklist:**
  1. Restore backup into a test/recovery database.
  2. Verify document counts (`users`, `profiles`, `reports`, `supporttickets`, `admins`).
  3. Point a staging instance at the restored database and smoke-test login + profile fetch.

## 4. Crash & Error Monitoring
- `SENTRY_DSN` in Render enables non-blocking Sentry Envelope reporting for all HTTP `5xx` errors, `uncaughtException`, and `unhandledRejection` events via `backend/src/utils/monitoring.js` (PII/cookies excluded).
- Inspect structured JSON error logs in Render logs by filtering `"level":"error"` or `"requestId"`.
