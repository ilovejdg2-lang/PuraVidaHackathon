# Custodia de fondos (backend, Testnet)

El módulo reside en `apps/api/src/custody/`, con la validación criptográfica de XDR en `packages/stellar/` (infraestructura del backend). **No necesita cambios de frontend.** Usa Trustless Work Core API V2 beta (`https://beta.api.trustlesswork.com`), escrow *Single Release* y USDC de Circle en Stellar Testnet. Nunca firma transacciones ni almacena claves privadas.

## Configuración

Aplicar, en orden, las migraciones `supabase/migrations/202612030001_identity.sql`, `202612040001_campaigns.sql`, `202612040002_transparency.sql`, `202612040003_economic_donations.sql` y `202612040004_custody.sql`. La API necesita `DATABASE_URL`, `SUPABASE_URL` y `TRUSTLESS_WORK_API_KEY` (clave **V2 beta**, secreta, sin `NEXT_PUBLIC_`). La cuenta de servicio de Postgres usa el rol `resq_api`. El backend arranca con `pnpm dev:api` desde la raíz. Los endpoints de escritura requieren un JWT válido de Supabase (`Authorization: Bearer ...`).

El contrato debe estar registrado en `resq.campaigns.escrow_contract_id` y tener `engagementId` igual al UUID de la campaña. La billetera beneficiaria debe estar designada y vigente en `resq.designations`, y debe coincidir con `roles.receiver` del contrato; las billeteras del verificador y del firmante deben pertenecer a perfiles activos vinculados en `resq.wallets`. El módulo anterior de creación de escrows en `apps/web` **no** persiste esa relación en `resq.campaigns`: hace falta integrarlo antes de una prueba E2E con campañas reales.

## Endpoints

Todos bajo `/v1/campaigns/:campaignId/custody`. `:campaignId` y `:releaseId` son UUID.

| Método y ruta | Función |
| --- | --- |
| `GET /balances` | Recaudado: depósitos indexados de TW; disponible: saldo USDC leído en cadena; desembolsado: liberaciones **brutas** indexadas de TW. Incluye las fuentes y advertencia de retraso del indexador. |
| `POST /releases` | Operador de organización verificada solicita desembolso total. Body: `{ "justification": "...", "evidenceIds": ["<uuid>"] }`. Requiere evidencias previas y saldo on-chain igual al monto definido en escrow; se registra como `requested`, **no paga**. |
| `POST /releases/:releaseId/review` | Verificador independiente cuyo wallet está vinculado confirma una aprobación **ya registrada en el hito on-chain**. Body: `{ "address": "G..." }`. Estado local `approved`. |
| `POST /releases/:releaseId/prepare` | Firmante autorizado distinto del solicitante y del verificador recibe `{ unsignedXdr, txHash, contractId }` para firmar fuera del backend. Body: `{ "address": "G..." }`. Solo se prepara una vez por solicitud. |
| `POST /releases/:releaseId/submit` | Envía `{ "signedXdr": "..." }` a TW únicamente si la firma de la billetera designada corresponde **exactamente** al XDR preparado y a su hash Testnet. Devuelve `confirmed` solo si TW devuelve recibo y el contrato refleja `released`; en caso de retraso devuelve `submitted`. |
| `POST /releases/:releaseId/reconcile` | Revisa un envío `submitted`: verifica éxito del hash en Horizon y `released` en el contrato antes de pasar a `confirmed`. |

La aprobación on-chain del hito (`approve-milestones`) y la actualización de su estado son operaciones **externas** al flujo de solicitud: sin ellas Trustless Work rechazará la liberación. El cliente que firme debe usar la red **Testnet**, firmar el XDR exacto sin volver a prepararlo y enviar esa misma transacción al endpoint `/submit`. Las tasas de TW/Stellar pueden reducir lo recibido respecto al monto bruto liberado. Una solicitud no equivale a una transferencia.

**Limitaciones:** no hay credenciales ni transacciones reales del equipo en esta rama; se probaron validaciones y estados con dobles de prueba. Los endpoints antiguos de transparencia para solicitar, revisar o confirmar desembolsos rechazan campañas con escrow para impedir confirmaciones manuales sin prueba on-chain. Las políticas de sobre-recaudación, reembolsos y cancelación aún no están definidas: por seguridad, una liberación se bloquea si el saldo on-chain difiere del monto configurado en el contrato. Un fallo de red entre el envío a TW y el registro local requiere reconciliación operativa; no se debe repetir ciegamente la transacción.

Referencias: [saldo en cadena](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/escrow-information/get-escrow-balances.md), [consulta financiera](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/escrow-information/get-multiple-escrow-balance.md), [estado del contrato](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/escrow-information/get-escrow.md), [liberación](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/deploy/release-funds.md).
