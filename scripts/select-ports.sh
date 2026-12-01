#!/usr/bin/env bash
# Ports dynamiques : conserve le port hôte réellement réservé par un service compose
# actif (lu via `compose port`), sinon itère depuis le port du .env jusqu'au premier
# port libre ; réécrit .env si un port change.
set -euo pipefail
declare -F log >/dev/null 2>&1 || log() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
declare -F die >/dev/null 2>&1 || die() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }
PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
ENV_FILE="$PROJECT_DIR/.env"
PORT_RANGE=100
# exit 0 si le port est libre (bind test sur toutes les interfaces, comme rootlessport).
port_is_free() {
  node -e 'const n=require("net"),s=n.createServer();s.once("error",()=>process.exit(1));s.once("listening",()=>s.close(()=>process.exit(0)));s.listen(Number(process.argv[1]))' "$1" >/dev/null 2>&1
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

# Port hôte mappé par un service compose (vide si inactif). Jamais de statut non nul :
# sous set -euo pipefail, un `compose port` en échec ne doit pas quitter le script.
compose_host_port() {
  [ -n "${COMPOSE_FILE:-}" ] || return 0
  declare -p COMPOSE >/dev/null 2>&1 && [ "${#COMPOSE[@]}" -gt 0 ] || return 0
  local out
  out="$("${COMPOSE[@]}" -f "$COMPOSE_FILE" port "$1" "$2" 2>/dev/null || true)"
  printf '%s\n' "$out" | sed -n 's/.*:\([0-9][0-9]*\)$/\1/p' | head -n1
  return 0
}

# Choisit $1 (var) : port mappé du service actif, sinon premier port libre depuis la valeur courante.
pick_port() {
  local var=$1 svc=$2 internal=$3 current mapped chosen
  current="${!var}"
  mapped="$(compose_host_port "$svc" "$internal" || true)"
  if [ -n "$mapped" ]; then
    if [ "$mapped" != "$current" ]; then
      set_env_var "$var" "$mapped"
      log "🔌 $var=$mapped (réservé par le service $svc déjà actif)"
    fi
    export "$var=$mapped"
    return 0
  fi
  if port_is_free "$current"; then export "$var=$current"; return 0; fi
  chosen="$(find_free_port "$current")" || die "Aucun port libre entre $current et $((current + PORT_RANGE - 1))."
  log "🔌 Port $current occupé → $var=$chosen"
  set_env_var "$var" "$chosen"
  export "$var=$chosen"
}

select_dynamic_ports() {
  : "${PORT:=8081}" "${API_PORT:=3000}" "${DB_PORT:=5432}" "${REDIS_PORT:=6379}" "${HARVESTER_PORT:=3001}" "${CADDY_HTTP_PORT:=80}" "${CADDY_HTTPS_PORT:=443}"
  export PORT API_PORT DB_PORT REDIS_PORT HARVESTER_PORT CADDY_HTTP_PORT CADDY_HTTPS_PORT
  local old="$PORT $API_PORT $DB_PORT $REDIS_PORT $HARVESTER_PORT $CADDY_HTTP_PORT $CADDY_HTTPS_PORT" entry var svc int
  for entry in "DB_PORT database 5432" "REDIS_PORT redis 6379" "API_PORT backend self" "CADDY_HTTP_PORT caddy 80" "CADDY_HTTPS_PORT caddy 443"; do
    set -- $entry; var=$1; svc=$2; int=$3
    [ "$int" = self ] && int="${!var}"
    pick_port "$var" "$svc" "$int"
  done
  if [ -f "$PROJECT_DIR/.logs/web.pid" ] && kill -0 "$(cat "$PROJECT_DIR/.logs/web.pid")" 2>/dev/null; then
    log "🔌 PORT=$PORT conservé (serveur web actif)"
  else
    pick_port PORT __web 0
  fi
  if ! port_is_free "$HARVESTER_PORT"; then
    chosen="$(find_free_port "$HARVESTER_PORT")" || die "Aucun port libre pour HARVESTER_PORT ($HARVESTER_PORT..$((HARVESTER_PORT + PORT_RANGE - 1)))."
    log "🔌 Port $HARVESTER_PORT occupé → HARVESTER_PORT=$chosen"; set_env_var HARVESTER_PORT "$chosen"; export HARVESTER_PORT="$chosen"
  fi
  if [ "$old" != "$PORT $API_PORT $DB_PORT $REDIS_PORT $HARVESTER_PORT $CADDY_HTTP_PORT $CADDY_HTTPS_PORT" ]; then
    set_env_var CORS_ORIGINS "http://localhost:${PORT},http://127.0.0.1:${PORT}"
    set_env_var EXPO_PUBLIC_API_URL "http://localhost:${API_PORT}"
    export CORS_ORIGINS EXPO_PUBLIC_API_URL
  fi
  log "🔌 Ports : Web=$PORT API=$API_PORT DB=$DB_PORT Redis=$REDIS_PORT Harv=$HARVESTER_PORT HTTP=$CADDY_HTTP_PORT HTTPS=$CADDY_HTTPS_PORT"
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  COMPOSE_FILE="$PROJECT_DIR/compose.yaml"
  . "$PROJECT_DIR/scripts/compose-lib.sh"
  COMPOSE=()  # détection non fatale en standalone (sans moteur : on teste juste les ports)
  for cand in podman-compose "podman compose" "docker compose" docker-compose; do
    $cand version >/dev/null 2>&1 && { COMPOSE=($cand); break; }  # shellcheck disable=SC2086
  done
  set -a; . "$ENV_FILE"; set +a
  select_dynamic_ports
fi
