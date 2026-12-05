import {
  materialUnitLabelsEs,
  type MaterialPledgeStatus,
  type MaterialUnit,
} from "@humanitarian-platform/shared";

export function unitLabel(unit: MaterialUnit | string | null | undefined) {
  if (!unit) return "unidades";
  return materialUnitLabelsEs[unit as MaterialUnit] ?? unit;
}

export function pledgeStatusLabel(status: MaterialPledgeStatus | string) {
  const map: Record<string, string> = {
    registered: "Registrado",
    pending_delivery: "Pendiente de entrega",
    in_transit: "En tránsito",
    partially_received: "Recepción parcial",
    received: "Recibido",
    packaged: "Etiquetado",
    labeled: "Etiqueta lista",
    distributed: "Distribuido",
    cancelled: "Cancelado",
  };
  return map[status] ?? status;
}
