export function movementTypeLabel(type: string): string {
  switch (type) {
    case "donation_custody":
      return "Donativo en custodia";
    case "disbursement":
      return "Desembolso";
    case "refund":
      return "Devolución";
    default:
      return type;
  }
}

export function movementStatusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "confirmed":
      return "Confirmado";
    case "failed":
      return "Fallido";
    case "refunded":
      return "Devuelto";
    case "requested":
      return "Solicitado";
    case "in_review":
      return "En revisión";
    case "approved":
      return "Aprobado";
    case "rejected":
      return "Rechazado";
    case "submitted":
      return "Enviado a la red";
    default:
      return status;
  }
}

export function syncStatusLabel(status: string): string {
  switch (status) {
    case "ok":
      return "Sincronizado";
    case "stale":
      return "Datos posiblemente desactualizados";
    case "error":
      return "No se pudo actualizar desde la red";
    case "local_only":
      return "Registro local confirmado";
    default:
      return status;
  }
}

export function abbreviate(value: string, edge = 6): string {
  if (value.length <= edge * 2 + 1) return value;
  return `${value.slice(0, edge)}…${value.slice(-edge)}`;
}

export async function copyText(value: string) {
  await navigator.clipboard.writeText(value);
}
