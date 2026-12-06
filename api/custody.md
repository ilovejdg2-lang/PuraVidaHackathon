# Custodia de fondos (backend, Testnet)

El módulo reside en `apps/api/src/custody/`, con la validación criptográfica de XDR en `packages/stellar/` (infraestructura del backend) y la interfaz de revisión en `apps/web/app/organizacion/campanas/[id]/custodia/`. Usa Trustless Work Core API V2 beta (`https://beta.api.trustlesswork.com`), escrow *Single Release* y USDC de Circle en Stellar Testnet. El backend nunca firma transacciones ni almacena claves privadas.

## Configuración

Aplicar, en orden, las migraciones `supabase/migrations/202612030001_identity.sql`, `202612040001_campaigns.sql`, `202612040002_transparency.sql`, `202612040003_economic_donations.sql`, `202612040004_custody.sql` y `202612040005_custody_approvals.sql`. La API necesita `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (solo para archivos privados) y `TRUSTLESS_WORK_API_KEY` (clave **V2 beta**, secreta, sin `NEXT_PUBLIC_`). La cuenta de servicio de Postgres usa el rol `resq_api`. El backend arranca con `pnpm dev:api` desde la raíz. Los endpoints de escritura requieren un JWT válido de Supabase (`Authorization: Bearer ...`).

El contrato debe estar registrado en `resq.campaigns.escrow_contract_id` y tener `engagementId` igual al UUID de la campaña. La billetera beneficiaria debe estar designada y vigente en `resq.designations`, y debe coincidir con `roles.receiver` del contrato; las billeteras del verificador y del firmante deben pertenecer a perfiles activos vinculados en `resq.wallets`. El flujo de despliegue autenticado confirma la transacción y el contrato antes de vincularlos; el antiguo demo de Next permanece solo para desarrollo.

## Endpoints

Todos bajo `/v1/campaigns/:campaignId/custody`. `:campaignId` y `:releaseId` son UUID.

| Método y ruta | Función |
| --- | --- |
| `GET /balances` | Recaudado: depósitos indexados de TW; disponible: saldo USDC leído en cadena; desembolsado: liberaciones **brutas** indexadas de TW. Incluye las fuentes y advertencia de retraso del indexador. |
| `POST /deploy/prepare` | Operador verificado con la billetera beneficiaria designada prepara **un solo** escrow por campaña; el backend toma título y meta de la campaña, y exige roles distintos. El XDR preparado se guarda para evitar una segunda creación si se cancela la firma. |
| `POST /deploy/submit` | Verifica que la billetera designada firmó exactamente el XDR preparado en Testnet; envía la transacción y devuelve `submitted` o `ready` si ya se verificó el contrato. |
| `POST /deploy/reconcile` | Tras una demora en el indexador, comprueba transacción y contrato, vincula el escrow a la campaña y habilita el destino de donación. Nunca reenvía la transacción. |
| `POST /releases` | Operador de organización verificada solicita desembolso total. Body: `{ "justification": "...", "evidenceIds": ["<uuid>"] }`. Requiere evidencias previas y saldo on-chain igual al monto definido en escrow; se registra como `requested`, **no paga**. |
| `POST /releases/:releaseId/review` | Verificador independiente cuyo wallet está vinculado confirma una aprobación **ya registrada en el hito on-chain**. Body: `{ "address": "G..." }`. Estado local `approved`. |
| `POST /releases/:releaseId/prepare` | Firmante autorizado distinto del solicitante y del verificador recibe `{ unsignedXdr, txHash, contractId }` para firmar fuera del backend. Body: `{ "address": "G..." }`. Solo se prepara una vez por solicitud. |
| `POST /releases/:releaseId/submit` | Envía `{ "signedXdr": "..." }` a TW únicamente si la firma de la billetera designada corresponde **exactamente** al XDR preparado y a su hash Testnet. Devuelve `confirmed` solo si TW devuelve recibo y el contrato refleja `released`; en caso de retraso devuelve `submitted`. |
| `POST /releases/:releaseId/reconcile` | Revisa un envío `submitted`: verifica éxito del hash en Horizon y `released` en el contrato antes de pasar a `confirmed`. |

La aprobación on-chain del hito (`approve-milestones`) se prepara mediante `POST /releases/:releaseId/approval/prepare` con `{ "address": "G..." }`, se firma con la billetera Cavos del verificador y se envía mediante `POST /releases/:releaseId/approval/submit` con `{ "signedXdr": "..." }`. Después se llama a `/review`: solo marca la solicitud aprobada cuando Horizon y el escrow reflejan la aprobación del verificador. El cliente que firme debe usar **Testnet** y firmar el XDR exacto sin volver a prepararlo. Las tasas de TW/Stellar pueden reducir lo recibido respecto al monto bruto liberado. Una solicitud no equivale a una transferencia.

`GET /evidences` requiere sesión de operador de la organización o de un verificador con billetera vinculada al escrow y devuelve enlaces temporales de acceso a archivos privados. `POST /evidences/upload?title=...&description=...` recibe el archivo crudo como `image/jpeg`, `image/png` o `application/pdf` (máximo 5 MB); valida la firma del archivo y lo guarda en el bucket privado `custody-evidence`. Requiere `SUPABASE_SERVICE_ROLE_KEY` **solo en la API** y la migración `202612040005_custody_approvals.sql`; nunca exponer esa clave al navegador. La interfaz está en `/organizacion/campanas/:id/custodia` y también permite registrar enlaces HTTPS externos (no se almacenan ni se consideran archivos privados).

## Sitio público en Testnet

Aplicar también `supabase/migrations/202612050006_escrow_deployment_intents.sql` antes de publicar. En producción `/escrow?campaignId=<uuid>` usa el backend Nest para preparar, firmar y verificar un escrow de campaña. El antiguo demo de deploy, fund y submit de Next se mantiene limitado a desarrollo: no se expone el relay genérico de XDR ni la donación directa a contratos arbitrarios. La donación **a campañas** sí está disponible mediante `/campanas/:id/donar`, con sesión, billetera verificada, idempotencia, validación del depósito firmado y consulta del destino. El navegador necesita `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CAVOS_APP_ID`, el dominio registrado en Cavos y Supabase; API y servidor Next necesitan `TRUSTLESS_WORK_API_KEY` privada cada uno para sus respectivos flujos. Aunque `NODE_ENV=production`, las transacciones siguen siendo únicamente **Stellar Testnet** y USDC de prueba. No usar estas claves ni este emisor para Mainnet.

**Limitaciones:** no hay credenciales ni transacciones reales del equipo en esta rama; se probaron validaciones y estados con dobles de prueba. Los endpoints antiguos de transparencia para solicitar, revisar o confirmar desembolsos rechazan campañas con escrow para impedir confirmaciones manuales sin prueba on-chain. Las políticas de sobre-recaudación, reembolsos y cancelación aún no están definidas: por seguridad, una liberación se bloquea si el saldo on-chain difiere del monto configurado en el contrato. Un fallo de red entre el envío a TW y el registro local requiere reconciliación operativa; no se debe repetir ciegamente la transacción.

Referencias: [saldo en cadena](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/escrow-information/get-escrow-balances.md), [consulta financiera](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/escrow-information/get-multiple-escrow-balance.md), [estado del contrato](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/escrow-information/get-escrow.md), [liberación](https://docs.trustlesswork.com/trustless-work/v2-en/api-rest/deploy/release-funds.md).
