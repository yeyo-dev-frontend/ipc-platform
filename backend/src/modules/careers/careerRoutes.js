import { Hono } from "hono";
import { authenticate, requireCsrf } from "../../middleware/authenticate.js";
import { adminRequest, noStore } from "../../middleware/adminRequest.js";
import { revalidate } from "../../middleware/publicCache.js";
import { jsonBody } from "../../middleware/requestBody.js";
import { readInput } from "../../middleware/readInput.js";
import { AppError } from "../../middleware/errors.js";
import { getCareerDefinition } from "./careerCatalog.js";
import { canManageCareers, missingCareer } from "./careerRepository.js";
import {
  careerDiscardInputSchema,
  careerDraftInputSchema,
  careerPublishInputSchema,
} from "./careerSchema.js";

const CAREER_JSON_LIMIT = 65536;

function assertCareerSlug(c) {
  const slug = c.req.param("slug");
  if (!getCareerDefinition(slug)) throw missingCareer();
  return slug;
}

export function createPublicCareerRoutes(careers) {
  const routes = new Hono();
  routes.get("/", revalidate, async (c) => c.json({ data: await careers.getPublicCareers() }));
  routes.get("/:slug", revalidate, async (c) => {
    const slug = assertCareerSlug(c);
    return c.json({ data: await careers.getPublicCareer(slug) });
  });
  return routes;
}

export function createAdminCareerRoutes(careers, auth, config) {
  const routes = new Hono();
  routes.use(
    "*",
    noStore,
    adminRequest(config),
    authenticate(auth),
    async (c, next) => {
      if (!canManageCareers(c.get("actor").admin.role)) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Solo el rol administración puede gestionar la oferta de carreras.",
        );
      }
      await next();
    },
    ...jsonBody({ maxBytes: CAREER_JSON_LIMIT }),
  );

  routes.get("/", async (c) => c.json({ data: await careers.listAdmin() }));

  routes.get("/:slug", async (c) => {
    const slug = assertCareerSlug(c);
    return c.json({ data: await careers.getAdminCareer(slug) });
  });

  routes.patch("/:slug", requireCsrf, async (c) => {
    const slug = assertCareerSlug(c);
    const { version, data } = await readInput(c, careerDraftInputSchema);
    return c.json({
      data: await careers.saveDraft(c.get("actor"), c.get("requestId"), slug, version, data),
    });
  });

  routes.post("/:slug/publish", requireCsrf, async (c) => {
    const slug = assertCareerSlug(c);
    const { version, data } = await readInput(c, careerPublishInputSchema);
    return c.json({
      data: await careers.publish(c.get("actor"), c.get("requestId"), slug, version, data),
    });
  });

  routes.post("/:slug/discard-draft", requireCsrf, async (c) => {
    const slug = assertCareerSlug(c);
    const { version } = await readInput(c, careerDiscardInputSchema);
    return c.json({
      data: await careers.discardDraft(c.get("actor"), c.get("requestId"), slug, version),
    });
  });

  return routes;
}
