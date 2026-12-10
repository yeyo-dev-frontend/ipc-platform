export const AUDIT_CATEGORY_TABS = [
  { id: "all", label: "Todas" },
  { id: "auth", label: "Seguridad" },
  { id: "admin", label: "Cuentas" },
  { id: "event", label: "Eventos" },
  { id: "inquiry", label: "Admisión" },
  { id: "admission", label: "Convocatorias" },
  { id: "image", label: "Medios" },
  { id: "audit", label: "Auditoría" },
  { id: "content", label: "Contenido" },
  { id: "career", label: "Carreras" },
  { id: "document", label: "Documentos" },
  { id: "ops", label: "Operaciones" },
];

export const AUDIT_CATEGORY_LABELS = {
  auth: "Seguridad",
  admin: "Cuentas",
  event: "Eventos",
  inquiry: "Admisión",
  admission: "Convocatorias",
  image: "Medios",
  audit: "Auditoría",
  content: "Contenido",
  career: "Carreras",
  document: "Documentos",
  ops: "Operaciones",
  other: "Otros",
};

const SEVERITY_STYLES = {
  danger: { variant: "danger", accent: "border-l-danger-light" },
  warning: { variant: "warning", accent: "border-l-warning" },
  success: { variant: "success", accent: "border-l-success-light" },
  institutional: { variant: "institutional", accent: "border-l-blue-light" },
  neutral: { variant: "neutral", accent: "border-l-muted/50" },
};

