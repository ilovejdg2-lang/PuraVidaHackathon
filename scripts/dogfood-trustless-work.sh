#!/usr/bin/env bash
# dogfood: prueba de conexión con Trustless Work (entorno beta/testnet).
# NO imprime la API key. Reporta solo el código HTTP y el veredicto.
set -euo pipefail

BASE="https://beta.api.trustlesswork.com"

# Resolver la key: entorno, o desde los .env server-side (nunca imprimir).
KEY="${TRUSTLESS_WORK_API_KEY:-}"
if [ -z "$KEY" ]; then
  for f in apps/api/.env apps/proxy/.env.local; do
    if [ -f "$f" ] && line=$(grep -E "^TRUSTLESS_WORK_API_KEY=.+" "$f" | tail -n1); then
      KEY="${line#TRUSTLESS_WORK_API_KEY=}"
      break
    fi
  done
fi

if [ -z "$KEY" ]; then
  echo "NO PROVISIONADA: TRUSTLESS_WORK_API_KEY no está en el entorno ni en apps/api/.env ni apps/proxy/.env.local" >&2
  exit 2
fi

# Normalizar: quitar espacios/saltos de línea al inicio y final (higiene de pegado).
KEY="$(printf '%s' "$KEY" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"

status=$(curl -s -o /tmp/tw-dogfood-body.json -w "%{http_code}" \
  -H "x-api-key: $KEY" \
  "$BASE/escrows?engagementId=probe&platformId=probe&limit=1")

echo "HTTP $status"
case "$status" in
  2*) echo "CONECTADO y autenticado (Testnet beta)." ;;
  401|403) echo "AUTH FALLÓ: key inválida o sin permiso para testnet." ;;
  *) echo "RESPUESTA NO ESPERADA (revisa endpoint/red)." ;;
esac
