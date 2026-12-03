---
title: Checklist post-clone (equipo)
description: Qué debe funcionar tras clonar el monorepo — útil para onboarding y demos locales.
---

# Checklist post-clone (equipo)

Usa esta lista después de un **clone fresco** (worktree incluido) para confirmar que tu máquina puede desarrollar y hacer demo en local. Marca lo que ya verificaste.

Como referencia de otro bootcamp (no es este repo): el equipo contrastó con [Oppia día 1](https://github.com/Oppia-Software-Labs/rwa-launchpad-bootcamp/blob/main/dia-1/README.md) y [día 3 DEMO](https://github.com/Oppia-Software-Labs/rwa-launchpad-bootcamp/blob/main/dia-3/DEMO.md). Aquí **no** hay carpetas `dia-1/` ni scripts `*-tool.sh`; el equivalente es `make` + Podman.

## Oppia → este monorepo (equivalencias)

| En el bootcamp Oppia | Aquí |
| --- | --- |
| Rust + WASM + CLI en el host | Preferido: **`make doctor`** (herramientas en Podman). CLI en host opcional. |
| `cargo test` en día 1 | **`make contracts-test`** |
| `stellar contract build` | **`make contracts-build`** o `make infra-onchain` |
| Alice en testnet + Friendbot SDF | **Local primero:** `make stellar-up`, red `local`, Friendbot en :8000. Testnet cuando hagáis demo pública. |
| `stellar.toml` SEP-1 | Fuera de la fase 1 actual; no bloquea el checklist local. |
| Deploy y scripts día 3 | Producto: `apps/web` + `packages/stellar`. Para validar clone: Horizon/RPC vivos + tests verdes. |

## Checklist — entorno local

Desde la raíz del repo.

### A. Runtime

- [ ] Podman rootless: `podman info` muestra `rootless=true`
- [ ] `make doctor` termina OK (imagen `localhost/puravida-node:24-alpine` con bash)
- [ ] Enlaces `.cursor` → `.agents` (incluido en `doctor`)

### B. Capas de aplicación

- [ ] `make install` (pnpm en Podman)
- [ ] `make tokens` → existen `tokens/generated/holocron-tokens.css` y paleta MUI
- [ ] `make domain` y `make infra-ts` OK
- [ ] `make presentation` (build de `apps/web`) o `make verify` completo
- [ ] `make application` (build de `apps/api`) OK

### C. Contratos

- [ ] `make contracts-test` verde ([unit-tests](./unit-tests))
- [ ] `make contracts-build` produce WASM

### D. Red Stellar en localhost

- [ ] `make stellar-up` — contenedor `puravida-stellar`
- [ ] `curl -sS -o /tmp/horizon.body -w '%{http_code}\n' http://127.0.0.1:8000/` → **200**
- [ ] `make stellar-status` — RPC responde (POST `getHealth` a `/rpc`)
- [ ] Passphrase local: `Standalone Network ; February 2017` ([por qué](./local-network#por-qué-el-passphrase-lleva-february-2017))
- [ ] (Opcional) `stellar network add local …` y fundar `alice` con Friendbot local

### E. Servicios para demo

- [ ] `make bootstrap` o `make dev` — web :3000 y API :3001 responden
- [ ] (Opcional) `make docs-bootstrap` — Holocron :5173

### F. Apagado

- [ ] `make down` cuando termines

## Atajo

```bash
make doctor
make verify
make stellar-up && make stellar-status
make bootstrap
```

## Qué no copiar del bootcamp Oppia

- Rutas `dia-1/` y scripts del día 3 — no existen aquí.
- Obligar toolchain **solo** en el host — el flujo del equipo es Podman.
- Usar **solo** Friendbot testnet para validar un clone — probad Quickstart local primero.

## Más lectura

- [Red local](./local-network) · [Unit tests](./unit-tests)
- Oppia: [día 1](https://github.com/Oppia-Software-Labs/rwa-launchpad-bootcamp/blob/main/dia-1/README.md) · [día 3 DEMO](https://github.com/Oppia-Software-Labs/rwa-launchpad-bootcamp/blob/main/dia-3/DEMO.md)