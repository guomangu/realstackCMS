#!/usr/bin/env bash
# Helpers de secrets chargés par prepare-environment.sh après définition de PROJECT_DIR.
generate_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex 32
  else head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'
  fi
}

create_default_env() {
  local secret
  secret="$(generate_secret)"
  cat > "$PROJECT_DIR/.env" <<EOF
NODE_ENV=development
API_PORT=3000
PORT=8081
CORS_ORIGINS=http://localhost:8081
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres_password
POSTGRES_DB=universal_db
DB_PORT=5432
DATABASE_URL=postgres://postgres:postgres_password@database:5432/universal_db
REDIS_PORT=6379
REDIS_URL=redis://redis:6379
HARVESTER_PORT=3001
HARVESTER_DB_POOL=5
HARVESTER_ENABLE_EXAMPLE=0
HARVESTER_EXAMPLE_URL=
CMS_MEDIA_DIR=/app/data/media
CMS_BOOTSTRAP_ADMIN_TOKEN=rsk_ai_$(generate_secret | tr -d '=' | tr '+/' '-_' | head -c 43)
AUTH_SECRET=${secret}
EXPO_PUBLIC_API_URL=http://localhost:3000
EOF
  log "📄 Fichier .env minimal généré."
}

persist_auth_secret() {
  local env_file="$PROJECT_DIR/.env" secret
  secret="$(generate_secret)"
  export AUTH_SECRET="$secret"
  if grep -q '^AUTH_SECRET=' "$env_file"; then sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=${secret}|" "$env_file"
  else printf '\nAUTH_SECRET=%s\n' "$secret" >> "$env_file"
  fi
  log "🔐 AUTH_SECRET aléatoire généré et enregistré dans .env."
}
