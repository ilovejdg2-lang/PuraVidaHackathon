#!/usr/bin/env bash
# Crea un proyecto Neon vía REST API y emite JSON para el provider `external` de
# OpenTofu. Requiere: curl, python3. La API key va por env (NEON_API_KEY).
set -euo pipefail

key="${NEON_API_KEY:?NEON_API_KEY no configurada}"
name="${NAME:-puravida}"
region="${REGION:-aws-us-east-1}"

resp="$(curl -fsS -X POST https://api.neon.tech/v2/projects \
  -H "Authorization: Bearer ${key}" \
  -H 'Content-Type: application/json' \
  -d "{\"project\":{\"name\":\"${name}\",\"region_id\":\"${region}\"}}")"

python3 - "${resp}" <<'PY'
import json, sys

d = json.loads(sys.argv[1])
p = d.get("project", {})
roles = d.get("roles", []) or []
dbs = d.get("databases", []) or []
uri = ""
for cu in d.get("connection_uris", []) or []:
    uri = cu.get("connection_uri", "")
    if uri:
        break
out = {
    "id": p.get("id", ""),
    "name": p.get("name", ""),
    "role": roles[0].get("name", "") if roles else "",
    "database": dbs[0].get("name", "") if dbs else "neondb",
    "host": "",
    "connection_uri": uri,
}
if uri:
    from urllib.parse import urlparse
    host = urlparse(uri).hostname or ""
    out["host"] = host
print(json.dumps(out))
PY
