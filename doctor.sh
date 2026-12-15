#!/usr/bin/env bash
# Diagnostic local sans installation ni lecture du contenu de .env.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
. "$ROOT/scripts/ensure-dependencies.sh"
. "$ROOT/scripts/doctor-engine.sh"

failures=0
ok() { printf '  OK %s\n' "$1"; }
warn() { printf '  AVERTISSEMENT %s\n' "$1"; }
fail() { printf '  BLOQUANT %s\n' "$1"; failures=$((failures + 1)); }

if [ "$#" -ne 0 ]; then printf 'Usage : ./doctor.sh\n' >&2; exit 1; fi
printf 'Prérequis locaux\n'
for tool in node npm npx git curl; do
  if command -v "$tool" >/dev/null 2>&1; then ok "$tool"
  else fail "$tool absent. Installez-le depuis une source de confiance."; fi
done
if node_ok; then ok 'Version Node compatible Expo SDK 58'
else fail 'Node incompatible. Utilisez Node 22.13+, 24.3+, 26.x ou 27+.'; fi

printf 'Conteneurs locaux\n'
if doctor_local_environment; then
  if doctor_select_compose; then
    ok "Compose disponible ($DOCTOR_COMPOSE)"
    warn 'La sonde du moteur peut initialiser son état local ou activer un socket.'
    if doctor_engine_info; then ok "Moteur $DOCTOR_ENGINE local joignable"
    else fail "Moteur $DOCTOR_ENGINE indisponible. Vérifiez son installation et ses droits locaux."; fi
  else
    fail 'Compose indisponible ou COMPOSE_CMD non pris en charge. Vérifiez podman-compose version et podman info, ou docker compose version et docker info.'
    warn 'COMPOSE_CMD accepte podman-compose, podman compose, docker compose ou docker-compose.'
  fi
else
  failures=$((failures + 1))
fi

printf 'État du projet\n'
if [ -f "$ROOT/.env" ] && [ -r "$ROOT/.env" ]; then ok '.env présent et lisible'
elif [ -e "$ROOT/.env" ] || [ -L "$ROOT/.env" ]; then fail '.env inaccessible ou non régulier. Vérifiez son type et ses droits.'
else warn '.env absent. start.sh peut le créer depuis .env.example.'; fi
if [ -x "$ROOT/node_modules/.bin/expo" ] || [ -x "$ROOT/frontend/node_modules/.bin/expo" ]; then
  ok 'Expo installé localement'
else
  warn 'Dépendances frontend absentes. start.sh peut lancer npm ci ou npm install.'
fi
if [ -d "$ROOT/.git" ] || [ -f "$ROOT/.git" ]; then ok 'Checkout Git présent'
else warn 'Checkout Git absent. La mise à jour automatique sera indisponible.'; fi

printf 'Démarrage\n'
warn 'start.sh peut mettre Git à jour, installer des paquets avec élévation et créer .env, des volumes et des services.'
warn 'Le contenu de .env et les options qu’il définit seront utilisés au démarrage.'
if [ "$failures" -gt 0 ]; then printf 'Diagnostic terminé avec %s blocage(s).\n' "$failures"; exit 1; fi
printf 'Diagnostic terminé. Aucun blocage détecté.\n'