export const AUDIT_ACTION_META = {
  // Seguridad y sesiones
  "auth.login": { label: "Inicio de sesión", severity: "institutional" },
  "auth.login_failed": {
    label: "Intento de inicio de sesión fallido",
    severity: "warning",
  },
  "auth.mfa_failed": {
    label: "Verificación MFA fallida",
    severity: "warning",
  },
  "auth.logout": { label: "Cierre de sesión", severity: "neutral" },
  "auth.refresh": { label: "Renovación de sesión", severity: "neutral" },
  "auth.refresh_reuse": {
    label: "Alerta: reutilización de token de renovación",
    severity: "danger",
  },
  "auth.unlock": {
    label: "Desbloqueo del panel tras inactividad",
    severity: "neutral",
  },
  "auth.unlock_failed": {
    label: "Código incorrecto en la pantalla de bloqueo",
    severity: "warning",
  },
  "auth.unlock_blocked": {
    label: "Sesión cerrada por códigos incorrectos al desbloquear",
    severity: "danger",
  },
  "auth.mfa_enrolled": {
    label: "Activación de autenticador MFA",
    severity: "success",
  },
  "auth.mfa_recovery": {
    label: "Acceso con código de recuperación MFA",
    severity: "warning",
  },
  "auth.password_changed": {
    label: "Cambio de contraseña propia",
    severity: "warning",
  },
  "auth.recovery_codes_replaced": {
    label: "Regeneración de códigos de recuperación",
    severity: "warning",
  },
  "auth.password_recovered": {
    label: "Recuperación de contraseña completada",
    severity: "warning",
  },
  "auth.factor_recovered": {
    label: "Restablecimiento de contraseña y MFA completado",
    severity: "warning",
  },

  // Cuentas administrativas
  "admin.bootstrap": {
    label: "Creación de administrador inicial (CLI)",
    severity: "warning",
  },
  "admin.register": {
    label: "Invitación de nueva cuenta",
    severity: "institutional",
  },
  "admin.activate": {
    label: "Activación de cuenta con código",
    severity: "success",
  },
  "admin.activation_reissued": {
    label: "Reemisión de código de activación",
    severity: "warning",
  },
  "admin.deactivate": {
    label: "Desactivación de cuenta",
    severity: "danger",
  },
  "admin.role_changed": {
    label: "Cambio de rol de cuenta",
    severity: "danger",
  },
  "admin.reactivation_issued": {
    label: "Reactivación de cuenta (nuevo código de activación)",
    severity: "warning",
  },
  "admin.password_recovery_issued": {
    label: "Emisión de código para recuperar contraseña",
    severity: "warning",
  },
  "admin.factor_recovery_issued": {
    label: "Emisión de código para restablecer contraseña y MFA",
    severity: "warning",
  },

  // Eventos
  "event.created": {
    label: "Borrador de evento creado",
    severity: "institutional",
  },
  "event.edited": {
    label: "Borrador de evento editado",
    severity: "neutral",
  },
  "event.published": {
    label: "Evento publicado en la web",
    severity: "success",
  },
  "event.changes_saved": {
    label: "Cambios de evento publicado guardados sin publicar",
    severity: "neutral",
  },
  "event.changes_published": {
    label: "Cambios de evento publicados en la web",
    severity: "success",
  },
  "event.changes_discarded": {
    label: "Cambios pendientes de evento descartados",
    severity: "neutral",
  },
  "event.withdrawn": {
    label: "Evento retirado a borrador",
    severity: "warning",
  },
  "event.reschedule": {
    label: "Evento reprogramado",
    severity: "warning",
  },
  "event.postpone": {
    label: "Evento pospuesto sin fecha",
    severity: "warning",
  },
  "event.cancel": {
    label: "Evento cancelado",
    severity: "danger",
  },
  "event.deleted": {
    label: "Borrador de evento eliminado",
    severity: "danger",
  },

  // Medios
  "image.uploaded": {
    label: "Imagen subida al servidor",
    severity: "institutional",
  },
  "image.replaced": {
    label: "Imagen reemplazada en todos sus usos",
    severity: "warning",
  },
  "image.deleted": {
    label: "Imagen eliminada del servidor",
    severity: "danger",
  },

  // Admisión / Consultas
  "inquiry.created": {
    label: "Nueva consulta pública recibida",
    severity: "institutional",
  },
  "inquiry.claimed": {
    label: "Consulta tomada para seguimiento",
    severity: "institutional",
  },
  "inquiry.assigned": {
    label: "Responsable de consulta actualizado",
    severity: "institutional",
  },
  "inquiry.status_changed": {
    label: "Estado de consulta actualizado",
    severity: "neutral",
  },
  "inquiry.note_added": {
    label: "Nota interna registrada en consulta",
    severity: "neutral",
  },
  "inquiry.exported": {
    label: "Exportación CSV de consultas",
    severity: "warning",
  },
  "inquiry.auto_archived": {
    label: "Consulta archivada automáticamente (30 días)",
    severity: "neutral",
  },

  // Convocatorias de admisión
  "admission.campaign_created": {
    label: "Borrador de convocatoria creado",
    severity: "institutional",
  },
  "admission.campaign_edited": {
    label: "Borrador de convocatoria editado",
    severity: "neutral",
  },
  "admission.campaign_changes_saved": {
    label: "Cambios de convocatoria guardados sin publicar",
    severity: "neutral",
  },
  "admission.campaign_changes_published": {
    label: "Cambios de convocatoria publicados en la web",
    severity: "success",
  },
  "admission.campaign_changes_discarded": {
    label: "Cambios pendientes de convocatoria descartados",
    severity: "neutral",
  },
  "admission.campaign_published": {
    label: "Convocatoria de admisión publicada",
    severity: "success",
  },
  "admission.campaign_withdrawn": {
    label: "Convocatoria de admisión retirada",
    severity: "warning",
  },
  "admission.campaign_finished": {
    label: "Convocatoria finalizada y archivada",
    severity: "warning",
  },
  "admission.campaign_auto_finished": {
    label: "Convocatoria finalizada automáticamente tras el examen",
    severity: "neutral",
  },
  "admission.campaign_deleted": {
    label: "Borrador de convocatoria eliminado",
    severity: "danger",
  },

  // Auditoría
  "audit.open": {
    label: "Acceso a Auditoría confirmado con contraseña y código",
    severity: "warning",
  },
  "audit.exported": {
    label: "Exportación CSV de auditoría",
    severity: "warning",
  },

  // Contenido institucional
  "content.draft_saved": {
    label: "Borrador de contenido guardado",
    severity: "neutral",
  },
  "content.draft_discarded": {
    label: "Borrador de contenido descartado",
    severity: "warning",
  },
  "content.published": {
    label: "Bloque de contenido publicado",
    severity: "success",
  },
  "content.restored": {
    label: "Revisión de contenido restaurada",
    severity: "warning",
  },

  // Documentos PDF oficiales
  "document.uploaded": {
    label: "Documento PDF subido o reemplazado",
    severity: "institutional",
  },
  "document.edited": {
    label: "Metadatos de documento PDF editados",
    severity: "neutral",
  },
  "document.published": {
    label: "Documento PDF (o su nueva versión) publicado en la web",
    severity: "success",
  },
  "document.unpublished": {
    label: "Documento PDF retirado a borrador",
    severity: "warning",
  },
  "document.pending_discarded": {
    label: "Nueva versión de documento PDF descartada",
    severity: "warning",
  },
  "document.deleted": {
    label: "Borrador de documento PDF eliminado",
    severity: "danger",
  },

  // Carreras
  "career.draft_saved": {
    label: "Borrador de carrera guardado",
    severity: "neutral",
  },
  "career.published": {
    label: "Información de carrera publicada",
    severity: "success",
  },
  "career.draft_discarded": {
    label: "Borrador de carrera descartado",
    severity: "warning",
  },

  // Operaciones de consola (scripts del servidor)
  "ops.password_recovery_issued": {
    label: "Recuperación de contraseña emitida desde la consola",
    severity: "danger",
  },
  "ops.factor_recovery_issued": {
    label: "Recuperación de MFA emitida desde la consola",
    severity: "danger",
  },
};

export function auditActionInfo(action, category) {
  const known = AUDIT_ACTION_META[action];
  const severity = known?.severity ?? "neutral";
  const style = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.neutral;
  const resolvedCategory =
    category || String(action ?? "").split(".")[0] || "other";

  return {
    label: known?.label ?? action,
    severity,
    variant: style.variant,
    accent: style.accent,
    categoryLabel:
      AUDIT_CATEGORY_LABELS[resolvedCategory] ?? AUDIT_CATEGORY_LABELS.other,
  };
}
