import {
  materialNeedLifecycleLabelsEs,
  materialUnitLabelsEs,
  type MaterialNeedLifecycleStatus,
  type MaterialPledgeStatus,
  type MaterialUnit,
} from "@humanitarian-platform/shared";

export function unitLabel(unit: MaterialUnit | string | null | undefined) {
  if (!unit) return "unidades";
  return materialUnitLabelsEs[unit as MaterialUnit] ?? unit;
}

export function needLifecycleLabel(
  status: MaterialNeedLifecycleStatus | string | null | undefined,
) {
  if (!status) return null;
  return materialNeedLifecycleLabelsEs[status as MaterialNeedLifecycleStatus] ?? status;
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
