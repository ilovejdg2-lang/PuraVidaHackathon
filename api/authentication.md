---
rendering: static
title: Autenticación
description: Cómo autenticar llamadas al borde Nest sin exponer credenciales SDP en el cliente.
status: draft
---

# Autenticación

Las rutas de **orquestación SDP** (fase 2) requieren un token de servicio. El endpoint de **salud** (`GET /health`) y la raíz de comprobación son públicos en desarrollo.

## Bearer token

Las operaciones marcadas con seguridad `bearerAuth` esperan un JWT u otro bearer emitido por el gateway Nest (no documentamos aquí el flujo de login de usuarios finales).

```bash
export HUMANITARIAN_API_TOKEN="eyJhbGciOi..."

curl "http://localhost:3000/v1/sdp/disbursements" \
  -H "Authorization: Bearer $HUMANITARIAN_API_TOKEN" \
  -H "Content-Type: application/json"
```

## Secretos SDP

Las API keys del **Financial Controller** y credenciales SDP viven solo en el servidor (`apps/api` + gestor de secretos). **Nunca** las envíes desde `apps/web`, las commits a git ni las pegues en el panel *Try it* de docs en entornos compartidos.

Para local, define variables en `.env` del servicio API (plantilla del repo cuando exista) y rota claves por entorno.

## Próximo paso

Debajo de esta guía el sidebar lista cada operación del OpenAPI, agrupada por tag. Usa *Try it* contra `localhost:3000` cuando `apps/api` esté levantado.