#!/usr/bin/env bash
# Helper de database branching de Neon (wrapper de `neonctl`).
# Uso: ./branch.sh <cmd> [args]
#   login  -> autenticar neonctl
#   create <nombre> -> crear rama (branch) con nombre
#   list             -> listar ramas
#   delete <id>      -> borrar rama
#   conn [branch]    -> connection-string (de una rama o la actual)
#
# Nota: verificar flags exactos con `neonctl branches --help` según la versión.
set -euo pipefail

NEONCTL="${NEONCTL:-neonctl}"

case "${1:-}" in
  login)
    exec "$NEONCTL" auth
    ;;
  create)
    name="${2:?falta nombre de rama}"
    exec "$NEONCTL" branches create --name "$name"
    ;;
  list)
    exec "$NEONCTL" branches list
    ;;
  delete)
    id="${2:?falta id de rama}"
    exec "$NEONCTL" branches delete "$id"
    ;;
  conn)
    exec "$NEONCTL" connection-string "${2:-}"
    ;;
  *)
    echo "uso: $0 login|create|list|delete|conn"
    exit 2
    ;;
esac
