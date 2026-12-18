# MATLOOP — Materials deserve another life.

MATLOOP is a full-stack B2B reusable materials marketplace connecting suppliers (manufacturers, event organizers, facilities) with buyers, repair workshops, and community reuse partners—backed by **React + Vite + BootStrap CSS , **Java 21 + Spring Boot**, **Spring Security JWT**, and **MySQL**.

---

## Project Structure

```text
Loopora/
├── backend/loopora-backend/   # Spring Boot REST API, JPA Entities, JWT Security, Services
├── frontend/                  # MATLOOP React + Vite + Tailwind + Framer Motion + Recharts
│   └── src/
│       ├── assets/            # Material visual artwork generator
│       ├── components/        # Navbar, Footer, Button, MaterialCard, Marquee, ScrollReveal, PageTransition
│       ├── layouts/           # PublicLayout, DashboardLayout
│       ├── pages/             # Home, Marketplace, HowItWorks, Businesses, About, Auth & Dashboards
│       ├── services/          # Axios API service layer (api, authService, materialService, exchangeService, reportService)
│       ├── context/           # AuthContext
│       └── utils/             # Domain constants and formatters
├── database/                  # MySQL schema.sql and seed.sql
├── postman/                   # Postman collection (happy-path & negative/error cases)
└── documentation/             # Architecture, ER diagram & judge guide
```

---

## 1. MySQL Setup

Start MySQL and create the `loopora` database and user:

```bash
mysql.server start
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS loopora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE USER IF NOT EXISTS 'reloop_user'@'localhost' IDENTIFIED BY 'ReLoop@2026'; GRANT ALL PRIVILEGES ON loopora.* TO 'reloop_user'@'localhost'; FLUSH PRIVILEGES;"
```

---

## 2. Run the Backend (Spring Boot)

```bash
cd backend/loopora-backend
DB_USERNAME=reloop_user DB_PASSWORD="ReLoop@2026" ./mvnw spring-boot:run
```

Backend runs on **http://localhost:8080**. On first startup against an empty database, `DataSeeder.java` populates demo accounts, materials, an active negotiation, a scheduled exchange, a verified exchange, and an open flag.

OpenAPI / Swagger documentation:
- Swagger UI: **http://localhost:8080/swagger-ui.html**
- OpenAPI YAML Spec: **http://localhost:8080/v3/api-docs**

Run backend automated tests:
```bash
cd backend/loopora-backend
./mvnw test
```

---

## 3. Run the Frontend (MATLOOP React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173** and proxies `/api` requests to `http://localhost:8080`.

Build production bundle:
```bash
cd frontend
npm run build
```

---

## 4. Seeded Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Supplier** | `supplier@reloop.market` | `Demo@1234` |
| **Buyer** | `buyer@reloop.market` | `Demo@1234` |
| **Network Verifier** | `verifier@reloop.market` | `Demo@1234` |
