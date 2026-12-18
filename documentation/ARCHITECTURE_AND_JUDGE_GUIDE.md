# ReLoop Market — Architecture, ER Diagram, SDG Impact & Judge Guide

## 1. Logical System Architecture

```mermaid
flowchart LR
    UI["React 18 + Vite UI\n(React Router, Axios, Recharts)"] -->|REST + Bearer JWT| SEC["Spring Security 7\n(JWT Filter + BCrypt + RBAC)"]
    SEC --> CTRL["REST Controllers\n(Validation + DTOs)"]
    CTRL --> SVC["Service Layer\n(@Transactional Business Rules)"]
    SVC --> REPO["Spring Data JPA\n(Pessimistic Locking & Specs)"]
    REPO --> DB[("MySQL 8+\nloopora schema")]
```

## 2. Entity-Relationship Diagram (MySQL)

```mermaid
erDiagram
    users ||--o| business_profiles : has
    users ||--o{ materials : supplies
    materials ||--o{ material_images : contains
    materials ||--o{ material_requests : receives
    users ||--o{ material_requests : submits
    material_requests ||--o{ request_negotiations : tracks
    material_requests ||--o| exchanges : creates
    exchanges ||--o| handover_proofs : has
    exchanges ||--o{ exchange_verifications : audited_by
    materials ||--o{ listing_flags : receives
    users ||--o{ notifications : receives
```

## 3. Key Java Classes Explained (For Hackathon Judges)

1. **`MaterialService.java`**:
   - Enforces prohibited/hazardous material screening (`PROHIBITED_TERMS` check returning HTTP `422`).
   - Uses Spring Data JPA `Specification<Material>` for dynamic multi-filter server-side search and pagination.
   - Blocks edits once quantities are reserved or committed to an active exchange (`409 Conflict`).
2. **`RequestService.java`**:
   - Separates `MaterialRequest` (negotiation lifecycle) from `Exchange` (committed reservation).
   - Appends every initial offer, counter-offer, acceptance, and rejection to `request_negotiations` so negotiation history is never overwritten.
   - Uses `materialRepository.findByIdForUpdate(id)` (`PESSIMISTIC_WRITE` row lock) inside `@Transactional` when accepting a request to guarantee two buyers cannot reserve the same remaining stock.
3. **`ExchangeService.java`**:
   - Coordinates pickup scheduling (`RESERVED` -> `SCHEDULED`) and two-party handover confirmation (`SUPPLIER_HANDED_OVER` / `BUYER_COLLECTED` -> `COMPLETED`).
   - Compares supplier-confirmed and buyer-confirmed quantities; if they differ, automatically marks `discrepancyDetected = true` and transitions the exchange to `DISPUTED` for verifier resolution.
4. **`ModerationAndVerificationService.java`**:
   - Handles community flagging of questionable listings (`FLAGGED`) and verifier moderation (`APPROVE_LISTING` or `REJECT_LISTING` -> `SUSPENDED`).
   - Records `ExchangeVerification` audits and restores reserved stock if a disputed exchange is rejected.
5. **`ReportAndDashboardService.java`**:
   - Computes real-time metrics directly from MySQL records.
   - Strictly separates `totalListedQuantity`, `totalReservedQuantity`, `totalCompletedQuantity`, and `totalVerifiedQuantity` (only `VERIFIED` exchanges count toward verified reuse).
6. **`SecurityConfig.java` & `JwtTokenProvider.java`**:
   - Stateless JWT authentication with HS256 signing, BCrypt password hashing, CORS configuration, and method-level `@PreAuthorize` role enforcement (`SUPPLIER`, `BUYER`, `NETWORK_VERIFIER`).

## 4. Key React Components Explained

- **`AuthContext.jsx` & `ProtectedRoute.jsx`**: Persist JWT and user session, validate `/api/auth/me` on load, and enforce role-specific routing.
- **`AppLayout.jsx`**: Responsive dark-forest-green sidebar dashboard shell with role badges and live notification dropdown backed by `/api/notifications`.
- **`RequestsNegotiationPage.jsx`**: Split-pane negotiation workspace rendering the `request_negotiations` audit timeline and turn-aware Accept / Counter / Reject controls.
- **`ExchangeManagementPage.jsx`**: Full exchange lifecycle manager with pickup scheduling modal, handover proof file upload, quantity confirmation, and verifier resolution modal.
- **`ReportsAnalyticsPage.jsx`**: Interactive Recharts BarChart, PieChart, and AreaChart connected to `/api/reports/circularity`, plus CSV export via `/api/reports/circularity/export`.

## 5. SDG 12 & SDG 9 Measurement Report

- **SDG 12 (Responsible Consumption and Production)** & **SDG 9 (Industry, Innovation and Infrastructure)**:
  - **Metric Definitions**:
    - *Listed Quantity*: Total material quantity published by suppliers.
    - *Reserved Quantity*: Quantity locked by accepted `Exchange` records not yet finalized.
    - *Completed Quantity*: Quantity confirmed by both supplier and buyer awaiting final verifier sign-off.
    - *Verified Quantity*: Quantity independently verified (`ExchangeStatus.VERIFIED`) via `ExchangeVerification`.
  - **Limitations & Disclosure**: Platform metrics count actual recorded events and quantities in MySQL only. The application does not claim unverified lifecycle carbon emissions savings without external material-specific LCA factors.
