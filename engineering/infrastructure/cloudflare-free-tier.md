---
title: Cloudflare — plan gratuito (hackathon)
description: Referencia de cuotas Free para DNS, CDN, Workers, R2 y Durable Objects — verificar en docs oficiales antes de producción.
---

# Cloudflare — servicios en plan gratuito

**Diátaxis:** explanation + reference ligera para elegir infra del hackathon (edge, assets, workers) sin asumir costos ocultos.

> **Aviso:** las cifras de abajo provienen de una nota de investigación del equipo (overview de producto, dic 2026). **Verifica siempre** en la documentación oficial de Cloudflare antes de diseño de producción o compromisos en el BMC.

Documentación oficial: [Cloudflare Plans](https://www.cloudflare.com/plans/) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/) · [Durable Objects limits](https://developers.cloudflare.com/durable-objects/platform/limits/).

## Website (plan Free)

| Capacidad | Notas hackathon |
| --- | --- |
| DNS autoritativo | Dominio en Cloudflare sin tarjeta en plan Free (según política vigente del producto) |
| CDN / proxy | Cache en el edge para estáticos y rutas cacheables |
| SSL/TLS | Certificados gestionados en el proxy |
| DDoS / WAF básicos | Protección de borde incluida en Free (reglas avanzadas en planes pagos) |

**Uso típico en Humanitarian Platform:** `apps/web` detrás de Cloudflare como reverse proxy; API en subdominio con reglas de cache distintas.

## Workers

| Límite (nota investigación) | Comentario |
| --- | --- |
| Hasta **100 000 solicitudes/día** | Ideal para BFF ligero, webhooks o transformación en el edge en demo |

Comparar con [límites actuales de Workers](https://developers.cloudflare.com/workers/platform/limits/) (pueden cambiar por cuenta o plan).

## R2 (object storage)

| Límite (nota investigación) | Comentario |
| --- | --- |
| **10 GB** almacenamiento/mes (tier gratuito) | Artefactos, exports, backups de demo |
| **Sin egress fee** en modelo R2 | Atractivo vs buckets con salida cara; igual verificar pricing vigente |

## Durable Objects

| Límite (nota investigación) | Comentario |
| --- | --- |
| **100 000 solicitudes/día** | Estado coordinado en el edge (colas ligeras, presencia) |
| **13 000 GB-s/día** | Duración × memoria; relevante si usas DO para sesión o locks cortos |

## Cuándo no alcanza Free

- Tráfico o invocaciones por encima de los límites diarios → upgrade o arquitectura híbrida (API en `apps/api`, solo estáticos en Workers).
- WAF / reglas enterprise, log retention largo, o compliance que exija otro proveedor.
- **Producción post-hackathon:** repetir checklist de cuotas y TOS; esta página no es contrato de servicio.

## Enlaces en el monorepo

- Arquitectura de capas: [key concepts](../architecture/key-concepts)
- Empezar local: [How-to — getting started](../../how-to/getting-started/index)