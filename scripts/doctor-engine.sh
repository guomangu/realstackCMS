#!/usr/bin/env bash
# Détection des moteurs locaux, sans sudo ni démarrage explicite de services.
doctor_local_environment() {
  local key
  if [ -n "${DOCKER_HOST:-}" ] && ! [[ "$DOCKER_HOST" =~ ^unix:///[^[:space:]]+$ ]]; then
    printf '  BLOQUANT DOCKER_HOST doit désigner un socket Unix local.\n'
    return 1
  fi
  for key in DOCKER_CONTEXT CONTAINER_HOST CONTAINER_CONNECTION PODMAN_COMPOSE_PROVIDER; do
    if [ -n "${!key:-}" ]; then
      printf '  BLOQUANT %s est défini. Retirez cette surcharge pour vérifier le moteur local.\n' "$key"
      return 1
    fi
  done
}

# Même ordre de sélection que detect_compose dans compose-lib.sh.
doctor_select_compose() {
  local choice="${COMPOSE_CMD:-}"
  if [ -z "$choice" ]; then
    if command -v podman-compose >/dev/null 2>&1; then choice=podman-compose
    elif command -v podman >/dev/null 2>&1 && podman compose version >/dev/null 2>&1; then choice='podman compose'
    elif command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then choice='docker compose'
    elif command -v docker-compose >/dev/null 2>&1; then choice=docker-compose
    fi
  fi
  case "$choice" in
    podman-compose) DOCTOR_ENGINE=podman; command -v podman-compose >/dev/null && podman-compose version >/dev/null 2>&1 ;;
    'podman compose') DOCTOR_ENGINE=podman; command -v podman >/dev/null && podman compose version >/dev/null 2>&1 ;;
    'docker compose') DOCTOR_ENGINE=docker; command -v docker >/dev/null && docker compose version >/dev/null 2>&1 ;;
    docker-compose) DOCTOR_ENGINE=docker; command -v docker-compose >/dev/null && docker-compose version >/dev/null 2>&1 ;;
    *) return 1 ;;
  esac || return 1
  DOCTOR_COMPOSE="$choice"
}

doctor_docker_info() {
  local endpoint
  if [ -n "${DOCKER_HOST:-}" ]; then endpoint="$DOCKER_HOST"
  else endpoint="$(docker context inspect --format '{{.Endpoints.docker.Host}}' 2>/dev/null)" || return 1; fi
  if ! [[ "$endpoint" =~ ^unix:///[^[:space:]]+$ ]]; then
    printf '  BLOQUANT Le contexte Docker ne désigne pas un socket Unix local.\n'
    return 1
  fi
  docker --host "$endpoint" info >/dev/null 2>&1
}

doctor_engine_info() {
  case "$DOCTOR_ENGINE" in
    podman) command -v podman >/dev/null && podman --remote=false info >/dev/null 2>&1 ;;
    docker) command -v docker >/dev/null && doctor_docker_info ;;
    *) return 1 ;;
  esac
}
