---
title: Cloudflare — plan gratuito (hackathon)
description: Cuotas Free de referencia para DNS, CDN, Workers, R2 y Durable Objects — validar en docs oficiales antes de producción.
---

# Cloudflare — servicios en plan gratuito

Nota para **elegir infra del hackathon** (edge, assets, workers) sin asumir costos ocultos. Es explicación + tabla de referencia, no un contrato de servicio.

> Las cifras de abajo vienen de una investigación interna (diciembre 2026). **Confirmad siempre** en la documentación oficial de Cloudflare antes de comprometeros en el BMC o en producción.

Enlaces oficiales: [Planes](https://www.cloudflare.com/plans/) · [Límites Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Precios R2](https://developers.cloudflare.com/r2/pricing/) · [Límites Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/).

## Website (plan Free)

| Capacidad | Para el hackathon |
| --- | --- |
| DNS autoritativo | Dominio en Cloudflare sin tarjeta en Free (según política vigente) |
| CDN / proxy | Cache en el edge para estáticos y rutas cacheables |
| SSL/TLS | Certificados gestionados en el proxy |
| DDoS / WAF básicos | Protección de borde en Free (reglas avanzadas en planes de pago) |

Uso típico: `apps/web` detrás de Cloudflare; API en subdominio con reglas de caché distintas.

## Workers

| Límite (nota interna) | Comentario |
| --- | --- |
| Hasta **100 000 solicitudes/día** | BFF ligero, webhooks o transformación en el edge para demo |

Comparad con los [límites actuales](https://developers.cloudflare.com/workers/platform/limits/) — pueden variar por cuenta.

## R2

| Límite (nota interna) | Comentario |
| --- | --- |
| **10 GB** almacenamiento/mes en tier gratuito | Artefactos, exports, backups de demo |
| Modelo sin egress fee típico de R2 | Igual revisar pricing vigente |

## Durable Objects

| Límite (nota interna) | Comentario |
| --- | --- |
| **100 000 solicitudes/día** | Estado coordinado en el edge (colas ligeras, presencia) |
| **13 000 GB-s/día** | Duración × memoria si usáis DO para sesión o locks cortos |

## Cuándo Free no alcanza

- Tráfico o invocaciones por encima de los límites diarios → upgrade o híbrido (API en `apps/api`, estáticos en Workers).
- WAF enterprise, retención larga de logs o compliance que exija otro proveedor.
- **Después del hackathon:** repetir checklist de cuotas y TOS.

## En el monorepo

- [Conceptos de arquitectura](../architecture/key-concepts)
- [Empezar en local](../../how-to/getting-started/index)