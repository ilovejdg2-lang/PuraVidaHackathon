## Why
El recorrido de Guanacaste necesita distinguir quién reporta una necesidad, quién suministra los alimentos y quién puede aprobar la entrega. El ADR 0001 permite completar el aporte con el cliente y Stellar aunque Nest esté apagado.

## What Changes
- Incorporar identidad verificable con Google y Supabase, directorios institucionales y persistencia PostgreSQL.
- Entregar políticas por recurso a Backend 2 y direcciones designadas a Backend 3.
- Vincular billeteras Cavos Testnet mediante prueba de control con caducidad.

## Capabilities
### New Capabilities
- `identity-persistence`: identidad personal, institucional y de billetera.

### Modified Capabilities
Ninguna.

## Impact
Backend 1 introduce migraciones y conexión privada, el módulo IdentityModule de Nest y la vista /cuenta. La autorización económica sigue a cargo del contrato de Backend 3. Las reglas del aporte y firma en cliente siguen el ADR 0001.
