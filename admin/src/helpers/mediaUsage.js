export const USAGE_PREFIX = {
  event: "Evento",
  campaign: "Convocatoria",
  content: "Contenido",
  career: "Carrera",
  revision: "Historial de Contenido",
};

export function usageLabel(usage) {
  return `${USAGE_PREFIX[usage.type] || "Uso"}: ${usage.label}`;
}

export function mediaStatus(item) {
  if (item.isPublished) return { label: "En el sitio público", variant: "success" };
  if (item.usageCount > 0)
    return { label: `En uso (${item.usageCount})`, variant: "institutional" };
  return { label: "Sin uso", variant: "neutral" };
}

// La URL no cambia al reemplazar; la versión evita mostrar la vista previa anterior.
export function mediaPreviewUrl(item) {
  return item.replacedAt
    ? `${item.imageUrl}?v=${encodeURIComponent(item.replacedAt)}`
    : item.imageUrl;
}

const DAY_MS = 86_400_000;

// Cuenta atrás de la limpieza automática de una foto sin usar.
export function mediaDeleteCountdown(item, nowMs = Date.now()) {
  if (item.usageCount > 0 || !item.deleteAfter) return null;
  const remaining = Date.parse(item.deleteAfter) - nowMs;
  if (!Number.isFinite(remaining)) return null;
  const days = Math.ceil(remaining / DAY_MS);
  return {
    soon: days <= 2,
    label:
      days <= 0
        ? "Se borrará en la próxima limpieza"
        : days === 1
          ? "Se borrará en menos de 1 día"
          : `Se borrará en ${days} días`,
  };
}
