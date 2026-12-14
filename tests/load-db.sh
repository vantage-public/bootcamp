#!/usr/bin/env bash
# Load tests/schema.surql (and optionally tests/seed.surql) into the local SurrealDB of composer.yaml.
# Usage: tests/load-db.sh <compose-project> [schema|seed|all]
# The compose project name comes from the Vantage services sheet (stack.compose_project).
# Uses the local stack's fixed dev credentials (root/root, as composer.yaml starts it), so no env file is read.
set -euo pipefail
P="${1:?compose project name}"
WHAT="${2:-all}"
cd "$(dirname "$0")/.."
case "$WHAT" in
  schema) FILES=(tests/schema.surql) ;;
  seed) FILES=(tests/seed.surql) ;;
  all) FILES=(tests/schema.surql tests/seed.surql) ;;
  *) echo "unknown: $WHAT" >&2; exit 2 ;;
esac
cat "${FILES[@]}" | docker compose -p "$P" -f composer.yaml --env-file /dev/null run --rm -T \
  -e SURREAL_USER=root -e SURREAL_PASS=root surreal-cli \
  sql --endpoint ws://surrealdb:8000 --hide-welcome --json 2>/dev/null | grep '^\['
