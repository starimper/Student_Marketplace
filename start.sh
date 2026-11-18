#!/bin/bash
# One-command local start (macOS): backend (Spring Boot, :8080) + frontend (Vite, :5173) + AI assistant.
# Usage:  ./start.sh        (or: bash start.sh)
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/student-marketplace"
FRONTEND="$ROOT/student-marketplace-main"

# --- Node.js -----------------------------------------------------------------
[ -x "$HOME/.local/node/bin/node" ] && export PATH="$HOME/.local/node/bin:$PATH"
command -v node >/dev/null || { echo "[ERROR] Node.js not found. Install it from https://nodejs.org"; exit 1; }

# --- Maven (downloaded once into ~/.m2 if not installed) ----------------------
MVN="$(command -v mvn || true)"
if [ -z "$MVN" ]; then
  MVN_VER=3.9.9
  MVN_HOME="$HOME/.m2/apache-maven-$MVN_VER"
  if [ ! -x "$MVN_HOME/bin/mvn" ]; then
    echo "[INFO] Maven not found, downloading Apache Maven $MVN_VER ..."
    curl -fsSL "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/$MVN_VER/apache-maven-$MVN_VER-bin.tar.gz" \
      | tar -xz -C "$HOME/.m2"
  fi
  MVN="$MVN_HOME/bin/mvn"
fi
MVN_ARGS=(-q)
[ -f "$ROOT/.maven-settings.xml" ] && MVN_ARGS+=(-s "$ROOT/.maven-settings.xml")

# --- Backend ------------------------------------------------------------------
if [ ! -f "$BACKEND/.env" ]; then
  echo "[ERROR] $BACKEND/.env not found. Copy .env.example to .env and set JWT_SECRET and OPENROUTER_API_KEY."
  exit 1
fi
if lsof -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "[WARN] Port 8080 is busy - assuming the backend is already running."
else
  # PostgreSQL running? otherwise use the in-memory H2 database (dev profile)
  if ! lsof -iTCP:5432 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "[INFO] PostgreSQL is not running -> using H2 in-memory database (dev profile)."
    MVN_ARGS+=(-Dspring-boot.run.profiles=dev)
  fi
  echo "[INFO] Starting backend on http://localhost:8080 (log: student-marketplace/backend-log.txt) ..."
  (cd "$BACKEND" && set -a && . ./.env && set +a && "$MVN" "${MVN_ARGS[@]}" spring-boot:run > backend-log.txt 2>&1) &
  BACKEND_PID=$!
  trap 'kill $BACKEND_PID 2>/dev/null; pkill -f "com.studentmarketplace.MarketplaceApplication" 2>/dev/null' EXIT
fi

# --- Frontend -----------------------------------------------------------------
cd "$FRONTEND"
[ -f .env ] || cp .env.example .env
[ -d node_modules ] || npm install
# copied/zipped node_modules lose the executable bit -> "Permission denied"
chmod +x node_modules/.bin/* node_modules/@esbuild/*/bin/esbuild 2>/dev/null || true
# files from a downloaded zip carry the macOS quarantine flag -> "bad interpreter: Operation not permitted"
xattr -dr com.apple.quarantine node_modules 2>/dev/null || true

echo "[INFO] Waiting for backend ..."
for i in $(seq 1 90); do
  curl -s http://localhost:8080/actuator/health >/dev/null 2>&1 && break
  sleep 2
done
echo "[INFO] Open http://localhost:5173 , log in, and press the \"AI-ассистент\" button (bottom right)."
(sleep 3 && open http://localhost:5173) &
node node_modules/vite/bin/vite.js
