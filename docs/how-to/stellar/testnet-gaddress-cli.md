---
title: Generar una G-address fondeada en Testnet con el Stellar CLI
description: Probar la verificación de billetera sin cuenta real, generando y fondeando una cuenta en testnet con el CLI.
---

# Generar una G-address fondeada en Testnet (CLI)

Para probar el flujo de **verificación de billetera** (designación de G-address,
consulta de balance, escrow en Testnet) sin depender de una cuenta real ni de
credenciales de producción, se puede generar y **fondear una cuenta en la red de
pruebas de Stellar** directamente con el CLI.

## Prerrequisitos

- Stellar CLI (`stellar`) disponible. En este repo: `make stellar-up` levanta el
  container Podman rootless, o instalá el CLI en el host
  (`cargo install stellar-cli` / release oficial).
- Acceso de red a la testnet de Stellar (usa el *friendbot* público).

## Pasos

1. Generar y fondear la cuenta (la testnet la financia automáticamente):

   ```bash
   stellar keys generate --fund cora-local-test
   ```

   Salida esperada (una sola línea por token):

   ```
   ✅ Key saved with alias cora-local-test in "<…>/identity/cora-local-test.toml"
   ✅ Account cora-local-test funded on "Test SDF Network ; September 2015"
   ```

2. Obtener la **G-address** pública:

   ```bash
   stellar keys address cora-local-test
   ```

   Ejemplo:

   ```
   GADT43XMEPU732M3TSBGYFOBZIFLFHOWFAPTOXJMHSG3RXVIJ2X6MXIR
   ```

3. Usarla en el adaptador `packages/stellar` / módulo de identidad para la
   verificación de control (validación de G-address, lectura de Horizon en
   testnet, designación de billetera).

## Notas

- El *friendbot* de testnet otorga fondos **sin valor real**. Nunca usar estas
  claves en mainnet.
- La cuenta generada vive en el keyring local del CLI
  (`~/.config/stellar/identity/<alias>.toml`).
- Para reintentar con otra cuenta: cambiar el alias o borrar el archivo del
  keyring.
