#!/usr/bin/env bash
# Détection locale en lecture seule. Aucun moteur distant ni commande Compose libre.
doctor_local_environment() {
  local key
  for key in DOCKER_HOST DOCKER_CONTEXT CONTAINER_HOST CONTAINER_CONNECTION PODMAN_COMPOSE_PROVIDER; do
    if [ -n "${!key:-}" ]; then
      printf '  BLOQUANT %s est défini. Retirez cette surcharge pour vérifier le moteur local.\n' "$key"
      return 1
    fi
  done
}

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

doctor_podman_info() {
  local storage runtime
  if [ "$EUID" -eq 0 ]; then
    storage=/var/lib/containers/storage/libpod
    runtime=/run/libpod
  else
    storage="${XDG_DATA_HOME:-$HOME/.local/share}/containers/storage/libpod"
    runtime="${XDG_RUNTIME_DIR:-/run/user/$EUID}/libpod"
  fi
  # Évite de demander à Podman d'initialiser son stockage ou son répertoire runtime.
  if [ ! -d "$storage" ] || [ ! -d "$runtime" ] || [ -n "${CONTAINERS_STORAGE_CONF:-}" ]; then
    printf '  AVERTISSEMENT Moteur Podman non vérifié. Le stockage ou runtime local est absent ou personnalisé.\n'
    return 2
  fi
  podman --remote=false info >/dev/null 2>&1
}

doctor_docker_info() {
  local endpoint
  # context inspect lit uniquement la configuration locale. Refus des transports réseau.
  endpoint="$(docker context inspect --format '{{.Endpoints.docker.Host}}' 2>/dev/null)" || return 1
  case "$endpoint" in
    unix:///*) ;;
    *) printf '  BLOQUANT Le contexte Docker ne désigne pas un socket Unix local.\n'; return 1 ;;
  esac
  docker --host "$endpoint" info >/dev/null 2>&1
}

doctor_engine_info() {
  case "$DOCTOR_ENGINE" in
    podman) command -v podman >/dev/null && doctor_podman_info ;;
    docker) command -v docker >/dev/null && doctor_docker_info ;;
    *) return 1 ;;
  esac
}
