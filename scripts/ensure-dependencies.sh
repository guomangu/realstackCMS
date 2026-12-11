#!/usr/bin/env bash
# Bootstrap automatique des dépendances système (sourcé par start.sh).
set -euo pipefail

declare -F log >/dev/null 2>&1 || log() { printf '\n\033[1;36m%s\033[0m\n' "$*"; }
declare -F die >/dev/null 2>&1 || die() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

# Élévation testée : root, sudo -n, sudo interactif, pkexec, doas.
run_root() {
  if [ "$(id -u)" -eq 0 ]; then "$@"
  elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then sudo -n "$@"
  elif command -v sudo >/dev/null 2>&1 && [ -t 0 ]; then
    log "🔐 Droits administrateur requis pour installer les paquets manquants."
    if sudo "$@"; then return 0; fi
    if command -v pkexec >/dev/null 2>&1 && { [ -n "${DISPLAY:-}" ] || [ -n "${WAYLAND_DISPLAY:-}" ]; }; then pkexec "$@"; else return 1; fi
  elif command -v pkexec >/dev/null 2>&1 && { [ -n "${DISPLAY:-}" ] || [ -n "${WAYLAND_DISPLAY:-}" ]; }; then pkexec "$@"
  elif command -v doas >/dev/null 2>&1; then doas "$@"
  else die "Droits administrateur indisponibles. Relancez avec sudo ./start.sh ou installez manuellement les paquets requis."
  fi
}

node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local version major minor
  version="$(node -p 'process.versions.node' 2>/dev/null)" || return 1
  [[ "$version" =~ ^([0-9]+)\.([0-9]+)\.[0-9]+$ ]] || return 1
  major=$((10#${BASH_REMATCH[1]}))
  minor=$((10#${BASH_REMATCH[2]}))

  case "$major" in
    22) ((minor >= 13)) ;;
    24) ((minor >= 3)) ;;
    26) return 0 ;;
    *) ((major >= 27)) ;;
  esac
}

compose_ok() {
  if command -v podman >/dev/null 2>&1; then
    { command -v podman-compose >/dev/null 2>&1 && podman-compose version >/dev/null 2>&1; } && return 0
    podman compose version >/dev/null 2>&1 && return 0
  fi
  if command -v docker >/dev/null 2>&1; then
    docker compose version >/dev/null 2>&1 && return 0
    { command -v docker-compose >/dev/null 2>&1 && docker-compose version >/dev/null 2>&1; } && return 0
  fi
  return 1
}

install_packages() {
  local pkgs=("$@")
  if command -v dnf >/dev/null 2>&1; then run_root dnf install -y "${pkgs[@]}"
  elif command -v apt-get >/dev/null 2>&1; then
    run_root env DEBIAN_FRONTEND=noninteractive apt-get update -y
    run_root env DEBIAN_FRONTEND=noninteractive apt-get install -y "${pkgs[@]}"
  elif command -v pacman >/dev/null 2>&1; then run_root pacman -S --needed --noconfirm "${pkgs[@]}"
  elif command -v zypper >/dev/null 2>&1; then run_root zypper --non-interactive install -y "${pkgs[@]}"
  else die "Gestionnaire de paquets non reconnu. Installez manuellement : ${pkgs[*]}"
  fi
}

# Fedora 44 utilise nodejs22 ; les autres distributions utilisent nodejs.
install_node() {
  if command -v dnf >/dev/null 2>&1; then
    run_root dnf install -y nodejs npm >/dev/null 2>&1 && node_ok && return 0
    run_root dnf install -y nodejs22 nodejs22-npm >/dev/null 2>&1 && node_ok && return 0
    return 1
  fi
  install_packages nodejs npm && node_ok
}

ensure_dependencies() {
  local missing=() pkgs=() item need_node=0
  local -A seen=()

  command -v curl >/dev/null 2>&1 || missing+=(curl)
  if ! compose_ok; then command -v podman >/dev/null 2>&1 || missing+=(podman); missing+=(podman-compose); fi
  node_ok || need_node=1
  { command -v npm && command -v npx; } >/dev/null 2>&1 || need_node=1

  if [ "${#missing[@]}" -eq 0 ] && [ "$need_node" -eq 0 ]; then
    log "✅ Dépendances système présentes (Compose, Node compatible Expo SDK 58, npm, curl)."; return 0
  fi

  log "⚙️ Installation automatique des dépendances manquantes..."
  if [ "$need_node" -eq 1 ]; then install_node || die "Impossible d'installer Node.js compatible avec Expo SDK 58. Installez manuellement Node 22.13+, 24.3+, 26.x ou 27+ depuis les dépôts de votre distribution ou un gestionnaire que vous contrôlez ; aucun dépôt tiers ne sera ajouté automatiquement."; fi
  for item in "${missing[@]}"; do
    [ -n "${seen[$item]:-}" ] || { seen[$item]=1; pkgs+=("$item"); }
  done
  if [ "${#pkgs[@]}" -gt 0 ]; then install_packages "${pkgs[@]}" || die "Installez manuellement : ${pkgs[*]}"; fi
  hash -r
  compose_ok || die "Aucun moteur de conteneurs Compose (Podman ou Docker) opérationnel après installation."
  node_ok || die "Version Node.js incompatible : le build frontend Expo SDK 58 requiert 22.13+, 24.3+, 26.x ou 27+. Les conteneurs backend/harvester peuvent toujours utiliser Node 20+. Mettez Node à niveau via les dépôts de votre distribution ou un gestionnaire que vous contrôlez."
  { command -v npm && command -v npx; } >/dev/null 2>&1 || die "npm/npx introuvable après installation."
  command -v curl >/dev/null 2>&1 || die "curl introuvable après installation."
  log "✅ Dépendances système installées et vérifiées."
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then ensure_dependencies; fi
