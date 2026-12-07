---
rendering: static
title: Stellar: CLI local + fixes de podman-rust.sh
description: Hallazgo 2026-12-05 — CLI local y fixes de Podman/container.
---

# Stellar: CLI local + fixes de `podman-rust.sh`

- **CLI local instalado:** `stellar 25.1.0` en `~/.cargo/bin` (homebrew + cargo presentes).
- **Fix 1 (cargo no encontrado en container):** `podman-rust.sh` usaba `bash -lc`
  (login shell), que resetea PATH y perdía `/usr/local/cargo/bin`. Se agregó
  `export PATH=/usr/local/cargo/bin:/opt/stellar-cli/bin:$PATH`.
- **Fix 2 (feature inexistente):** `cargo install --features opt` fallaba porque
  `stellar-cli` v30 no tiene la feature `opt`. Se quitó `--features opt`.
- **Local testnet:** se usa `make stellar-up` (Podman rootless + `stellar/quickstart`).
  El CLI `stellar container start` es la alternativa oficial pero asume **Docker**
  (equivalente a `docker run -p 8000:8000 stellar/quickstart`); para Podman requeriría
  socket Docker-API. Se mantiene el camino Podman en el Makefile.
