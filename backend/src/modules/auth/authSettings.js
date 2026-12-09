export const ACCESS_SECONDS = 10 * 60;
export const SESSION_IDLE_MS = 30 * 60_000;
// lastSeenAt se escribe como mucho una vez por minuto por sesión.
export const SESSION_TOUCH_MS = 60_000;
export const SESSION_MAX_MS = 8 * 60 * 60_000;
export const JWT_ISSUER = "ipc-backend";
export const JWT_AUDIENCE = "ipc-admin";
// Sin actividad real durante este tiempo, la sesión queda bloqueada hasta escribir el
// código del autenticador (el servidor lo exige: recargar la página no lo evita).
export const SESSION_LOCK_MS = 10 * 60_000;
export const UNLOCK_MAX_ATTEMPTS = 5;
// Auditoría se abre con contraseña + código durante este tiempo como máximo.
export const AUDIT_UNLOCK_MS = 15 * 60_000;
