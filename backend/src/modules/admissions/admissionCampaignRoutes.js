import { Hono } from "hono";
import { authenticate, requireCsrf } from "../../middleware/authenticate.js";
import { adminRequest, noStore } from "../../middleware/adminRequest.js";
import { revalidate } from "../../middleware/publicCache.js";
import { jsonBody } from "../../middleware/requestBody.js";
import { readInput } from "../../middleware/readInput.js";
import { assertUuidParam, parsePageQuery } from "../../middleware/queryParams.js";
import { AppError } from "../../middleware/errors.js";
import { canManageAdmissions, missingCampaign } from "./admissionCampaignRepository.js";
import {
  campaignEditInput,
  campaignFields,
  campaignVersionInput,
} from "./admissionCampaignSchema.js";

const assertCampaignId = (c) => assertUuidParam(c, "id", missingCampaign);

export function createPublicAdmissionRoutes(campaigns) {
  const routes = new Hono();
  routes.get("/campaign", revalidate, async (c) =>
    c.json({ data: await campaigns.getPublished() }),
  );
  return routes;
}

export function createAdminAdmissionRoutes(campaigns, auth, config) {
  const routes = new Hono();
  routes.use(
    "*",
    noStore,
    adminRequest(config),
    authenticate(auth),
    async (c, next) => {
      if (!canManageAdmissions(c.get("actor").admin.role)) {
        throw new AppError(403, "FORBIDDEN", "No tienes permisos para gestionar convocatorias.");
      }
      await next();
    },
    ...jsonBody(),
  );

  // Rutas estáticas antes que rutas dinámicas /:id
  routes.get("/current", async (c) => c.json({ data: await campaigns.getCurrent() }));
  routes.get("/history", async (c) =>
    c.json({ data: await campaigns.listHistory(parsePageQuery(c)) }),
  );

  routes.post("/", requireCsrf, async (c) => {
    const input = await readInput(c, campaignFields);
    return c.json({ data: await campaigns.create(c.get("actor"), c.get("requestId"), input) }, 201);
  });

  routes.patch("/:id", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version, ...changes } = await readInput(c, campaignEditInput);
    // Si está publicada, los cambios quedan pendientes hasta «Publicar cambios».
    const save = (await campaigns.isPublished(id)) ? campaigns.saveChanges : campaigns.update;
    return c.json({
      data: await save(c.get("actor"), c.get("requestId"), id, version, changes),
    });
  });

  routes.post("/:id/publish-changes", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version } = await readInput(c, campaignVersionInput);
    return c.json({
      data: await campaigns.publishChanges(c.get("actor"), c.get("requestId"), id, version),
    });
  });

  routes.delete("/:id/pending", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version } = await readInput(c, campaignVersionInput);
    return c.json({
      data: await campaigns.discardChanges(c.get("actor"), c.get("requestId"), id, version),
    });
  });

  routes.post("/:id/publish", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version } = await readInput(c, campaignVersionInput);
    return c.json({
      data: await campaigns.publish(c.get("actor"), c.get("requestId"), id, version),
    });
  });

  routes.post("/:id/unpublish", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version } = await readInput(c, campaignVersionInput);
    return c.json({
      data: await campaigns.unpublish(c.get("actor"), c.get("requestId"), id, version),
    });
  });

  routes.post("/:id/finish", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version } = await readInput(c, campaignVersionInput);
    return c.json({
      data: await campaigns.finish(c.get("actor"), c.get("requestId"), id, version),
    });
  });

  routes.delete("/:id", requireCsrf, async (c) => {
    const id = assertCampaignId(c);
    const { version } = await readInput(c, campaignVersionInput);
    await campaigns.remove(c.get("actor"), c.get("requestId"), id, version);
    return c.body(null, 204);
  });

  return routes;
}
