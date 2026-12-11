#!/usr/bin/env bash
# Prépare .env, les volumes locaux et le frontend (sourcé par start.sh).
set -euo pipefail

declare -F log >/dev/null 2>&1 || log() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
declare -F die >/dev/null 2>&1 || die() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
. "$PROJECT_DIR/scripts/environment-secrets.sh"

load_env() {
  if [ ! -f "$PROJECT_DIR/.env" ]; then
    if [ -f "$PROJECT_DIR/.env.example" ]; then cp "$PROJECT_DIR/.env.example" "$PROJECT_DIR/.env"
    else create_default_env
    fi
  fi
  chmod 600 "$PROJECT_DIR/.env" 2>/dev/null || true
  set -a
  # shellcheck disable=SC1091
  . "$PROJECT_DIR/.env"
  set +a

  API_PORT="${API_PORT:-3000}"
  PORT="${PORT:-8081}"
  export API_PORT PORT
  if [ -z "${DATABASE_URL:-}" ]; then
    export DATABASE_URL="postgres://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD:-postgres_password}@database:5432/${POSTGRES_DB:-universal_db}"
  fi
  if [ -z "${AUTH_SECRET:-}" ] || [ "${AUTH_SECRET}" = "super_secret_changeme_for_production" ]; then
    persist_auth_secret
  fi
  # Token admin CMS d'amorçage (backend uniquement, jamais frontend/.env).
  if [ -z "${CMS_BOOTSTRAP_ADMIN_TOKEN:-}" ]; then
    local bootstrap
    bootstrap="rsk_ai_$(generate_secret | tr -d '=' | tr '+/' '-_' | head -c 43)"
    local env_path="$PROJECT_DIR/.env"
    if grep -q '^CMS_BOOTSTRAP_ADMIN_TOKEN=' "$env_path"; then
      sed -i "s|^CMS_BOOTSTRAP_ADMIN_TOKEN=.*|CMS_BOOTSTRAP_ADMIN_TOKEN=${bootstrap}|" "$env_path"
    else
      printf '\nCMS_BOOTSTRAP_ADMIN_TOKEN=%s\n' "$bootstrap" >> "$env_path"
    fi
    export CMS_BOOTSTRAP_ADMIN_TOKEN="$bootstrap"
    log "🔑 CMS_BOOTSTRAP_ADMIN_TOKEN aléatoire généré et enregistré dans .env."
  fi
  mkdir -p "$PROJECT_DIR/data/postgres" "$PROJECT_DIR/data/redis" "$PROJECT_DIR/data/media"
}

prepare_frontend() {
  [ -d "$PROJECT_DIR/frontend" ] || die "Dossier frontend introuvable."
  (
    cd "$PROJECT_DIR/frontend"
    grep -E '^(EXPO_PUBLIC_[A-Za-z0-9_]+|PORT)=' "$PROJECT_DIR/.env" > .env.tmp || true
    mv .env.tmp .env

    local marker="node_modules/.package-lock.json"
    local root_marker="$PROJECT_DIR/node_modules/.package-lock.json"
    if [ -x "$PROJECT_DIR/node_modules/.bin/expo" ]; then
      :
    elif [ -d "$PROJECT_DIR/node_modules" ] && [ -x node_modules/.bin/expo ] \
      && [ -f "$root_marker" ] && [ ! "$PROJECT_DIR/package-lock.json" -nt "$root_marker" ] \
      && [ ! package.json -nt "$root_marker" ]; then
      :
    elif [ ! -d node_modules ] || [ ! -x node_modules/.bin/expo ] \
      || { [ -f package-lock.json ] && [ package-lock.json -nt "$marker" ]; } \
      || [ package.json -nt "$marker" ]; then
      log "📦 Installation des dépendances frontend (npm ci)..."
      if [ -f "$PROJECT_DIR/package-lock.json" ]; then
        (cd "$PROJECT_DIR" && npm ci --no-audit --no-fund) || npm install --no-audit --no-fund
      else
        npm ci --no-audit --no-fund || npm install --no-audit --no-fund
      fi
    fi
  )
}

prepare_environment() {
  load_env
  prepare_frontend
  log "✅ Environnement prêt (API=${API_PORT}, Expo=${PORT})."
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then prepare_environment; fi
