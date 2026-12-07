---
rendering: static
title: Evidencia — imagen oficial stellar/stellar-cli reemplaza Containerfile rust manual
description: Hallazgo — el CLI Stellar en Podman fallaba por libdbus; existe imagen oficial SEP-58.
---

# Evidencia — imagen oficial `stellar/stellar-cli` (SEP-58) reemplaza Containerfile manual

- **Fecha:** 2026-12-07.
- **Entorno:** local Podman rootless; `make bootstrap` en el worktree `authscreen-fix`.
- **Área:** contracts (Rust / Stellar CLI) — targets `contracts-check` / `contracts-build` / `contracts-test`.

## Anomalía

`make bootstrap` fallaba en `contracts-build` con `Error 127`:

```text
stellar: error while loading shared libraries: libdbus-1.so.3:
cannot open shared object file: No such file or directory
```

## Causa raíz

La imagen base `docker.io/library/rust:1.85-bookworm` **no incluye** `libdbus-1.so.3`,
pero el CLI `stellar` (instalado vía `cargo install`) la necesita en runtime
(aunque sea para features no usadas en el build). No era un problema de código.

Además, `podman-rust.sh` corría con `bash -lc` (login shell), que resetea el
`ENV PATH` del contenedor y perdía `cargo` → primer `Error 127` (ya resuelto
cambiando a `bash -c`).

## Descubrimiento: imagen oficial

Stellar Foundation publica una imagen oficial multi-arch del CLI:

- Repo: [stellar/stellar-cli-docker](https://github.com/stellar/stellar-cli-docker)
- Docker Hub: `docker.io/stellar/stellar-cli:30.0.1`
- **SEP-58-compatible** (builds reproducibles).
- Ya incluye: `libdbus-1-3`, `libssl3`, `libudev1`, toolchain Rust +
  target `wasm32v1-none`, y el CLI `stellar` con `ENTRYPOINT ["stellar"]`,
  `WORKDIR /source`, user `stellar` (UID 1000).
- Pins: base rust por digest multi-arch + `stellar-cli` por commit SHA.

Esto reemplaza la necesidad de construir un `rust.Containerfile` propio con
`libdbus-1-3` (opción que había iniciado).

## Evidencia

```bash
podman manifest inspect docker.io/stellar/stellar-cli:30.0.1   # existe, amd64/arm64
podman run --rm docker.io/stellar/stellar-cli:30.0.1 --version # OK
podman run --rm --entrypoint cargo docker.io/stellar/stellar-cli:30.0.1 --version # OK
```

`builds.json` del repo oficial confirma que `30.0.1` está publicado.

## Conclusión / decisión

- Usar la imagen oficial `docker.io/stellar/stellar-cli:30.0.1` como base para los
  targets de contracts en lugar de `rust:1.85-bookworm` + Containerfile manual.
- Ajustar `podman-rust.sh` para: montar el contrato en `/source`, usar el
  entrypoint correcto para `cargo` vs `stellar`, y preservar el cache de cargo
  en `/stellar/.cargo` (volumen persistente).
- Con esto se elimina el fix ad-hoc de `libdbus` en la imagen custom.
