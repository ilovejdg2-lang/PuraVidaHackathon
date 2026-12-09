# Requisitos V2 (postergados post-hackathón)

> Fuente de verdad de requisitos según `/requirements-authoring` (PRD/SRS → OpenSpec
> derivado). Esta sección recoge requisitos **excluidos del alcance actual (SOW)** y
> diferidos a una v2.

## R2-V2.1 — Rail de desembolsos vía Stellar Disbursement Platform (SDP)

- **Estado:** POSTERGADO a v2 (fuera del SOW 30 días).
- **Prioridad:** media.
- **Justificación del diferimiento:** el flujo de desembolso actual ya se demuestra
  vía Trustless Work (escrow → evidencia → aprobación → liberación). El rail SDP
  añade una vía alternativa de desembolsos on-chain sin depender de Trustless Work,
  pero no es necesario para probar el diferenciador (evidencia del desembolso).

### Requirement: Endpoints de SDP desacoplados

El sistema SHALL exponer desembolsos vía Stellar Disbursement Platform (SDP) en una
v2, con la API key del Financial Controller solo en servidor (nunca en el navegador).

#### Scenario: Desembolso SDP

- **WHEN** un operador de organización emite un desembolso por SDP en v2
- **THEN** el sistema SHALL registrarlo y exponerlo en la transparencia pública

### Dependencias / notas

- Adaptador en `packages` (o `apps/api` vía SDP client), análogo al patrón de
  puertos/adapters ya usado con Trustless Work.
- Se desbloquea cuando se decida independizarse de Trustless Work para el rail de
  pagos.
