---
rendering: static
title: Evidencia — G-address fondeada en Testnet
description: Bitácora de la Hackathón — experimento local con el Stellar CLI.
---

# Evidencia — G-address fondeada en Testnet (CLI local)

- **Change OpenSpec:** `identity-persistence` (sección 3: integración y demo).
- **Fecha:** 2026-12-07.
- **Entorno:** local, con Podman rootless disponible; CLI `stellar` en el host
  (`/home/kvttvrsis/.cargo/bin/stellar`).
- **Propósito:** cubrir la parte de billetera/testnet de 3.1–3.2 sin dependencia
  de cuenta real ni de GCP (#20).

## Comando

```bash
stellar keys generate --fund cora-local-test
```

## Salida

```
✅ Key saved with alias cora-local-test in "/home/kvttvrsis/.config/stellar/identity/cora-local-test.toml"
✅ Account cora-local-test funded on "Test SDF Network ; September 2015"
```

## Resultado

- **G-address:** `GADT43XMEPU732M3TSBGYFOBZIFLFHOWFAPTOXJMHSG3RXVIJ2X6MXIR`
- **Red:** Test SDF Network ; September 2015 (testnet).
- Se obtiene con `stellar keys address cora-local-test`.

## Conclusión

La generación y fondeo de una cuenta en testnet es reproducible y local vía CLI;
no requiere GCP ni cuenta real. Queda pendiente el tramo de OAuth Google (sesión,
3.1) y el ensayo del aporte sin Nest (3.3) con los módulos del equipo.

## Cómo reproducir

Ver el how-to: `docs/how-to/stellar/testnet-gaddress-cli.md`.
