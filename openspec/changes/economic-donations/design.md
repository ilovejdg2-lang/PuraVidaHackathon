## Context

Identidad proporciona el UUID de Supabase y la billetera Testnet verificada. Campañas vincula una organización y un escrow. Trustless Work devuelve un XDR de depósito. Cavos firma en la web. El registro canónico es `resq.campaign_contributions`.

## Goals / Non-Goals

**Goals**. Saldo exacto, preparación idempotente, firma en cliente, evidencia verificable, registro recuperable, historial privado y progreso público coherente.

**Non-Goals**. Mainnet, pagos fiscales, reembolsos iniciados por el módulo, desembolsos y gestión de campañas o escrows.

## Decisions

- El servidor de Next reutiliza las rutas de escrow para la preparación y el envío autenticados. Un rol PostgreSQL específico tiene acceso acotado a la elegibilidad y la persistencia del intento. Nest valida las contribuciones de forma independiente y expone historial, comprobantes y saldo. Next puede completar el recorrido on-chain con Nest detenido.
- La preparación vincula actor, billetera, campaña, contrato y USDC Testnet. El destino procede de PostgreSQL y se contrasta con los metadatos del escrow y la organización. El servidor entrega XDR después de validar su invocación y autorización. Se guarda el hash del sobre a enviar antes de contactar con la red.
- Nest confirma solo un depósito inequívoco obtenido de Stellar RPC Testnet. Verifica éxito, invocación de escrow, contrato del activo derivado del emisor, dirección donante, destino y unidades del evento efectivo. La identidad se compara con la billetera verificada. El pagador de la comisión puede ser distinto. Resultado provisional o desconocido mantiene el intento recuperable.
- La misma clave de idempotencia y los mismos datos reutilizan el intento. Otro importe, billetera o campaña con la misma clave devuelve conflicto. Red, hash e índice identifican la operación. Si aparece más de un depósito inequívoco por operación se requiere ampliar la clave antes de admitir el formato.
- La meta de la campaña es informativa. Los límites del contrato y del saldo controlan el importe. Una pausa impide nuevos intentos y permite reconciliar depósitos ya autorizados. Los registros históricos se conservan. Los totales públicos excluyen aportes sin evidencia y registros de demo.
- Historial y comprobantes se filtran por titular. Los recibos usan la fecha del ledger e identifican Stellar Testnet. La vista pública conserva monto y referencia de red sin exponer identificadores privados.

## Risks / Trade-offs

- La retención de RPC es limitada → reconciliar pendientes desde servidor y conservar ledger y evidencia en PostgreSQL.
- El formato V2 y el patrocinio efectivo dependen del entorno → obtener una muestra Testnet con Daniel antes de declarar validado el depósito.
- Un escrow mal asociado desvía fondos → validar metadatos, activo y destino y exigir una asociación única cuando se habiliten aportes.
- Una respuesta perdida tras el envío puede generar un doble aporte → guardar el hash antes del envío y recuperar el mismo intento.
