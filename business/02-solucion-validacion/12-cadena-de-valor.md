---
rendering: static
title: Cadena de valor
description: Entregable del espacio 02 — Solución y validación — cadena de valor de CORA.
---

# Cadena de valor

## Actividades primarias (de la necesidad a la entrega verificada)

| # | Actividad | Cómo se apoya |
| --- | --- | --- |
| 1 | **Reportar/priorizar necesidad** | Operadores publican qué falta (estados por necesidad) |
| 2 | **Emparejar con financiamiento** | Donantes eligen una necesidad concreta |
| 3 | **Recaudar a escrow** | Aporte on-chain a custodia (Trustless Work) |
| 4 | **Ejecutar la entrega** | Compra/tránsito con destino (proveedor o beneficiario) |
| 5 | **Evidenciar** | Upload de imágenes/PDF con hash |
| 6 | **Aprobar de forma independiente** | Verificador distinto del solicitante; firma on-chain |
| 7 | **Liberar on-chain** | Firmante separado; liberación verificable |
| 8 | **Transparentar** | Recaudación, custodia, desembolsos y evidencias públicas |

## Actividades de apoyo

- **Plataforma**: monorepo de 4 capas (cliente/proxy/backend/on-chain), tokens SSOT.
- **Custodia/seguridad**: puertos y adapters; secretos solo server-side; cookie
  httpOnly + SameSite.
- **Compliance/confianza**: evidencia con hash y trazabilidad on-chain.
- **Métrica**: impacto (fondos entregados, proveedores pagados, evidencias aprobadas).

## Dónde se crea valor

El valor se genera en la transición **"fondos → entrega verificada"** (pasos 4–7):
es lo que distingue a CORA de un mero recolector de fondos.
