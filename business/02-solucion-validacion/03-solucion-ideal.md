---
rendering: static
title: Solución ideal
description: Entregable del espacio 02 — Solución y validación — solución ideal de CORA.
---

# Solución ideal

## La solución ideal en una frase

Una red que convierte **cada aporte en una entrega verificada**: el dinero recaudado
llega a un destinatario (beneficiario o proveedor) solo contra **evidencia** y
aprobación independiente, con toda la cadena trazable on-chain.

## Qué hace posible (lo que "ideal" significa acá)

- **Necesidades reales**: operadores publican qué falta (agua, kits, medicinas) sin
  duplicar pedidos.
- **Aportes trazables**: donantes financian una necesidad concreta y ven su estado
  hasta la entrega.
- **Custodia verificable**: los fondos viven en un escrow on-chain; nadie los mueve
  sin evidencia y aprobación multi-firmante.
- **Desembolso con evidencia**: la liberación ocurre solo contra entrega documentada
  (imágenes/PDF con hash) y aprobación independiente — el diferenciador del producto.
- **Transparencia pública**: recaudación, custodia, desembolsos y evidencias
  consultables.
- **No sustituye autoridades**: complementa sistemas humanitarios existentes sin
  reemplazarlos.

## Cómo se ve "listo"

- Flujo end-to-end demostrado en Stellar testnet: campaña → escrow → evidencia →
  aprobación → liberación on-chain con hashes verificables.
- El navegador solo contiene la UI; el proxy y el backend custodian secretos y lógica.
- Métricas de impacto (fondos entregados, proveedores pagados, evidencias aprobadas)
  visibles.

## Fuentes / estado
Borrador derivado de [Propuesta Inicial](../../Propuesta%20Inicial.docx), JTBD
([04-jtbd-desembolsos-stellar](../01-problema-hipotesis/04-jtbd-desembolsos-stellar)),
BMC y la living spec de arquitectura. Pendiente de validar con entrevistas reales (v2).
