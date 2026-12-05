---
rendering: static
title: MVP
description: MVP borrador desde Propuesta Inicial + stack Stellar.
status: draft
source: business/Propuesta Inicial.docx
---

# MVP (Minimum Viable Product)

## Alcance mínimo (propuesta)

1. **Página de evento** tras declaración/validación de emergencia por entidad autorizada.
2. **Reportes** de daños/necesidades (comunidades / asociaciones).
3. **Albergues/ONG verificadas**: inventario + solicitudes publicadas.
4. **Mapa**: zonas afectadas, puntos de atención, necesidades pendientes.
5. **Estados de necesidad**: pendiente → parcialmente cubierta → cubierta → en compra → en tránsito → entregada.
6. **Aporte económico a necesidad concreta** + pago preferente a **proveedor aprobado**.
7. **Stellar** (movimientos) + **Trustless Work** (escrow por hitos) + **Cavos** (billetera / login simple).
8. Evidencia de entrega + aprobación de org responsable.

## Corte ya en producto (hackathon)

Además del borrador de arriba, el monorepo ya entrega un slice **materiales** off-chain:

- Necesidades duales (económica + material) en campaña.
- Aporte multi-ítem (`PV-…`), paquetes/etiquetas (`PK-…`), recepción org, distribución y chat.
- Preferencias de aviso por zona con `mail_outbox` sandbox (sin SMTP; sin GPS en vivo).

How-to: [Donativos materiales](../../how-to/materials/index). El flujo USDC / Cavos / Trustless Work sigue aparte.

## Fuera de MVP

- Sustituir autoridades o sistemas humanitarios existentes.
- Cobertura multi-país completa el día 1 (empezar por 1 corredor / 1 tipo de desastre).
- SMTP real y tracking GPS del paquete.
