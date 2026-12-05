## 1. Esquema y tipos

- [x] 1.1 Crear migración `supabase/migrations/202612050003_material_needs.sql` con `campaign_needs`, `material_pledges`, `material_pledge_events`, grants `resq_api` y script de apply con `postgresConnectionOptions`.
- [x] 1.2 Añadir DTOs y helpers de disponibilidad/recepción parcial en `packages/shared` y exportarlos.

## 2. API Nest

- [x] 2.1 Implementar módulo `materials` (list needs, create/cancel/transit pledge, receive/reject org, list mine) con validación e idempotencia.
- [x] 2.2 Extender GET detalle de campaña con needs + cobertura material.
- [x] 2.3 Extender transparencia pública con sección materials (sin contactos privados).
- [x] 2.4 Tests Vitest Given/When/Then para disponibilidad y recepción parcial.

## 3. Semilla Testnet

- [x] 3.1 Crear `seed-testnet-emergencies.mjs` (wrapper o reemplazo de demo) con 6+ emergencias CR realistas, mix económico/material, escrow honesto y `demo=true` interno.
- [x] 3.2 Aplicar migración y ejecutar semilla dos veces (idempotente).

## 4. Frontend

- [x] 4.1 Detalle de campaña: secciones Donar dinero + Aportar materiales con unidades y «cuánto falta».
- [x] 4.2 Flujo `/campanas/[id]/aportar` y página de tracking con historial de eventos.
- [x] 4.3 UI org `/organizacion/campanas/[id]/materiales` (recibir parcial/total, rechazar remanente).
- [x] 4.4 Tabs Dinero | Materiales en `/cuenta/donativos`; transparencia con sección materials; banner Testnet en sitio.
- [x] 4.5 Cablear CTA económico a need id cuando exista; mejorar etiquetas sin inventar éxito on-chain.

## 5. Verificación

- [x] 5.1 Lint, typecheck y tests unitarios relevantes.
- [x] 5.2 Dogfood navegador (mapa/detalle/aportar/org/tabs/transparencia) y capturas en `.agents/evidence/dogfood-materials-YYYYMMDD/`.
- [x] 5.3 Informe honesto: URLs locales, verificado, refs Testnet si hay, blockers.
