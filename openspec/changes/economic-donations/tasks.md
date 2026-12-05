## 1. Base y prueba de protocolo

- [x] 1.1 Confirmar la base Git autorizada y validar este cambio OpenSpec.
- [ ] 1.2 Obtener evidencia de un depósito Testnet real y comprobar el formato de firma, autorización y evento de USDC.

## 2. Saldo, elegibilidad y preparación

- [x] 2.1 Consultar saldo, trustline y estado de cuenta de la billetera propia.
- [x] 2.2 Crear la migración incremental para intentos, vínculo de escrow, evidencia e historial.
- [x] 2.3 Preparar y enviar con las rutas de Trustless Work y firmar con Cavos desde el detalle de campaña.

## 3. Reconciliación y consulta

- [x] 3.1 Verificar por Stellar RPC y registrar de forma atómica e idempotente.
- [x] 3.2 Proteger la ruta de escritura de campañas y conservar el progreso y la transparencia con aportes verificados.
- [x] 3.3 Añadir historial privado, comprobante imprimible y contratos OpenAPI.

## 4. Validación

- [x] 4.1 Probar precisión y eventos de Stellar con XDR, y autorización, concurrencia, progreso y comprobantes con PostgreSQL local.
- [ ] 4.2 Ensayar tres donantes, progreso de 30 %, intento fallido y aporte con Nest detenido.
- [x] 4.3 Ejecutar Vitest, integración PostgreSQL con RPC simulado, lint, typecheck y build.

La confirmación real de extremo a extremo y la recuperación con Nest detenido requieren un escrow Testnet autorizado, credenciales de Trustless Work Core V2 y billeteras con USDC. Los hashes históricos anteriores a esta entrega requieren revisión operativa dentro de la disponibilidad de datos del ledger.
