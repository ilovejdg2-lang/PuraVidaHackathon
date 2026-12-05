# Donativos económicos en Stellar Testnet

1. Aplica las migraciones versionadas en orden. Crea un usuario PostgreSQL dedicado para Next y concédele `resq_donation_web`. Configura su cadena TLS como `DONATION_DATABASE_URL` en el servidor de Next. En Supabase permite como URL de redirección la ruta de donación local de la campaña. Configura Supabase, Cavos Development y `TRUSTLESS_WORK_API_KEY` de Core V2. En Nest, `DONATIONS_RECONCILIATION=true` activa los reintentos periódicos.
2. Con Daniel, confirma en Testnet el escrow Single Release V2, el identificador de la campaña, el receptor de la organización y USDC del emisor del piloto. Registra el vínculo desde una sesión administrativa de PostgreSQL y conserva la evidencia del despliegue. Usa los identificadores verificados del entorno.

   ```sql
   insert into resq.donation_escrows(campaign_id, contract_id, receiver_wallet_id)
   values ('UUID_CAMPAÑA', 'DIRECCIÓN_C_ESCROW', 'UUID_BILLETERA_DESIGNADA');
   ```

3. Marca la campaña activa y el escrow listo mediante la gestión existente. Vincula en Mi cuenta tres billeteras Testnet, habilita la trustline y gira USDC de prueba a cada una. En el detalle de la campaña elige **Donar a esta campaña**. Revisa el saldo, el monto y el destino antes de firmar.
4. Para la campaña con meta de 1.000, registra aportes de 100, 150 y 50 USDC Testnet. Conserva los tres hashes, compara los recibos, abre cada historial individual y verifica 300 USDC y 30 % en la vista pública. Repite con un intento fallido y con Nest detenido después de aprovisionar la identidad. Al volver Nest, revisa la confirmación en el historial.
5. Si Trustless Work o Stellar tarda, consulta el intento existente. Reenviar la misma preparación mantiene su hash. Si RPC ya no conserva el ledger, usa una fuente que conserve los metadatos de la transacción para la revisión operativa. Un reinicio de Stellar Testnet puede requerir volver a financiar y desplegar los datos de demo.

El proveedor, la organización y la cuenta que fondea el escrow pueden ser distintos. La evidencia se comprueba con el evento del activo emitido por Stellar y la invocación al contrato vinculado.

Para pasar la configuración de desarrollo a otra computadora, incluí el contenido PEM del certificado público de Supabase en `DATABASE_SSL_CA`, entre comillas dobles, en los archivos de entorno de Nest y Next. Ambas aplicaciones usan ese certificado para verificar TLS. Las conexiones PostgreSQL deben seguir usando sus respectivos usuarios de servicio. Compartí las credenciales privadas por el gestor de secretos del equipo.
