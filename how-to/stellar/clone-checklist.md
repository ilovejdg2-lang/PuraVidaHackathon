---
rendering: static
title: Checklist post-clone (equipo)
description: Qué debe funcionar tras clonar el monorepo — útil para onboarding y demos locales.
---

# Checklist post-clone (equipo)

Usa esta lista después de un **clone fresco** (worktree incluido) para confirmar que tu máquina puede desarrollar y hacer demo en local. Marca lo que ya verificaste.

Este monorepo no sigue el layout de carpetas «día 1 / día 3» ni scripts sueltos tipo `*-tool.sh` que ves en muchos bootcamps: aquí el punto de entrada es **`make` + Podman**.

## Tutoriales ajenos vs este repo (equivalencias)

Si vienes de otro curso o de un repo de ejemplo con otra estructura, esta tabla te orienta sin asumir rutas idénticas:

| Patrón habitual en otros materiales | Aquí |
| --- | --- |
| Rust + WASM + CLI instalados en el host | Preferido: **`make doctor`** (herramientas en Podman). CLI en host opcional. |
| `cargo test` en la carpeta del contrato | **`make contracts-test`** |
| `stellar contract build` | **`make contracts-build`** o `make infra-onchain` |
| Alice en testnet + Friendbot SDF | **Local primero:** `make stellar-up`, red `local`, Friendbot en :8000. Testnet cuando hagáis demo pública. |
| `stellar.toml` SEP-1 | Fuera de la fase 1 actual; no bloquea el checklist local. |
| Deploy y scripts de demo del último día | Producto: `apps/web` + `packages/stellar`. Para validar clone: Horizon/RPC vivos + tests verdes. |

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

- [ ] `make contracts-test` verde — hub: [contract-testing](./contract-testing) · oficial: [Contract Testing (Stellar)](https://developers.stellar.org/docs/build/guides/testing/index) · detalle unit: [unit-tests](./unit-tests)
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

## Qué no copiar a ciegas

Cada bootcamp organiza carpetas y scripts distinto. Estas son trampas que el equipo ya vio al mezclar materiales externos con este repo:

- **Rutas fijas del curso** (`dia-1/`, `dia-3/`, scripts de un solo día) — aquí no existen; busca el `Makefile` y `how-to/stellar/`.
- **Toolchain solo en el host** — si Podman y `make doctor` funcionan, no hace falta duplicar Rust/Stellar CLI en tu usuario salvo que lo quieras explícitamente.
- **Validar el clone solo con Friendbot en testnet** — primero Quickstart local (`make stellar-up`); testnet es para demos compartidas, no para saber si tu clone compila.

## Más lectura

- [Red local](./local-network)
- [Contract Testing — Stellar](https://developers.stellar.org/docs/build/guides/testing/index) (índice oficial) · [Hub en este repo](./contract-testing) · [Unit tests](./unit-tests) (profundidad `Env` + `make contracts-test`)