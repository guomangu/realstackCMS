#!/usr/bin/env bash
# Ports dynamiques : port du service actif conservé (`compose port`), sinon itération depuis le .env (hors ports retenus).
set -euo pipefail
declare -F log >/dev/null 2>&1 || log() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
declare -F die >/dev/null 2>&1 || die() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }
PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
ENV_FILE="$PROJECT_DIR/.env"
PORT_RANGE=100
declare -A USED_PORTS=()
. "$PROJECT_DIR/scripts/sync-urls.sh"
. "$PROJECT_DIR/scripts/port-selection-helpers.sh"

select_dynamic_ports() {
  : "${PORT:=8081}" "${API_PORT:=3000}" "${DB_PORT:=5432}" "${REDIS_PORT:=6379}" "${HARVESTER_PORT:=3001}" "${CADDY_HTTP_PORT:=80}" "${CADDY_HTTPS_PORT:=443}"
  export PORT API_PORT DB_PORT REDIS_PORT HARVESTER_PORT CADDY_HTTP_PORT CADDY_HTTPS_PORT
  local old_port=$PORT old_api=$API_PORT
  local old="$PORT $API_PORT $DB_PORT $REDIS_PORT $HARVESTER_PORT $CADDY_HTTP_PORT $CADDY_HTTPS_PORT"
  local entry var svc int
  for entry in "DB_PORT database 5432" "REDIS_PORT redis 6379" "API_PORT backend self" "CADDY_HTTP_PORT caddy 80" "CADDY_HTTPS_PORT caddy 443" "HARVESTER_PORT __harv 0"; do
    set -- $entry; var=$1; svc=$2; int=$3
    if [ "$int" = self ]; then int="${!var}"; fi
    pick_port "$var" "$svc" "$int"
  done
  if [ -f "$PROJECT_DIR/.logs/web.pid" ] && kill -0 "$(cat "$PROJECT_DIR/.logs/web.pid")" 2>/dev/null; then
    log "🔌 PORT=$PORT conservé (serveur web actif)"
    USED_PORTS[$PORT]=1
  else
    pick_port PORT __web 0
  fi
  ensure_cors_localhost   # idempotent : ajoute localhost:$PORT / 127.0.0.1:$PORT s'il manque (jamais de suppression)
  if [ "$old" != "$PORT $API_PORT $DB_PORT $REDIS_PORT $HARVESTER_PORT $CADDY_HTTP_PORT $CADDY_HTTPS_PORT" ]; then
    sync_derived_env "$old_port" "$old_api"
  fi
  export CORS_ORIGINS="$(env_value CORS_ORIGINS)" EXPO_PUBLIC_API_URL="$(env_value EXPO_PUBLIC_API_URL)"
  log "🔌 Ports : Web=$PORT API=$API_PORT DB=$DB_PORT Redis=$REDIS_PORT Harv=$HARVESTER_PORT HTTP=$CADDY_HTTP_PORT HTTPS=$CADDY_HTTPS_PORT"
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  COMPOSE_FILE="$PROJECT_DIR/compose.yaml"
  . "$PROJECT_DIR/scripts/compose-lib.sh"
  COMPOSE=()  # détection non fatale en standalone (sans moteur : on teste juste les ports)
  for cand in podman-compose "podman compose" "docker compose" docker-compose; do
    if $cand version >/dev/null 2>&1; then COMPOSE=($cand); break; fi  # shellcheck disable=SC2086
  done
  set -a; . "$ENV_FILE"; set +a
  select_dynamic_ports
fi
