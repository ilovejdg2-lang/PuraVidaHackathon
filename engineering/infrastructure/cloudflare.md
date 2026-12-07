---
rendering: static
title: Deploy en Cloudflare
description: Por qué usamos Cloudflare en el hackathon, qué pieza del monorepo va a cada producto, y cómo pasar de local a edge sin inventar magia.
---

# Deploy en Cloudflare — Humanitarian Platform

Esta guía es para el equipo del monorepo: **dónde encaja Cloudflare**, qué corre en tu máquina hoy y qué tendría sentido desplegar en el edge cuando cerremos dominio y cuenta. No sustituye la documentación de Cloudflare ni de Holocron; al final enlazamos ambas.

> Referencia de calidad (estructura, no producto): la guía pública de [Spiceflow en Workers](https://getspiceflow.com/cloudflare) — pasos, bindings, observabilidad. Nosotros adaptamos la **claridad** a Humanitarian Platform; no copiamos su stack ni su CLI.

## Por qué Cloudflare en este repo

| Necesidad del hackathon | Producto Cloudflare | Pieza nuestro |
| --- | --- | --- |
| Docs públicos con buen TTFB y SSL | DNS + CDN + Workers (cuando empaquetemos Holocron) | `docs-site/` + `docs.json` en la raíz |
| Cache de estáticos y TLS sin operar certs | Proxy naranja + SSL/TLS gestionado | Dominio delante de `apps/web` (fase demo) |
| Artefactos, exports, backups livianos | R2 | Builds, dumps de demo (no secretos) |
| Webhooks o BFF mínimo en el edge | Workers (y colas/KV si hace falta) | Futuro delante de API; hoy **no** hay Worker en el repo |
| Estado coordinado liviano en edge | Durable Objects | Solo si más adelante lo justifica el diseño |

**Lo que no prometemos aquí:** Nest (`apps/api`) en Workers. Hoy es Node en `:3001` en local; en producción suele ir en contenedor o PaaS tradicional hasta que exista un plan explícito de migración.

## Mapa rápido del monorepo

```mermaid
flowchart LR
  subgraph local [Local hoy]
    Holocron[docs-site Vite :5173]
    Web[apps/web Next :3000]
    Api[apps/api Nest :3001]
  end
  subgraph cf [Cloudflare objetivo]
    DNS[DNS + SSL]
    CDN[CDN / proxy]
    W[Workers Holocron RSC]
    R2[(R2)]
  end
  Holocron -.->|build + wrangler cuando exista| W
  Web --> CDN
  Api -.->|fase 2, fuera del edge| Api
  W --> DNS
  CDN --> DNS
  R2 -.-> W
```

- **Holocron:** `@holocron.so/vite` en `docs-site/vite.config.ts` lee `docs.json` y el Markdown del repo. En local: `make docs-bootstrap` o `pnpm docs:dev` → [http://127.0.0.1:5173](http://127.0.0.1:5173).
- **Web:** Next 16 en `apps/web` — desarrollo con `make bootstrap` / `pnpm dev:web`.
- **API:** Nest en `apps/api` — misma historia, ver [Conceptos clave](../architecture/key-concepts).

Más contexto de arquitectura: [Arquitectura en capas](../../business/02-solucion-validacion/18-arquitectura-capas-monorepo).

## Local vs edge — estado honesto

| Superficie | Local | En Cloudflare hoy en el repo |
| --- | --- | --- |
| Documentación Holocron | Vite en `:5173`, contenido en la raíz del monorepo | **Sin** `wrangler.jsonc` commiteado; el lockfile de `docs-site` ya arrastra `wrangler` y `@cloudflare/vite-plugin` vía `@holocron.so/vite`, listo para cuando añadamos config |
| `apps/web` | `next dev` | Típico: dominio en Cloudflare apuntando al host que sirva el build (Pages, otro PaaS, o contenedor). No asumimos OpenNext/Workers salvo que lo documentemos en un PR aparte |
| `apps/api` | `nest start --watch` | Detrás del mismo dominio en subruta o subdominio, **sin** Worker hasta diseño cerrado |
| Contratos Soroban | Stellar local | No pasan por Cloudflare |

Si solo quieres leer docs: [Empezar](../../docs/how-to/getting-started/index) → `make docs-bootstrap`.

## Paso a paso — zona y proxy (cualquier entorno)

1. **Cuenta y zona:** añade el dominio del hackathon en el dashboard de Cloudflare (plan Free suele bastar para demo).
2. **DNS:** sustituye los NS en el registrador por los de Cloudflare. Crea registros `A`/`AAAA` o `CNAME` hacia donde realmente corra web o API.
3. **Proxy:** deja la nube naranja en registros que deban pasar por CDN/WAF básico; gris solo si necesitas IP directa (p. ej. depuración puntual).
4. **SSL/TLS:** modo *Full (strict)* cuando el origen tenga certificado válido; *Flexible* solo si el origen aún no tiene HTTPS (evitarlo en producción).
5. **Reglas de caché:** HTML de la app y respuestas de API con `Cache-Control: private` o sin cache; estáticos (`/_next/static`, assets) con TTL largo en el edge.

Comprueba siempre la política vigente en [Planes Cloudflare](https://www.cloudflare.com/plans/).

## Paso a paso — Holocron en Workers (cuando el repo tenga `wrangler`)

Hoy **no** hay Worker entry en el monorepo. Cuando el equipo añada `wrangler.jsonc` bajo `docs-site/` (o equivalente documentado en un PR), el flujo esperado — alineado con lo que hace el ecosistema Holocron/Cloudflare, no con comandos propietarios de terceros — es:

1. **Login CLI:** `npx wrangler login` (o `pnpm exec wrangler login` desde `docs-site/`).
2. **Tipos de bindings:** tras editar bindings, `pnpm exec wrangler types` para regenerar tipos de `env`.
3. **Build:** desde `docs-site/`, `pnpm build` (Holocron genera salida RSC/SSR según su plugin; el build de Cloudflare puede requerir `CLOUDFLARE_ENV` si usáis entornos en wrangler — ver [docs de Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/)).
4. **Preview local edge:** si el plugin de Cloudflare está cableado en Vite, `vite dev` puede ejecutar workerd; si no, seguid con `:5173` clásico hasta que el PR lo active.
5. **Deploy:** `pnpm exec wrangler deploy` (y `--env preview` solo si el build se hizo con la variable de entorno que corresponda a ese entorno).

Cada Worker necesita un **`export default` con `fetch`** que delegue al handler de la app (patrón estándar de Cloudflare). Holocron no lo genera por ti; sin ese export, el deploy no atiende tráfico.

**Observabilidad mínima** (recomendado en `wrangler.jsonc` cuando exista):

```jsonc
{
  "observability": {
    "enabled": true,
    "traces": { "enabled": true }
  }
}
```

Logs en vivo: `wrangler tail` (filtra con `--status error` si hace falta). Histórico en el dashboard → Workers & Pages → tu worker → Observability.

## Productos y cómo los usaríamos aquí

### Workers + Holocron (`docs-site`)

- **Objetivo:** servir esta documentación en el edge con el mismo contenido que ves en `:5173`.
- **Estado:** dogfood en Vite; dependencias Cloudflare ya en el árbol de `docs-site`, falta manifest wrangler en git.
- **No inventar:** no hay comando `spiceflow deploy` ni CLI Holocron de deploy en este repo — solo Wrangler + build del sitio.

### DNS, CDN y SSL

- Delante de **web** y del **hostname de docs** cuando estén publicados.
- Certificados gestionados en el proxy; revalida cadena si el origen cambia.

### R2

- Buckets para artefactos de build, exports JSON de demo, o copias de documentación estática si algún día hacemos snapshot fuera del Worker.
- Revisa [precios R2](https://developers.cloudflare.com/r2/pricing/) antes de comprometer volumen en el BMC.

### KV, Queues, Durable Objects

- **KV:** caché de páginas HTML de docs en edge (solo si implementamos middleware de caché; patrón similar al de guías públicas de frameworks RSC en Workers).
- **Queues / DO:** reservados para coordinación liviana (presencia, colas de webhooks) — **out of scope** del hackathon salvo issue explícito.

### `apps/web` (Next)

- Sigue siendo **Next en Node** en el código actual. Cloudflare entra sobre todo como **DNS/CDN** delante del hosting que elijáis, no como reescritura automática a Workers.

### `apps/api` (Nest, fase 2)

- Proxy SDP y secretos en servidor Node. En Cloudflare: subdominio `api.` con reglas WAF/rate limit básicas en Free; el proceso Nest corre fuera de Workers.

## Cuotas del plan Free (referencia interna)

Cifras de una investigación interna (diciembre 2026). **Verificad en la documentación oficial** antes de producción o compromisos en el BMC.

| Área | Nota interna | Uso en Humanitarian |
| --- | --- | --- |
| Website (DNS, CDN, SSL, DDoS/WAF básico) | Free sin tarjeta según política vigente | Dominio demo + estáticos |
| Workers | ~100 000 solicitudes/día (referencia) | Holocron + BFF futuro |
| R2 | ~10 GB/mes en tier gratuito (referencia) | Artefactos, no PII |
| Durable Objects | ~100 000 req/día, límites de duración × memoria (referencia) | Solo si diseño lo pide |

Enlaces oficiales: [Límites Workers](https://developers.cloudflare.com/workers/platform/limits/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/) · [Límites Durable Objects](https://developers.cloudflare.com/durable-objects/platform/limits/).

### Cuándo Free no alcanza

- Tráfico o invocaciones por encima de los límites diarios → upgrade o híbrido (API en servidor dedicado, estáticos en CDN).
- WAF avanzado, retención larga de logs o compliance que exija otro proveedor.
- Después del hackathon: repetir checklist de cuotas y TOS.

## Checklist antes de un demo público

- [ ] Origen real detrás de proxy naranja responde HTTPS válido.
- [ ] API no cacheada en edge por error (revisar `Cache-Control` y reglas de página).
- [ ] Secretos y claves Stellar **nunca** en R2 público ni en vars de Worker commiteadas.
- [ ] `make doctor` / bootstrap local verde para quien presenta.
- [ ] Cuotas Free contrastadas con la doc oficial de Cloudflare.

## Enlaces en este monorepo

- [Conceptos clave](../architecture/key-concepts)
- [Empezar en local](../../docs/how-to/getting-started/index)
- [Tokens de diseño](../../tokens/README) — CSS generado para Holocron

## Referencias externas

- [Cloudflare Workers docs](https://developers.cloudflare.com/workers/)
- [Workers Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/)
- [Holocron](https://holocron.so/) — motor de este sitio de docs
- [Spiceflow / Cloudflare](https://getspiceflow.com/cloudflare) — ejemplo de guía de deploy (otro framework, misma familia edge)