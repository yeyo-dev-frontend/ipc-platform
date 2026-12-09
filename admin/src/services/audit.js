import { createAdminClient, downloadAdminFile } from "./adminClient";
import { getSession } from "./session";

const request = createAdminClient("admin/audit");

function buildQuery(params = {}, { includePage = true } = {}) {
  const search = new URLSearchParams();
  if (includePage && params.page) search.set("page", String(params.page));
  if (params.category && params.category !== "all")
    search.set("category", params.category);
  if (params.actor && params.actor !== "all") search.set("actor", params.actor);
  if (params.from) search.set("from", params.from);
  if (params.to) search.set("to", params.to);
  if (params.q?.trim()) search.set("q", params.q.trim());
  const query = search.toString();
  return query ? "?" + query : "";
}

export const listAuditLogs = (params) => request(buildQuery(params));

export const listAuditActors = () => request("/actors");

export const exportAuditCsv = (params) =>
  downloadAdminFile(
    "admin/audit/export" + buildQuery(params, { includePage: false }),
    "auditoria-ipc.csv",
    "No se pudo descargar el archivo CSV de auditoría. Inténtalo de nuevo.",
  );

// Auditoría se abre con contraseña + código nuevo y se cierra al salir del área.
export const openAuditAccess = (proof) => request("/access", "POST", proof);
export const closeAuditAccess = () => request("/access", "DELETE", {}, 204);

// Al cerrar o recargar la pestaña: keepalive deja salir la petición aunque la página se descargue.
export function closeAuditAccessOnExit() {
  const session = getSession();
  if (!session) return;
  fetch("/api/v1/admin/audit/access", {
    method: "DELETE",
    keepalive: true,
    credentials: "same-origin",
    headers: {
      Authorization: "Bearer " + session.accessToken,
      "X-IPC-Client": "admin",
      "X-CSRF-Token": session.csrfToken,
    },
  }).catch(() => {});
}
