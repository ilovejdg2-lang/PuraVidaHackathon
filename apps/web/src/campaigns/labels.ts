import type {
  BeneficiaryUnit,
  CampaignStatus,
  EscrowPrepStatus,
} from "@humanitarian-platform/shared";

export function statusLabel(status: CampaignStatus): string {
  switch (status) {
    case "draft":
      return "Borrador";
    case "active":
      return "Activa";
    case "paused":
      return "Pausada";
    case "closed":
      return "Cerrada";
    case "cancelled":
      return "Cancelada";
  }
}

export function escrowLabel(status: EscrowPrepStatus): string {
  switch (status) {
    case "none":
      return "Sin escrow";
    case "preparing":
      return "Preparando escrow";
    case "ready":
      return "Escrow listo";
    case "failed":
      return "Escrow con error";
  }
}

export function beneficiaryUnitLabel(unit: BeneficiaryUnit): string {
  return unit === "people" ? "personas" : "familias";
}
