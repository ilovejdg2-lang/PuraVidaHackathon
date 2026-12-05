---
rendering: static
title: Donativos materiales
description: Hub How-to — aportes, etiquetas, recepción, chat y correo sandbox por zona.
---

# Donativos materiales

El flujo de **bienes** (agua, kits, etc.) vive en Nest + Supabase. No usa Cavos, Trustless Work ni Stellar. El dinero (USDC) sigue en [donativos económicos](../stellar/economic-donations).

## Qué cubre este corte

| Pieza | Código / ruta | Nota |
| --- | --- | --- |
| Compromiso de una línea | `material_pledges` | Sigue vigente |
| Aporte multi-ítem | código `PV-…` | Varios ítems en un solo aporte |
| Paquete / etiqueta | código `PK-…` | QR o número escrito a mano |
| Recepción org | por `PK-…` o `PV-…` | Sin GPS en vivo |
| Distribución | por necesidad | Sale en transparencia como *distribuido* |
| Chat | hilo del aporte | Donante ↔ organización |
| Aviso por zona | `mail_outbox` | Solo sandbox al publicar; **sin SMTP** |

## Guías

1. [Seguimiento material (dogfood)](./material-tracking) — del aporte a la distribución.
2. [Etiquetas QR o número](./etiquetas-qr) — imprimir y recibir.
3. [Migraciones y semilla](./apply-migrations) — SQL + scripts locales.

## OpenSpec

- Change activo: `openspec/changes/material-tracking-chat-geo`
- Spec principal (sync): `openspec/specs/material-tracking/spec.md`
- Predecesor (necesidades duales / pledges): `openspec/changes/material-and-dual-needs`

## Evidencia

Dogfood local (Testnet ilustrativo): `.agents/evidence/material-tracking-20261205/README.md`.
