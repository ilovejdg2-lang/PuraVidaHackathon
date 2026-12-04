# Piloto Trustless Work: escrow y depósitos (Testnet)

Este piloto usa **Trustless Work Core API V2 beta** (Single Release v2) y **Cavos**. No despliega el contrato Rust `donation-manager` del repositorio: Trustless Work despliega su propio contrato Soroban al firmar la organización. No hay fondos reales ni funciones de liberación de fondos.

## Preparación

1. Solicita una clave de **Core API V2 beta** en Trustless Work (no sirve la clave de V1). Crea una app Cavos en el entorno **development** con Stellar Testnet y registra `http://localhost:3000` como origen autorizado.
2. Copia `apps/web/.env.example` a `apps/web/.env.local` y configura `TRUSTLESS_WORK_API_KEY`, `NEXT_PUBLIC_CAVOS_APP_ID` y un `NEXT_PUBLIC_CAVOS_APP_SALT` estable. La clave Trustless Work es **solo de servidor**; jamás debe tener prefijo `NEXT_PUBLIC_`.
3. Desde la raíz: `pnpm install --frozen-lockfile` y `pnpm dev`. Abre `http://localhost:3000/escrow`. Necesitas Node >=24.9.0 y pnpm 11.1.2.
4. Prepara billeteras Testnet diferentes: organización (beneficiaria y service provider), administrador, verificador, firmante de liberación, plataforma y responsable de disputas. El administrador y el responsable de disputas deben ser independientes; la organización **no puede** ser verificador ni firmante de liberación. Los donantes pueden tener billeteras distintas sin ocupar un rol técnico.
5. Las cuentas Cavos deben estar creadas en Testnet y tener trustline para `USDC` del emisor `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. El demo crea la cuenta y solicita la trustline del donante; recarga USDC de prueba mediante [Circle Faucet](https://faucet.circle.com/). La organización beneficiaria también necesitará una trustline antes de recibir un futuro desembolso.

## Prueba manual

1. Conecta en Cavos la billetera de la organización. Introduce un identificador único de campaña, meta y las direcciones de los roles. Pulsa **Crear y firmar escrow**. Cavos firma el XDR construido por Trustless Work y el servidor envía la transacción firmada a Stellar. Copia el `contractId` y el hash confirmados.
2. Desconecta la organización y conecta el primer donante; asegúrate de que tenga USDC de Testnet. Introduce `contractId` y monto y pulsa **Depositar y bloquear**. Comprueba el hash y ledger devueltos y el contrato en [Escrow Viewer](https://viewer.trustlesswork.com/).
3. Repite con un segundo donante y verifica que las dos transacciones financian **el mismo contrato**. El saldo indexado puede tardar en reflejar el último ledger, aunque la transacción ya esté confirmada.

## Límites del piloto

- **Solo desarrollo:** sin autenticación de organización, rate limiting ni registro persistente de campañas/donativos; las rutas de escritura devuelven 403 en producción. No publiques el servidor de desarrollo ni una clave compartida en Internet.
- La comprobación por `engagementId` y plataforma evita duplicados **visibles en el indexador**, pero NO garantiza unicidad ante solicitudes simultáneas ni durante el retraso del indexador. La futura tabla de campañas deberá imponer unicidad transaccional `campaignId -> contractId`, registrar primero pendientes y después confirmar en cadena.
- El demo recibe `contractId` manualmente al donar porque los módulos de campañas y usuarios todavía no existen. La meta se guarda como importe del escrow; no hay política automática para sobre-/infrafinanciación, cancelaciones ni reembolsos. La comisión de plataforma se configura en 0%, pero pueden aplicar cargos de red o Trustless Work.
- La ruta de envío confirma `txHash` y `ledger` antes de mostrar éxito; **no** considera exitoso el mero XDR preparado. No existen aquí solicitudes, aprobación, liberación ni transferencia a beneficiarios.
- No se hicieron transacciones reales con credenciales del equipo durante el desarrollo. Ejecuta la prueba anterior antes de considerar completa la integración end-to-end.

Referencias: [Deploy V2](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/deploy/initialize-escrow.md), [Fund V2](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/deploy/fund-escrow.md), [Send transaction](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/stellar/send-transaction.md), [Cavos Stellar](https://docs.cavos.xyz/docs/stellar).
