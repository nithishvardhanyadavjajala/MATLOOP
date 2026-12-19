# Frontend Setup Guide — MATLOOP React App

## Technology Stack
- React 18 + Vite 6 + React Router 6
- Tailwind CSS v4 (`#F3ECE9` Warm Ivory, `#234E4B` Deep Teal, `#A8E63A` Lime Accent, `#171B19` Text Ink, `#E8E5DF` Muted Surface)
- Framer Motion (`prefers-reduced-motion` compliant)
- `i18next` + `react-i18next` (English `en`, Telugu `te`, Hindi `hi` with persisted selection)
- `leaflet` + `react-leaflet` (OpenStreetMap zone maps + Haversine straight-line distance disclosure)
- Axios (JWT + automatic refresh token rotation + `Accept-Language` header)
- Recharts (Circularity charts + CSV/PDF export)

## Run Commands
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`**. Vite proxies `/api` requests to `http://127.0.0.1:8080`.

## Production Build Check
```bash
cd frontend
npm run build
```
