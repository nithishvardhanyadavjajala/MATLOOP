# Backend Setup Guide — MATLOOP (`loopora-backend`)

## Prerequisites
- Java 21+ (`java -version`)
- MySQL 8.x (`mysql --version`)
- Maven Wrapper (`./mvnw` included in `backend/loopora-backend`)

## Environment Configuration
1. Copy `backend/loopora-backend/.env.example` to `backend/loopora-backend/.env` (excluded from Git via `.gitignore`).
2. Configure required database and JWT variables:
   - `DB_HOST`, `DB_PORT`, `DB_NAME` (default `loopora_db`), `DB_USERNAME`, `DB_PASSWORD`
   - `JWT_SECRET` (minimum 32 characters for HMAC-SHA signing)
3. Optional integrations (safe to disable or leave blank without crashing startup):
   - **Gmail SMTP:** Set `EMAIL_ENABLED=true`, `EMAIL_USER`, `EMAIL_PASS` (App Password). Set `EMAIL_ENABLED=false` to skip external email dispatch while preserving `email_outbox` records.
   - **Stripe Test Mode:** Set `STRIPE_ENABLED=true`, `STRIPE_PUBLISHABLE_KEY` (`pk_test_*`), `STRIPE_SECRET_KEY` (`sk_test_*`), and `STRIPE_WEBHOOK_SECRET` (`whsec_*`).
4. **Media & Proof Storage:** Stored securely in MySQL `stored_files` (`LONGBLOB`) with `uploads/` legacy fallback. Handover verification proofs enforce `privateAccess=true` (authenticated exchange participants & Network Verifiers only). Cloudinary is intentionally unused.

## Run Commands
```bash
mysql.server start
cd backend/loopora-backend
./mvnw spring-boot:run
```
API docs: `http://localhost:8080/swagger-ui.html` and `http://localhost:8080/v3/api-docs`.
