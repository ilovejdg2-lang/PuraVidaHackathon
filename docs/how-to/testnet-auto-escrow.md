# Liberación automática del escrow de demo (Stellar Testnet)

La ruta de campaña registrada `/escrow?campaignId=…` permite optar por liberar USDC de prueba al alcanzar la meta. La billetera Testnet **designada por la organización** firma la creación; cada donante firma su aporte. Acc2 aprueba y Acc3 firma la liberación desde el servidor: **no hay verificación humana independiente ni comprobación de evidencia** en este modo. El receptor del contrato es la billetera designada de la organización, no un proveedor.

## Configuración de servidor

1. Aplicar `supabase/migrations/202612080001_testnet_auto_release.sql` antes de habilitar el worker.
2. Configurar en la API las direcciones públicas de roles `ESCROW_DEMO_APPROVER_ADDRESS`, `ESCROW_DEMO_RELEASE_SIGNER_ADDRESS`, `ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS` y `ESCROW_DEMO_PLATFORM_ADDRESS`, todas distintas entre sí, del administrador y de la billetera de la organización.
3. Guardar **solo en el gestor de secretos del servidor** las semillas Testnet `ESCROW_DEMO_APPROVER_SECRET` y `ESCROW_DEMO_RELEASE_SIGNER_SECRET`, correspondientes exactamente a Acc2 y Acc3. No usar fondos de Mainnet ni variables `NEXT_PUBLIC_*`. Configurar `TRUSTLESS_WORK_API_KEY` y el acceso Postgres habituales.
4. Habilitar `ESCROW_AUTO_RELEASE_TESTNET=true` únicamente en el despliegue Testnet. Sin semillas válidas la API no inicia; sin esta bandera el worker no se ejecuta. Activar explícitamente la casilla de liberación automática **antes de preparar** cada campaña. Las campañas previas permanecen manuales.

El worker concilia periódicamente aportes confirmados con ledger verificado y el saldo del contrato. Requiere que la meta y el saldo coincidan exactamente, comprueba los roles y el estado del contrato y persiste cada XDR firmado antes de enviarlo. Consulta Horizon Testnet y el estado del contrato antes de pasar de aprobación a liberación y de liberación a confirmado. En caso de XDR vencido o respuesta ambigua **no crea otro automáticamente**: conserva el hash y muestra un error para revisión operacional. No modificar las semillas mientras existan operaciones pendientes.

El estado y los hashes se muestran en `/organizacion/campanas/[id]/custodia`. La ruta `/escrow/demo` usa un proxy heredado sin registro de despliegue de campaña y **no participa** en esta automatización. No se ha realizado una liberación pública end-to-end sin disponer de las cuentas Testnet de prueba.
