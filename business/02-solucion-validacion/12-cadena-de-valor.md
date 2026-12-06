---
rendering: static
title: Cadena de valor
description: Flujo necesidad → aporte → evidencia → liberación — expandido.
status: draft
skill: business-brain
phase: 2
focus: bmc
---

# Cadena de valor

> Expandido. Pendiente de validación.

## Flujo completo (swimlanes / actores)

```mermaid
sequenceDiagram
  autonumber
  actor Com as Comunidad
  actor Org as Organización validada
  actor Don as Donante
  actor Prov as Proveedor aprobado
  participant Plat as Plataforma (Nest/Stellar/Escrow)

  Com->>Plat: Reporta daño/necesidad
  Plat->>Org: Notifica solicitud potencial
  Org->>Plat: Publica solicitud
  Don->>Plat: Ve mapa y elige necesidad
  Don->>Plat: Aporte vinculado (Cavos firma)
  Plat->>Plat: Registra en Stellar + escrow por hitos
  Org->>Plat: Orden de compra a proveedor aprobado
  Plat->>Prov: Pago/orden a proveedor aprobado
  Prov->>Plat: Entrega documentada con evidencia
  Plat->>Org: Solicita aprobación de entrega
  Org->>Plat: Aprobación
  Plat->>Prov: Liberación de fondos (escrow)
```

## Paso a paso (actor / salida / sistema)

| Paso | Actor | Salida | Sistema |
| --- | --- | --- | --- |
| 1 Reporte | Comunidad | Daño/necesidad | Formulario de reporte |
| 2 Solicitud | Organización validada | Solicitud pública | Gestor de campañas/necesidades |
| 3 Selección | Donante | Decisión de aporte | Mapa + detalle de campaña |
| 4 Aporte | Donante + Cavos | Transacción firmada | Stellar (raise on-chain) |
| 5 Escrow | Plataforma | Fondos custodiados | Trustless Work (por hitos) |
| 6 Compra | Organización | Orden a proveedor aprobado | Flujo de proveedores |
| 7 Entrega | Proveedor | Evidencia de entrega | Carga de evidencia |
| 8 Aprobación | Organización responsable | Visto bueno | Workflow de aprobación |
| 9 Liberación | Plataforma | Fondos liberados | Escrow → proveedor |

## Modos de fallo / excepciones

### 1. Levantamiento y validación (Comunidad/Organización)
- Reporte duplicado o malformado → se normaliza/dedup con `idempotency_key`.
- Emergencia no validada por una entidad autorizada → no se habilita página/evento.
- Organización no `verified` → no puede publicar solicitudes (403).

### 2. Aporte (Donante/Plataforma)
- Sin sesión/token → 401.
- Saldo USDC insuficiente o trustline ausente → 422, estado claro al donante.
- Billetera no verificada o campaña inválida → 404/409.
- Idempotencia: mismo `idempotency_key` reutilizado → recupera el intento, no duplica.
- Firma rechazada por Cavos / red incorrecta → se informa sin pérdida.

### 3. Escrow y cumplimiento (Plataforma/Organización/Proveedor)
- Fondos no ingresados o escrow no preparado → no se continúa.
- Proveedor no aprobado → la compra no avanza (409).
- Entrega sin evidencia o evidencia no aprobada → los fondos permanecen en escrow (no se liberan).
- Aprobación denegada → reversión/rechazo con trazabilidad.
- Límites de monto / fraccionamiento inválido → 422.

### 4. Técnicos / de integración
- RPC/Horizon de Stellar no responde → reintentos con backoff; estado "pendiente de verificación".
- Trustless Work rechaza la operación → se muestra estado y se permite reintentar.
- Error de red/relay (send-transaction) → el intento queda recuperable para reconciliación.
- Latencia/conflicto de concurrencia → advisory locks + transacciones (se evita doble gasto).

### 5. Cumplimiento / datos
- PII en reportes/evidencias → sanitización y privacidad (correo sandbox).
- Evidencia inválida/duplicada → rechazo con registro.
- Auditoría on-chain incompleta → marca de "por reconciliar".

## Recuperación
- Todos los pasos dejan trazabilidad on-chain; un fallo intermedio deja el estado recuperable y reconciliable (nunca pierde el intento).
- La liberación nunca ocurre sin evidencia + aprobación.

## Notas
- Cada paso deja trazabilidad on-chain.
- La liberación está condicionada a evidencia + aprobación; nunca a una cuenta general.
- Brechas en implementación: estados por necesidad (6) y pago directo a proveedor (issues #29/#28).
