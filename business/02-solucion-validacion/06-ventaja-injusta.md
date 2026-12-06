---
rendering: static
title: Ventaja injusta
description: On-chain + Cavos + orquestación SDP en servidor — pre-llenado desde Propuesta Inicial (docx).
status: draft
skill: business-brain
phase: 2
focus: bmc
---

# Ventaja injusta

> Pre-llenado. Pendiente de validación.

## Qué tenemos que otros no copian fácilmente
- **Trazabilidad on-chain (Stellar):** cada movimiento registrado en ledger; verificación con RPC.
- **Escrow por hitos (Trustless Work):** los fondos se liberan solo al confirmarse la entrega (evidencia + aprobación de la organización responsable).
- **Billetera Cavos embebida:** firmas en el cliente con inicio de sesión sencillo.
- **Orquestación en servidor:** los secretos de desembolso (SDP) nunca viven en el navegador.
- **Acceso a ecosistema:** hackathon Stellar/PuraVida, partners LATAM y red humanitaria.

## Qué lo hace "injusta" (moat)
La combinación de un vínculo verificable aporte→necesidad→entrega junto con la custodia por hitos y la firma en cliente es difícil de replicar con un simple "donar a una cuenta".

## Explicación extendida: "orquestación en servidor, secretos nunca en el navegador"

**Qué significa:** las credenciales que permiten mover/desembolsar fondos —las claves del
Stellar Disbursement Platform (SDP) / Financial Controller, y otras como
`TRUSTLESS_WORK_API_KEY` o `SUPABASE_SERVICE_ROLE_KEY`— se usan **exclusivamente en el
servidor** (NestJS). El navegador nunca las posee ni las recibe.

**Cómo se implementa hoy:** las llaves de SDP/Financial Controller y demás credenciales de
desembolso viven únicamente en las variables de entorno del servidor (Nest). El frontend solo
expone las operaciones vía el API; el navegador nunca recibe esas llaves. La única firma que
ocurre en el cliente es la de la billetera **Cavos** del usuario.

**Matices honestos:**
- La integración **SDP real es fase 2** (aún no cableada); el principio describe el diseño y
  el patrón ya aplicado (claves en servidor).
- Algunos templates de entorno del frontend listan `TRUSTLESS_WORK_API_KEY`, pero se usan
  solo para el guard/proxy del servidor de Next, no para el cliente del navegador.
- Razón de seguridad: si el cliente se ve comprometido, no puede exfiltrar las llaves de SDP
  ni emitir desembolsos no autorizados.
