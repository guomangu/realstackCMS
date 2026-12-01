#!/usr/bin/env bash
# Ports dynamiques : itère à partir du port défini dans .env pour trouver le
# premier port libre, puis réécrit .env (sourcé par start.sh).
set -euo pipefail

declare -F log >/dev/null 2>&1 || log() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
declare -F die >/dev/null 2>&1 || die() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
ENV_FILE="$PROJECT_DIR/.env"
PORT_RANGE=100

# exit 0 si le port est libre (bind test sur toutes les interfaces).
port_is_free() {
  node -e '
    const net = require("net")
    const s = net.createServer()
    s.once("error", () => process.exit(1))
    s.once("listening", () => s.close(() => process.exit(0)))
    s.listen(Number(process.argv[1]))
  ' "$1" >/dev/null 2>&1
}

find_free_port() {
  local start=$1 p
  for ((p = start; p < start + PORT_RANGE; p++)); do
    if port_is_free "$p"; then echo "$p"; return 0; fi
  done
  return 1
}

set_env_var() {
  local key=$1 value=$2
  if grep -q "^${key}=" "$ENV_FILE"; then
    sed -i "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
  else
    printf '%s=%s\n' "$key" "$value" >> "$ENV_FILE"
  fi
}

# Pour chaque port de .env occupé, itère vers le haut ; réécrit .env et exporte.
select_dynamic_ports() {
  : "${PORT:=8081}" "${API_PORT:=3000}" "${DB_PORT:=5432}" "${REDIS_PORT:=6379}" "${HARVESTER_PORT:=3001}"
  export PORT API_PORT DB_PORT REDIS_PORT HARVESTER_PORT
  local vars=(PORT API_PORT DB_PORT REDIS_PORT HARVESTER_PORT)
  local v start chosen changed=0
  for v in "${vars[@]}"; do
    start="${!v}"
    port_is_free "$start" && continue
    chosen="$(find_free_port "$start")" || die "Aucun port libre entre $start et $((start + PORT_RANGE - 1))."
    log "🔌 Port $start occupé → $v=$chosen"
    set_env_var "$v" "$chosen"
    export "$v=$chosen"
    changed=1
  done
  if [ "$changed" -eq 1 ]; then
    set_env_var CORS_ORIGINS "http://localhost:${PORT},http://127.0.0.1:${PORT}"
    set_env_var EXPO_PUBLIC_API_URL "http://localhost:${API_PORT}"
    export CORS_ORIGINS EXPO_PUBLIC_API_URL
  fi
  log "🔌 Ports : Expo=$PORT API=$API_PORT DB=$DB_PORT Redis=$REDIS_PORT Harvester=$HARVESTER_PORT"
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  set -a; . "$ENV_FILE"; set +a
  select_dynamic_ports
fi
