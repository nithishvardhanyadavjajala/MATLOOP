#!/usr/bin/env zsh
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Starting MySQL..."
mysql.server start || true

echo "Starting Spring Boot backend (port 8080)..."
(cd "$ROOT_DIR/backend/loopora-backend" && ./mvnw spring-boot:run) &
BACK_PID=$!

echo "Starting MATLOOP React frontend (port 5173)..."
(cd "$ROOT_DIR/frontend" && npm run dev) &
FRONT_PID=$!

trap 'echo "Stopping servers..."; kill $BACK_PID $FRONT_PID 2>/dev/null || true; exit 0' INT TERM

echo "MATLOOP is starting:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:8080"
echo "Press Ctrl+C to stop both."

wait $BACK_PID $FRONT_PID
