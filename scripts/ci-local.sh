#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$SCRIPT_DIR/with-test-lock.mjs" -- bash "$SCRIPT_DIR/ci-local-run.sh" "$@"
