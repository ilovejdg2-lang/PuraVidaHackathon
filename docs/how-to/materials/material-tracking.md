---
rendering: static
title: Seguimiento material (dogfood)
description: Aportar varios ítems, etiquetar, recibir por código, distribuir, chat y preferencias geo.
---

# Seguimiento material (dogfood)

Ruta corta para validar el corte en local con datos ilustrativos (`demo=true`). Sin GPS. Sin correo real.

## Antes de empezar

1. Web en `http://127.0.0.1:3000` y API en `http://127.0.0.1:3001`.
2. Migraciones de materiales aplicadas ([apply-migrations](./apply-migrations)).
3. Sesión de donante y de organización (cuenta Liberia de dogfood si la usás).

## Flujo donante

1. Abrí una campaña activa con necesidades materiales → **Aportar**.
2. Elegí uno o más ítems (cantidades dentro de lo disponible) y, si aplica, un punto de entrega o compra.
3. Confirmá. Queda un aporte con código `PV-…` y, al etiquetar, paquetes `PK-…`.
4. En **Mi cuenta → Donativos → Materiales** abrí el aporte:
   - [Etiquetas](./etiquetas-qr) (QR o número).
   - **Marcar en tránsito** cuando salga el paquete.
   - Chat con la organización.

Rutas útiles:

- `/campanas/[id]/aportar`
- `/cuenta/donativos?tab=materiales`
- `/cuenta/donativos/materiales/aportes/[id]`
- `/cuenta/donativos/materiales/aportes/[id]/etiquetas`

## Flujo organización

1. `/organizacion/campanas/[id]/materiales`
2. Recibir pegando el código `PK-…` (o el `PV-…` si aplica). Con una de las dos formas alcanza; el número escrito vale igual que el QR.
3. Registrar distribución por necesidad (no más de lo recibido pendiente).
4. Responder el chat del aporte si hace falta.

## Preferencias de aviso por zona

En **Mi cuenta** se guardan preferencias de país/subdivisión (`PATCH /v1/me/geo-prefs`). Al pasar una campaña a `active`, Nest puede insertar filas en `mail_outbox` (sandbox). **No hay SMTP.**

## Qué no probar aquí

- Firmas Cavos / escrow Trustless Work / Stellar (flujo económico aparte).
- Cámara leyendo el QR (el código humano es la clave de recepción).
- Envío real de correo.

## Comprobaciones rápidas

```bash
pnpm --filter @humanitarian-platform/api exec vitest run src/materials/materials.spec.ts
curl -s "http://127.0.0.1:3001/v1/material-codes/PK-XXXX-XXXX"
```

Detalle de una pasada: `.agents/evidence/material-tracking-20261205/README.md`.
