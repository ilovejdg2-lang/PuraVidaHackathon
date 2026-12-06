---
rendering: static
title: Empezar — How-to
description: Tutorial corto para levantar el monorepo en local — apps, red Stellar y tests de contratos.
---

# Empezar

Si acabas de clonar el repo, esta es la ruta más corta para ver algo funcionando en tu máquina. El equipo prefiere **Podman en modo rootless**: Rust, Stellar CLI y Quickstart corren en contenedores, así que no hace falta pelear con el toolchain en el host.

## Qué vas a tener al terminar

- **Web** en `http://127.0.0.1:3000` y **API** en `http://127.0.0.1:3001` (después de `make bootstrap` o `make dev`).
- **Horizon y RPC** de una red Stellar local en `http://127.0.0.1:8000`.
- **Tests unitarios** de los contratos Soroban en verde.
- Si te interesa la documentación: Holocron en `http://127.0.0.1:5173` con `make docs-bootstrap`.

## Paso a paso

Comprueba que tu entorno está listo:

```bash
make doctor
```

Ese comando prepara la imagen `localhost/puravida-node:24-alpine` y valida Podman rootless.

Levanta apps, contratos y la red local de una vez:

```bash
make bootstrap
```

Instala dependencias, compila capas, ejecuta `contracts-test` y arranca Quickstart Stellar.

Solo para leer docs en local:

```bash
make docs-bootstrap
```

## Donativos materiales (bienes)

Separado del dinero en cadena: aportes multi-ítem, etiquetas `PK-…`, recepción org, chat y correo sandbox por zona.

- [Hub materiales](../materials/index)
- [Dogfood seguimiento](../materials/material-tracking)
- [Etiquetas QR o número](../materials/etiquetas-qr)
- [Migraciones](../materials/apply-migrations)

OpenSpec: `material-tracking-chat-geo` · spec `openspec/specs/material-tracking/spec.md`.

## Stellar y contratos

- [Checklist post-clone](../stellar/clone-checklist) — lo que conviene validar cuando entra alguien nuevo (equivalencias si vienes de otro tutorial o bootcamp).
- [Red local (Quickstart)](../stellar/local-network) — URLs, passphrase y por qué el nombre lleva «February 2017».
- [Testing de contratos Soroban](../stellar/contract-testing) — hub (unit, auth, events, integración) + [índice oficial Stellar](https://developers.stellar.org/docs/build/guides/testing/index).
- [Unit tests Soroban](../stellar/unit-tests) — profundidad del patrón `Env::default()` y `make contracts-test`.
- [Donativos económicos (Testnet)](../stellar/economic-donations) — USDC, reconciliación Nest.
- [Escrow Trustless Work (Testnet)](../stellar/trustless-work-escrow) — piloto de creación y depósitos con Cavos y USDC de prueba.

## Analytics y medición

- [PostHog Cloud (setup, eventos, CAC)](../analytics/posthog) — telemetría de producto y cómo leer las métricas clave.
- [Definición de métricas](../../business/02-solucion-validacion/14-metricas-de-impacto) — North Star, AARRR y on-chain (en elaboración, PR #35).
- [OKR](../../business/02-solucion-validacion/08-okr) — metas por fase (en elaboración, PR #35).

## Playbooks

Los procedimientos para decidir bajo incertidumbre (no solo listas de comandos) están en [playbooks/](../../playbooks/index). Si el equipo escribe uno nuevo, va ahí y se enlaza desde esa página índice.

## Raise on-chain (cuando toque)

La fase 1 del producto — raise on-chain con Cavos en el cliente — está en el change OpenSpec `2026-03-26-raise-on-chain-cavos-minimal`. Podéis implementarlo cuando el diseño esté cerrado; no es prerequisito del bootstrap de arriba.
