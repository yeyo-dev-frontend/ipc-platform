import { Hono } from "hono";
import { authenticate, requireAdmin, requireCsrf } from "../../middleware/authenticate.js";
import { readInput } from "../../middleware/readInput.js";
import { jsonBody } from "../../middleware/requestBody.js";
import { reauthSchema } from "../auth/authSchema.js";
import { adminRequest, noStore } from "../../middleware/adminRequest.js";
import { AppError } from "../../middleware/errors.js";
import { formatAuditCsv } from "./auditCsv.js";
import { auditListQuery } from "./auditSchema.js";

function parseListQuery(c) {
  const raw = {
    page: c.req.query("page"),
    category: c.req.query("category"),
    actor: c.req.query("actor"),
    from: c.req.query("from"),
    to: c.req.query("to"),
    q: c.req.query("q"),
  };
  const result = auditListQuery.safeParse(raw);
  if (!result.success) {
    const first = result.error.issues[0]?.message;
    throw new AppError(422, "INVALID_QUERY", first || "Filtros de auditoría inválidos.");
  }
  return result.data;
}

export function createAdminAuditRoutes(audit, auth, config) {
  const routes = new Hono();
  routes.use("*", noStore, adminRequest(config), authenticate(auth), requireAdmin);

  // Abrir Auditoría exige contraseña + código nuevo; la ventana dura AUDIT_UNLOCK_MS
  // y se cierra al salir del área, al bloquearse la sesión o al cerrar sesión.
  routes.post("/access", requireCsrf, ...jsonBody(), async (c) => {
    await auth.throttleAccount(c.get("actor").admin.id);
    const data = await readInput(c, reauthSchema);
    return c.json({ data: await auth.openAudit(c.get("actor"), data, c.get("requestId")) });
  });
  routes.delete("/access", requireCsrf, async (c) => {
    await auth.closeAudit(c.get("actor"));
    return c.body(null, 204);
  });
  const requireAuditAccess = async (c, next) => {
    const until = c.get("actor").auditUnlockedUntil;
    if (!(until instanceof Date) || until.getTime() <= Date.now()) {
      throw new AppError(
        403,
        "AUDIT_LOCKED",
        "Confirma tu contraseña y un código del autenticador para ver la auditoría.",
      );
    }
    await next();
  };

  routes.get("/", requireAuditAccess, async (c) =>
    c.json({ data: await audit.list(parseListQuery(c)) }),
  );
  routes.get("/actors", requireAuditAccess, async (c) =>
    c.json({ data: { actors: await audit.actors() } }),
  );
  routes.get("/export", requireAuditAccess, async (c) => {
    const query = parseListQuery(c);
    const rows = await audit.exportRows(c.get("actor"), c.get("requestId"), query);
    const csv = formatAuditCsv(rows);
    c.header("Content-Type", "text/csv; charset=utf-8");
    c.header("Content-Disposition", 'attachment; filename="auditoria-ipc.csv"');
    c.header("X-Content-Type-Options", "nosniff");
    return c.body(csv);
  });

  return routes;
}
