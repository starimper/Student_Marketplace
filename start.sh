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
  # First run: create a local .env with a fresh random JWT secret (never commit this file).
  echo "[INFO] $BACKEND/.env not found -> creating it from .env.example with a random JWT_SECRET."
  JWT="$(openssl rand -hex 32)"
  ADMIN_PW="Admin-$(openssl rand -hex 6)"
  sed -e "s|^JWT_SECRET=.*|JWT_SECRET=$JWT|" -e "s|^DB_PASSWORD=.*|DB_PASSWORD=marketplace|" \
      -e "s|^ADMIN_EMAIL=.*|ADMIN_EMAIL=admin@kbtu.kz|" -e "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$ADMIN_PW|" \
    "$BACKEND/.env.example" > "$BACKEND/.env"
  echo "[INFO] Local administrator for the admin panel: admin@kbtu.kz (password: ADMIN_PASSWORD in $BACKEND/.env)."
  echo "[INFO] AI assistant: put your key into OPENROUTER_API_KEY in $BACKEND/.env (optional)."
fi
# Free ports: another copy of the project may already use 8080 / 5173.
free_port() { local p=$1; while lsof -iTCP:$p -sTCP:LISTEN >/dev/null 2>&1; do p=$((p+1)); done; echo $p; }
BACKEND_PORT=$(free_port 8080)
FRONTEND_PORT=$(free_port 5173)
[ "$BACKEND_PORT" != 8080 ] && echo "[WARN] Port 8080 is busy (another app?) -> backend uses $BACKEND_PORT."
[ "$FRONTEND_PORT" != 5173 ] && echo "[WARN] Port 5173 is busy -> frontend uses $FRONTEND_PORT."

# Stop only the processes this script started (never another copy of the app).
kill_tree() { local pid=$1; for c in $(pgrep -P "$pid" 2>/dev/null); do kill_tree "$c"; done; kill "$pid" 2>/dev/null; }

# PostgreSQL running? otherwise use the in-memory H2 database (dev profile)
if ! lsof -iTCP:5432 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "[INFO] PostgreSQL is not running -> using H2 in-memory database (dev profile)."
  MVN_ARGS+=(-Dspring-boot.run.profiles=dev)
fi
echo "[INFO] Starting backend on http://localhost:$BACKEND_PORT (log: student-marketplace/backend-log.txt) ..."
(cd "$BACKEND" && set -a && . ./.env && set +a \
  && PORT=$BACKEND_PORT CORS_ORIGINS="http://localhost:$FRONTEND_PORT,${CORS_ORIGINS:-}" \
     "$MVN" "${MVN_ARGS[@]}" spring-boot:run > backend-log.txt 2>&1) &
BACKEND_PID=$!
trap 'kill_tree $BACKEND_PID' EXIT

# --- Frontend -----------------------------------------------------------------
cd "$FRONTEND"
[ -f .env ] || cp .env.example .env
[ -d node_modules ] || npm install
# copied/zipped node_modules lose the executable bit -> "Permission denied"
chmod +x node_modules/.bin/* node_modules/@esbuild/*/bin/esbuild 2>/dev/null || true
# files from a downloaded zip carry the macOS quarantine flag -> "bad interpreter: Operation not permitted"
xattr -dr com.apple.quarantine node_modules 2>/dev/null || true

echo "[INFO] Waiting for backend (first start downloads Maven dependencies, ~1-3 min) ..."
for i in $(seq 1 120); do
  curl -s http://localhost:$BACKEND_PORT/actuator/health >/dev/null 2>&1 && break
  if ! kill -0 $BACKEND_PID 2>/dev/null; then
    echo "[ERROR] Backend stopped. See student-marketplace/backend-log.txt"; exit 1
  fi
  sleep 2
done
echo "[INFO] Open http://localhost:$FRONTEND_PORT , register an account and try Feed, AI, search, the RU/KZ/EN switch and dark mode."
echo "[INFO] Admin panel: sign in as ADMIN_EMAIL / ADMIN_PASSWORD from student-marketplace/.env and open /admin."
(sleep 3 && open http://localhost:$FRONTEND_PORT) &
BACKEND_URL="http://localhost:$BACKEND_PORT" node node_modules/vite/bin/vite.js --port $FRONTEND_PORT --strictPort
