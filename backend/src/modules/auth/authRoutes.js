import { Hono } from "hono";
import { adminRequest, noStore } from "../../middleware/adminRequest.js";
import { authenticate, requireCsrf } from "../../middleware/authenticate.js";
import { jsonBody } from "../../middleware/requestBody.js";
import { createAccountRoutes } from "./accountRoutes.js";
import { createCredentialRoutes } from "./credentialRoutes.js";
import { createRecoveryRoutes } from "./recoveryRoutes.js";

export function createAuthRoutes(service, config, clientIp) {
  const routes = new Hono();
  routes.use("*", noStore, adminRequest(config), ...jsonBody());
  const authenticated = authenticate(service);
  routes.use("*", async (c, next) => {
    c.set("clientIp", clientIp(c));
    await next();
  });
  const throttle = async (c, next) => {
    const actor = c.get("actor");
    if (actor) await service.throttleAccount(actor.admin.id);
    else await service.throttle(c.get("clientIp"));
    await next();
  };
  routes.route("/", createCredentialRoutes(service, config, throttle));
  routes.route("/", createRecoveryRoutes(service, authenticated, throttle));
  routes.route("/", createAccountRoutes(service, authenticated, throttle));
  routes.get("/me", authenticated, (c) =>
    c.json({ data: { admin: c.get("actor").admin, csrfToken: c.get("actor").csrfToken } }),
  );
  // Aviso de actividad real (como mucho una vez por minuto): evita el bloqueo por inactividad.
  routes.post("/activity", authenticated, requireCsrf, async (c) => {
    await service.markActive(c.get("actor"));
    return c.body(null, 204);
  });
  return routes;
}
