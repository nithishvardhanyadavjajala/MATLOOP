# MATLOOP — Materials deserve another life.

MATLOOP is a full-stack B2B reusable materials marketplace connecting businesses with surplus reusable inventory through trusted discovery, structured negotiation, direct material-for-material exchange, delivery tracking with 6-digit OTP verification, and verified circularity reporting—backed by **React + Vite + Tailwind CSS + Framer Motion + Leaflet + i18next**, **Java 21 + Spring Boot**, **Spring Security JWT (Access + Refresh Rotation)**, and **MySQL**.

---

## Project Structure

```text
Loopora/
├── backend/loopora-backend/   # Spring Boot REST API, JPA Entities, Scheduler, Email Outbox, Stripe Test Mode
├── frontend/                  # MATLOOP React + Vite + Tailwind CSS + OpenStreetMap + i18next (EN/TE/HI)
├── database/                  # MySQL schema.sql and seed.sql
├── postman/                   # Postman collection
├── documentation/             # Architecture & Judge Guide
├── MATLOOP_IMPLEMENTATION_AUDIT.md
├── API_ENDPOINT_AUDIT.md
├── API_INTEGRATION_MATRIX.md
├── DATABASE_SCHEMA.md
├── DATABASE_RELATIONSHIPS.md
├── SCHEDULER_DESIGN.md
├── EMAIL_NOTIFICATION_DESIGN.md
├── DELIVERY_OTP_DESIGN.md
├── STRIPE_TEST_MODE_SETUP.md
├── FRONTEND_SETUP.md
├── BACKEND_SETUP.md
└── TESTING_REPORT.md
```

---

## 1. Quick Start

### MySQL + Environment Setup
1. Copy `backend/loopora-backend/.env.example` to `backend/loopora-backend/.env` and fill in your local MySQL credentials (`DB_NAME=loopora_db`, `DB_USERNAME`, `DB_PASSWORD`) and `JWT_SECRET`.
2. Start MySQL:
   ```bash
   mysql.server start
   ```

### Run Backend (Spring Boot on port 8080)
```bash
cd backend/loopora-backend
./mvnw spring-boot:run
```
- Swagger UI: **http://localhost:8080/swagger-ui.html**
- OpenAPI Spec: **http://localhost:8080/v3/api-docs**
- Run automated backend tests:
  ```bash
  cd backend/loopora-backend
  ./mvnw test
  ```

### Run Frontend (Vite + React on port 5173)
```bash
cd frontend
npm install
npm run dev
```
Build production bundle:
```bash
cd frontend
npm run build
```

---

## 2. Single-Account Workspaces & Demo Accounts

Every business organization account unlocks both **Buyer** and **Supplier** workspaces (`POST /api/auth/switch-workspace` / sidebar Workspace Switcher). **Network Verifier** accounts remain strictly isolated and cannot be self-registered publicly.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Supplier / Business** | `supplier@reloop.market` | `Demo@1234` |
| **Buyer / Business** | `buyer@reloop.market` | `Demo@1234` |
| **Network Verifier** | `verifier@reloop.market` | `Demo@1234` |
