#!/usr/bin/env bash
# Attentes de démarrage (sourcé par start.sh) : API /health puis site web.
set -euo pipefail

declare -F log >/dev/null 2>&1 || log() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }

# exit 0 si l'API répond "status":"ok" sur $1 dans le délai (s) $2.
wait_api_health() {
  local api_port=$1 timeout="${2:-300}" interval=2 ticks body
  ticks=$(( timeout / interval ))
  printf '⏳ Attente de l’API sur http://127.0.0.1:%s/health (max %s s)' "$api_port" "$timeout"
  for _ in $(seq 1 "$ticks"); do
    body="$(curl -fsS --max-time 2 "http://127.0.0.1:${api_port}/health" 2>/dev/null)" || { printf '.'; sleep "$interval"; continue; }
    if [[ "$body" =~ \"status\"[[:space:]]*:[[:space:]]*\"ok\" ]]; then echo ' ✔'; return 0; fi
    printf '.'; sleep "$interval"
  done
  echo
  return 1
}

# exit 0 si le site statique répond HTTP 200 sur $1 dans le délai (s) $2.
wait_web() {
  local port=$1 timeout="${2:-60}" interval=1 ticks
  ticks=$(( timeout / interval ))
  printf '⏳ Attente du site sur http://127.0.0.1:%s (max %s s)' "$port" "$timeout"
  for _ in $(seq 1 "$ticks"); do
    if curl -fsS --max-time 2 "http://127.0.0.1:${port}/" >/dev/null 2>&1; then echo ' ✔'; return 0; fi
    printf '.'; sleep "$interval"
  done
  echo
  return 1
}
