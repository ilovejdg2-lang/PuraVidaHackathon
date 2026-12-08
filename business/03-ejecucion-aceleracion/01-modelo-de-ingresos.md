---
rendering: static
title: Modelo de ingresos
description: Revenue model — supuestos declarados y alineados al pitch (apps/pitch).
status: draft
---

# Modelo de ingresos (Revenue Model)

> **Alineación:** los números de este documento son los mismos que el deck en vivo
> (`apps/pitch`, slides 7–8). Si cambia uno, cambia en el otro en el mismo PR.

## Cómo se cobra

- **Fee en puntos básicos** sobre cada desembolso, **parametrizable por campaña**
  (`platform_fee_bps`).
- Si una campaña no define fee, usa el **default del sistema** (`PLATFORM_FEE_BPS`,
  hoy `0`).
- **Objetivo comercial: 150 bps** (1,5 %).

## Aritmética por desembolso

| Input | Valor |
| --- | --- |
| Ticket promedio por desembolso | USD 5.000 (supuesto) |
| Fee objetivo | 150 bps |
| Ingreso por desembolso | USD 5.000 × 1,5 % = **USD 75** |
| Desembolsos por ONG al año | 12 (supuesto) |
| Ingreso por ONG al año | USD 75 × 12 = **USD 900** |

## Mercado (bottom-up, declarado)

| Segmento | Fórmula | Valor |
| --- | --- | --- |
| TAM | 2.000 ONG × 12 × USD 5.000 × 150 bps | **USD 1,8 M** |
| SAM | 25 % de TAM (ONG ya sobre rails USDC) | **USD 450 k** |
| SOM año 1 | 3 ONG del piloto × USD 900 | **USD 2.700** |

Todos los inputs son **supuestos declarados**, no cifras citadas de un reporte.
Cambiá cualquiera y la fórmula sigue siendo la misma.
