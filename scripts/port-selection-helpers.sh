#!/usr/bin/env bash
# Helpers chargés par select-ports.sh après initialisation de l'environnement.
# exit 0 si le port est libre (bind test toutes interfaces, comme rootlessport) et non retenu.
unpriv_min_port() {
  if [ "$(id -u 2>/dev/null || echo 1)" -eq 0 ]; then echo 1; return 0; fi
  if [ -r /proc/sys/net/ipv4/ip_unprivileged_port_start ]; then
    cat /proc/sys/net/ipv4/ip_unprivileged_port_start 2>/dev/null || echo 1024
    return 0
  fi
  echo 1024
}
port_free_for_us() {
  [ -z "${USED_PORTS[$1]:-}" ] || return 1
  local min_p; min_p="$(unpriv_min_port)"
  [ "$1" -ge "$min_p" ] 2>/dev/null || return 1
  node -e 'const n=require("net"),s=n.createServer();s.once("error",()=>process.exit(1));s.once("listening",()=>s.close(()=>process.exit(0)));s.listen(Number(process.argv[1]))' "$1" >/dev/null 2>&1
}
find_free_port() {
  local start=$1 min_p p; min_p="$(unpriv_min_port)"
  if [ "$start" -lt "$min_p" ] 2>/dev/null; then
    if [ "$start" -eq 443 ]; then start=8443; else start=8080; fi
    if [ "$start" -lt "$min_p" ] 2>/dev/null; then start="$min_p"; fi
  fi
  for ((p = start; p < start + PORT_RANGE; p++)); do
    if port_free_for_us "$p"; then echo "$p"; return 0; fi
  done
  return 1
}
set_env_var() {
  local key=$1 value=$2
  if grep -q "^${key}=" "$ENV_FILE"; then sed -i "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
  else printf '%s=%s\n' "$key" "$value" >> "$ENV_FILE"; fi
}
# Port hôte mappé par un service compose (vide si inactif). Jamais de statut non nul.
compose_host_port() {
  [ -n "${COMPOSE_FILE:-}" ] || return 0
  declare -p COMPOSE >/dev/null 2>&1 && [ "${#COMPOSE[@]}" -gt 0 ] || return 0
  local out ln first=""
  out="$("${COMPOSE[@]}" -f "$COMPOSE_FILE" port "$1" "$2" 2>/dev/null || true)"
  # Bash pur : podman-compose peut renvoyer `3001` ou `0.0.0.0:3001`.
  while IFS= read -r ln; do case "$ln" in *:[0-9]*) first="${ln##*:}"; break ;; [0-9]*) first="$ln"; break ;; esac; done <<< "$out"
  printf '%s' "$first"
  return 0
}
pick_port() {
  local var=$1 svc=$2 internal=$3 current mapped chosen
  current="${!var}"; mapped="$(compose_host_port "$svc" "$internal" || true)"
  if [ -n "$mapped" ]; then
    if [ "$mapped" != "$current" ]; then
      set_env_var "$var" "$mapped"
      log "🔌 $var=$mapped (réservé par le service $svc actif)"
    fi
    USED_PORTS[$mapped]=1; export "$var=$mapped"; return 0
  fi
  if port_free_for_us "$current"; then USED_PORTS[$current]=1; export "$var=$current"; return 0; fi
  chosen="$(find_free_port "$current")" || die "Aucun port libre pour $var entre $current et $((current + PORT_RANGE - 1))."
  log "🔌 Port $current occupé → $var=$chosen"
  set_env_var "$var" "$chosen"; USED_PORTS[$chosen]=1; export "$var=$chosen"
}
