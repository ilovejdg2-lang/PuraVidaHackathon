---
rendering: static
title: Evidencia — flag obsoleto --enable-stellar-rpc en Stellar Quickstart
description: Hallazgo — el arranque de stellar-up fallaba por un flag deprecado; el flag correcto es --enable core,horizon,rpc.
---

# Evidencia — flag `--enable-stellar-rpc` obsoleto en Stellar Quickstart

- **Fecha:** 2026-12-07.
- **Entorno:** local Podman rootless; `make bootstrap` en el worktree `authscreen-fix`.
- **Área:** `stellar-up` / `podman-stellar-quickstart.sh`.

## Anomalía

En `make bootstrap`, el target `stellar-up` fallaba: el container `puravida-stellar`
nunca llegaba a quedar healthy y Horizon no respondía. El log del container era:

```text
Unknown container arg --enable-stellar-rpc
```

## Causa raíz

El script `podman-stellar-quickstart.sh` pasaba el flag `--enable-stellar-rpc`
al image `docker.io/stellar/quickstart:latest`. **Ese flag ya no existe** en la
versión actual del Quickstart: fue deprecado y reemplazado por la variante
`--enable core,horizon,rpc` (o `--enable rpc` para un subconjunto).

## Fuente del descubrimiento (dónde se halló)

1. **Evidencia empírica directa:** el log de error del propio container
   (`Unknown container arg --enable-stellar-rpc`), obtenido con
   `podman logs puravida-stellar`.
2. **Documentación oficial:** el README del repo
   [`stellar/quickstart`](https://github.com/stellar/quickstart) (sección
   "Service Options"), que documenta `--enable core,horizon,rpc,lab` y
   `--enable rpc`. Nota del README: en modo `--local`, `core` siempre corre, y
   `horizon` se levanta cuando se pide `rpc`.

## Evidencia de verificación

Con el flag corregido, el container arranca y Horizon responde:

```bash
podman run -d --name puravida-stellar -p 127.0.0.1:8000:8000 \
  docker.io/stellar/quickstart:latest --local --enable core,horizon,rpc
# → Horizon HTTP 200 (tras ~27 s), stellar-core synced, RPC habilitado
```

## Conclusión / decisión

- Actualizar `podman-stellar-quickstart.sh` para usar `--enable core,horizon,rpc`
  en lugar de `--enable-stellar-rpc`.
- Con esto `stellar-up` queda healthy y el bootstrap puede completar.
