import { Hono } from "hono";
import { authenticate, requireCsrf } from "../../middleware/authenticate.js";
import { adminRequest, noStore } from "../../middleware/adminRequest.js";
import { revalidate } from "../../middleware/publicCache.js";
import { jsonBody } from "../../middleware/requestBody.js";
import { readInput } from "../../middleware/readInput.js";
import { parsePageQuery } from "../../middleware/queryParams.js";
import { AppError } from "../../middleware/errors.js";
import { getBlockDefinition, isValidContentSection } from "./contentCatalog.js";
import { canManageContent, missingContentBlock } from "./contentRepository.js";
import {
  createDraftInputSchema,
  createPublishInputSchema,
  discardDraftInputSchema,
  restoreRevisionInputSchema,
  revisionNumberSchema,
} from "./contentSchema.js";

const CONTENT_JSON_LIMIT = 65536;

function assertBlockKey(c) {
  const key = c.req.param("key");
  if (!getBlockDefinition(key)) throw missingContentBlock();
  return key;
}

function parseRevisionNumber(c) {
  const parsed = revisionNumberSchema.safeParse(c.req.param("revisionNumber"));
  if (!parsed.success) {
    throw new AppError(404, "REVISION_NOT_FOUND", "La revisión solicitada no existe.");
  }
  return parsed.data;
}

export function createPublicContentRoutes(content) {
  const routes = new Hono();
  routes.get("/", revalidate, async (c) => c.json({ data: await content.getPublicBlocks() }));
  routes.get("/:key", revalidate, async (c) => {
    const key = assertBlockKey(c);
    return c.json({ data: await content.getPublicBlock(key) });
  });
  return routes;
}

export function createAdminContentRoutes(content, auth, config) {
  const routes = new Hono();
  routes.use(
    "*",
    noStore,
    adminRequest(config),
    authenticate(auth),
    async (c, next) => {
      if (!canManageContent(c.get("actor").admin.role)) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Solo el rol administración puede gestionar el contenido institucional.",
        );
      }
      await next();
    },
    ...jsonBody({ maxBytes: CONTENT_JSON_LIMIT }),
  );

  routes.get("/", async (c) => {
    const section = c.req.query("section") || "all";
    if (!isValidContentSection(section)) {
      throw new AppError(422, "INVALID_SECTION", "Sección de contenido no válida.");
    }
    return c.json({ data: await content.listAdmin(section) });
  });

  routes.get("/:key", async (c) => {
    const key = assertBlockKey(c);
    return c.json({ data: await content.getAdminBlock(key) });
  });

  routes.patch("/:key", requireCsrf, async (c) => {
    const key = assertBlockKey(c);
    const { version, data } = await readInput(c, createDraftInputSchema(key));
    return c.json({
      data: await content.saveDraft(c.get("actor"), c.get("requestId"), key, version, data),
    });
  });

  routes.post("/:key/publish", requireCsrf, async (c) => {
    const key = assertBlockKey(c);
    const { version, data, summary } = await readInput(c, createPublishInputSchema(key));
    return c.json({
      data: await content.publish(c.get("actor"), c.get("requestId"), key, version, data, summary),
    });
  });

  routes.post("/:key/discard-draft", requireCsrf, async (c) => {
    const key = assertBlockKey(c);
    const { version } = await readInput(c, discardDraftInputSchema);
    return c.json({
      data: await content.discardDraft(c.get("actor"), c.get("requestId"), key, version),
    });
  });

  routes.get("/:key/revisions", async (c) => {
    const key = assertBlockKey(c);
    return c.json({ data: await content.listRevisions(key, parsePageQuery(c)) });
  });

  routes.post("/:key/revisions/:revisionNumber/restore", requireCsrf, async (c) => {
    const key = assertBlockKey(c);
    const revisionNumber = parseRevisionNumber(c);
    const { version, summary } = await readInput(c, restoreRevisionInputSchema);
    return c.json({
      data: await content.restoreRevision(
        c.get("actor"),
        c.get("requestId"),
        key,
        revisionNumber,
        version,
        summary,
      ),
    });
  });

  return routes;
}
