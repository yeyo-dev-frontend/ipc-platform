import { Hono } from "hono";
import { authenticate, requireCsrf } from "../../middleware/authenticate.js";
import { adminRequest, noStore } from "../../middleware/adminRequest.js";
import { revalidate } from "../../middleware/publicCache.js";
import { jsonBody, limitBody } from "../../middleware/requestBody.js";
import { readInput } from "../../middleware/readInput.js";
import { AppError } from "../../middleware/errors.js";
import { getDocumentSlot, isValidDocumentCategory } from "./documentCatalog.js";
import { missingDocumentSlot } from "./documentRepository.js";
import {
  DOCUMENT_MAX_BYTES,
  documentMetadataSchema,
  documentVersionSchema,
} from "./documentSchema.js";

function assertSlotKey(c) {
  const slotKey = c.req.param("slotKey");
  if (!getDocumentSlot(slotKey)) throw missingDocumentSlot();
  return slotKey;
}

export function createPublicDocumentRoutes(documents) {
  const routes = new Hono();
  routes.get("/", revalidate, async (c) => c.json({ data: await documents.getPublicDocuments() }));
  routes.get("/:slotKey/file", async (c) => {
    c.header("Cache-Control", "no-store");
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Vary", "Authorization");
    const match = /^Bearer ([A-Za-z0-9_.-]+)$/i.exec(c.req.header("Authorization") ?? "");
    const result = await documents.readFile(
      c.req.param("slotKey"),
      match?.[1],
      c.req.header("If-None-Match"),
      { pending: c.req.query("pending") === "1" },
    );
    if (result.isPublic) {
      c.header("Cache-Control", "public, no-cache");
      c.header("ETag", result.etag);
    } else {
      c.header("Cache-Control", "private, no-store");
    }
    if (result.notModified) return c.body(null, 304);
    const disposition = c.req.query("download") === "1" ? "attachment" : "inline";
    c.header("Content-Type", "application/pdf");
    // Si alguien abre el PDF directamente, se trata como origen aislado (sin scripts
    // ni acceso a cookies del sitio). El sitio lo lee con fetch y no se ve afectado.
    c.header("Content-Security-Policy", "sandbox");
    c.header("Content-Disposition", `${disposition}; filename="${result.fileName}"`);
    return c.body(result.data);
  });
  return routes;
}

export function createAdminDocumentRoutes(documents, auth, config, clientIp) {
  const routes = new Hono();
  routes.use("*", noStore, adminRequest(config), authenticate(auth), async (c, next) => {
    documents.assertCanManage(c.get("actor"));
    await next();
  });

  routes.get("/", async (c) => {
    const category = c.req.query("category") || "all";
    if (!isValidDocumentCategory(category)) {
      throw new AppError(422, "INVALID_CATEGORY", "Categoría de documentos inválida.");
    }
    return c.json({ data: await documents.listAdmin(category) });
  });

  routes.post(
    "/:slotKey/upload",
    requireCsrf,
    async (c, next) => {
      await auth.throttleMediaUpload(clientIp(c), c.get("actor").admin.id);
      await next();
    },
    limitBody(DOCUMENT_MAX_BYTES + 64 * 1024),
    async (c) => {
      const slotKey = assertSlotKey(c);
      if (!c.req.header("Content-Type")?.toLowerCase().startsWith("multipart/form-data;")) {
        throw new AppError(
          415,
          "MULTIPART_REQUIRED",
          "Envía el documento PDF como formulario multipart.",
        );
      }
      let form;
      try {
        form = await c.req.formData();
      } catch {
        throw new AppError(400, "INVALID_FORM", "Formulario de documento inválido.");
      }
      if ([...form.keys()].length !== 1 || !form.has("file")) {
        throw new AppError(422, "INVALID_DOCUMENT", "Selecciona un solo archivo PDF.");
      }
      const doc = await documents.upload(
        c.get("actor"),
        c.get("requestId"),
        slotKey,
        form.get("file"),
      );
      return c.json({ data: doc }, 200);
    },
  );

  routes.patch("/:slotKey", requireCsrf, ...jsonBody(), async (c) => {
    const slotKey = assertSlotKey(c);
    const { version, title, description } = await readInput(c, documentMetadataSchema);
    return c.json({
      data: await documents.updateMetadata(c.get("actor"), c.get("requestId"), slotKey, version, {
        title,
        description,
      }),
    });
  });

  routes.post("/:slotKey/publish", requireCsrf, ...jsonBody(), async (c) => {
    const slotKey = assertSlotKey(c);
    const { version } = await readInput(c, documentVersionSchema);
    return c.json({
      data: await documents.publish(c.get("actor"), c.get("requestId"), slotKey, version),
    });
  });

  routes.post("/:slotKey/unpublish", requireCsrf, ...jsonBody(), async (c) => {
    const slotKey = assertSlotKey(c);
    const { version } = await readInput(c, documentVersionSchema);
    return c.json({
      data: await documents.unpublish(c.get("actor"), c.get("requestId"), slotKey, version),
    });
  });

  routes.delete("/:slotKey/pending", requireCsrf, ...jsonBody(), async (c) => {
    const slotKey = assertSlotKey(c);
    const { version } = await readInput(c, documentVersionSchema);
    return c.json({
      data: await documents.discardPending(c.get("actor"), c.get("requestId"), slotKey, version),
    });
  });

  routes.delete("/:slotKey", requireCsrf, ...jsonBody(), async (c) => {
    const slotKey = assertSlotKey(c);
    const { version } = await readInput(c, documentVersionSchema);
    await documents.removeDraft(c.get("actor"), c.get("requestId"), slotKey, version);
    return c.body(null, 204);
  });

  return routes;
}
