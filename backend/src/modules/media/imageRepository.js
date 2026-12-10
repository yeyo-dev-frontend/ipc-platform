import { AppError } from "../../middleware/errors.js";
import { recordAudit } from "../audit/auditRepository.js";
import { isCampaignExpired } from "../admissions/admissionCampaignPolicy.js";
import { getBlockDefinition } from "../content/contentCatalog.js";

const LIBRARY_PAGE_SIZE = 12;
const LIBRARY_SCAN_LIMIT = 2000;
const DAY_MS = 86400000;

const normalizeSearch = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const mediaUrlOf = (id) => "/api/v1/media/" + id;
const idOf = (url) => url?.split("/").pop();

const imageInUse = (usages) =>
  new AppError(
    409,
    "IMAGE_IN_USE",
    "Esta imagen está en uso. Reemplázala o quítala primero de donde aparece.",
    undefined,
    { usages },
  );
const missingImage = () => new AppError(404, "IMAGE_NOT_FOUND", "Imagen no encontrada.");

// Usos de cada imagen: borradores, publicados y revisiones restaurables de Contenido
// (scope: no borrar recursos referenciados, incluidas revisiones restaurables).
async function collectUsages(db, ids) {
  const urls = ids.map(mediaUrlOf);
  const [events, campaigns, blocks, careers, revisions] = await Promise.all([
    db.event.findMany({
      where: { OR: [{ imageUrl: { in: urls } }, { pendingImageUrl: { in: urls } }] },
      select: { id: true, title: true, imageUrl: true, pendingImageUrl: true, published: true },
    }),
    db.admissionCampaign.findMany({
      where: { OR: [{ bannerUrl: { in: urls } }, { pendingBannerUrl: { in: urls } }] },
      select: {
        id: true,
        eyebrow: true,
        bannerUrl: true,
        pendingBannerUrl: true,
        status: true,
        examDate: true,
      },
    }),
    db.contentBlock.findMany({
      where: {
        OR: [{ draftMediaIds: { hasSome: ids } }, { publishedMediaIds: { hasSome: ids } }],
      },
      select: { key: true, draftMediaIds: true, publishedMediaIds: true },
    }),
    db.career.findMany({
      where: {
        OR: [{ coverImageUrl: { in: urls } }, { publishedCoverImageUrl: { in: urls } }],
      },
      select: {
        title: true,
        coverImageUrl: true,
        publishedCoverImageUrl: true,
        published: true,
      },
    }),
    db.contentRevision.findMany({
      where: { mediaIds: { hasSome: ids } },
      select: { mediaIds: true, block: { select: { key: true } } },
    }),
  ]);

  const usageMap = new Map(ids.map((id) => [id, { isPublished: false, usages: [] }]));

  for (const event of events) {
    const entry = usageMap.get(idOf(event.imageUrl));
    if (entry) {
      if (event.published) entry.isPublished = true;
      entry.usages.push({ type: "event", label: event.title });
    }
    const pendingEntry = usageMap.get(idOf(event.pendingImageUrl));
    if (pendingEntry && pendingEntry !== entry) {
      pendingEntry.usages.push({ type: "event", label: event.title + " (cambio pendiente)" });
    }
  }

  for (const campaign of campaigns) {
    const entry = usageMap.get(idOf(campaign.bannerUrl));
    if (entry) {
      if (campaign.status === "published" && !isCampaignExpired(campaign)) {
        entry.isPublished = true;
      }
      entry.usages.push({ type: "campaign", label: campaign.eyebrow });
    }
    const pendingEntry = usageMap.get(idOf(campaign.pendingBannerUrl));
    if (pendingEntry && pendingEntry !== entry) {
      pendingEntry.usages.push({
        type: "campaign",
        label: campaign.eyebrow + " (cambio pendiente)",
      });
    }
  }

  for (const block of blocks) {
    const label = getBlockDefinition(block.key)?.title ?? block.key;
    const referenced = new Set([...block.draftMediaIds, ...block.publishedMediaIds]);
    for (const id of referenced) {
      const entry = usageMap.get(id);
      if (!entry) continue;
      if (block.publishedMediaIds.includes(id)) entry.isPublished = true;
      entry.usages.push({ type: "content", label });
    }
  }

  for (const career of careers) {
    const draftId = idOf(career.coverImageUrl);
    const publishedId = career.published ? idOf(career.publishedCoverImageUrl) : undefined;
    for (const id of new Set([draftId, publishedId])) {
      const entry = usageMap.get(id);
      if (!entry) continue;
      if (id === publishedId) entry.isPublished = true;
      entry.usages.push({ type: "career", label: career.title });
    }
  }

  for (const revision of revisions) {
    const label = getBlockDefinition(revision.block.key)?.title ?? revision.block.key;
    for (const id of revision.mediaIds) {
      const entry = usageMap.get(id);
      if (!entry) continue;
      // Un aviso por bloque; si el bloque ya la usa ahora, basta con ese uso.
      const known = entry.usages.some(
        (usage) => usage.label === label && (usage.type === "content" || usage.type === "revision"),
      );
      if (known) continue;
      entry.usages.push({ type: "revision", label });
    }
  }

  return usageMap;
}

async function lockImage(tx, id) {
  await tx.$queryRaw`SELECT id FROM images WHERE id = ${id}::uuid FOR UPDATE`;
  const image = await tx.image.findUnique({
    where: { id },
    select: { id: true, storageKey: true, deletedAt: true },
  });
  if (!image || image.deletedAt) throw missingImage();
  return image;
}

export function createImageRepository(db, { retentionDays = 7 } = {}) {
  return {
    create(id, storageKey, actorId, requestId) {
      return db.$transaction(async (tx) => {
        const image = await tx.image.create({
          data: { id, storageKey, orphanedAt: new Date() },
          select: { id: true },
        });
        await recordAudit(tx, "image.uploaded", actorId, image.id, requestId);
        return image;
      });
    },
    // usage: all | used | unused; q busca en los lugares donde se usa.
    // Con filtro se revisa la biblioteca entera (cabe en memoria: pocas
    // centenas de fotos) y se pagina después.
    async list(page = 1, { usage = "all", q = "" } = {}) {
      const where = { deletedAt: null };
      const select = { id: true, createdAt: true, replacedAt: true, orphanedAt: true };
      const orderBy = [{ createdAt: "desc" }, { id: "desc" }];
      const search = normalizeSearch(q);
      const filtered = usage !== "all" || Boolean(search);

      let total;
      let rows;
      let usageMap;
      if (!filtered) {
        [total, rows] = await Promise.all([
          db.image.count({ where }),
          db.image.findMany({
            where,
            orderBy,
            skip: (page - 1) * LIBRARY_PAGE_SIZE,
            take: LIBRARY_PAGE_SIZE,
            select,
          }),
        ]);
        usageMap = rows.length
          ? await collectUsages(
              db,
              rows.map((row) => row.id),
            )
          : new Map();
      } else {
        const all = await db.image.findMany({ where, orderBy, take: LIBRARY_SCAN_LIMIT, select });
        usageMap = all.length
          ? await collectUsages(
              db,
              all.map((row) => row.id),
            )
          : new Map();
        const matches = all.filter((row) => {
          const { usages } = usageMap.get(row.id);
          if (usage === "used" && !usages.length) return false;
          if (usage === "unused" && usages.length) return false;
          return !search || usages.some((item) => normalizeSearch(item.label).includes(search));
        });
        total = matches.length;
        rows = matches.slice((page - 1) * LIBRARY_PAGE_SIZE, page * LIBRARY_PAGE_SIZE);
      }

      const totalPages = total > 0 ? Math.ceil(total / LIBRARY_PAGE_SIZE) : 0;
      return {
        items: rows.map((row) => {
          const info = usageMap.get(row.id);
          const unused = info.usages.length === 0;
          return {
            id: row.id,
            imageUrl: "/api/v1/media/" + row.id,
            createdAt: row.createdAt.toISOString(),
            replacedAt: row.replacedAt ? row.replacedAt.toISOString() : null,
            isPublished: info.isPublished,
            usageCount: info.usages.length,
            usages: info.usages,
            // Fecha a partir de la cual la limpieza automática puede borrarla.
            deleteAfter:
              unused && row.orphanedAt
                ? new Date(row.orphanedAt.getTime() + retentionDays * DAY_MS).toISOString()
                : null,
          };
        }),
        page,
        pageSize: LIBRARY_PAGE_SIZE,
        total,
        totalPages,
        hasMore: page < totalPages,
      };
    },
    // Bloquea la fila: un evento o bloque que intente usarla a la vez espera y
    // luego ve la imagen eliminada (claimMediaImage responde 422).
    remove(id, actorId, requestId) {
      return db.$transaction(async (tx) => {
        const image = await lockImage(tx, id);
        const { usages } = (await collectUsages(tx, [id])).get(id);
        if (usages.length) throw imageInUse(usages);
        await tx.image.update({ where: { id }, data: { deletedAt: new Date() } });
        await recordAudit(tx, "image.deleted", actorId, id, requestId);
        return image;
      });
    },
    // Cambia el archivo sin cambiar la URL: todos los usos muestran la imagen nueva.
    replace(id, storageKey, actorId, requestId) {
      return db.$transaction(async (tx) => {
        const image = await lockImage(tx, id);
        const replacedAt = new Date();
        await tx.image.update({
          where: { id },
          data: { storageKey, data: null, replacedAt },
        });
        await recordAudit(tx, "image.replaced", actorId, id, requestId);
        return { previousKey: image.storageKey, replacedAt };
      });
    },
    purge(id) {
      return db.image.deleteMany({ where: { id, deletedAt: { not: null } } });
    },
    // Una sola consulta (una conexión del pool) por imagen; usa los índices de
    // events.imageUrl, admission_campaigns.bannerUrl, careers.publishedCoverImageUrl
    // y el GIN de content_blocks.publishedMediaIds.
    async isPublished(id) {
      const mediaUrl = "/api/v1/media/" + id;
      const [row] = await db.$queryRaw`
        SELECT
          EXISTS (SELECT 1 FROM events WHERE "imageUrl" = ${mediaUrl} AND published) AS "event",
          EXISTS (
            SELECT 1 FROM content_blocks WHERE "publishedMediaIds" @> ARRAY[${id}]::text[]
          ) AS "contentBlock",
          EXISTS (
            SELECT 1 FROM careers WHERE "publishedCoverImageUrl" = ${mediaUrl} AND published
          ) AS "career",
          (
            SELECT "examDate" FROM admission_campaigns
            WHERE "bannerUrl" = ${mediaUrl} AND status = 'published'
            LIMIT 1
          ) AS "campaignExamDate"`;
      if (row.event || row.contentBlock || row.career) return true;
      if (!row.campaignExamDate) return false;
      return !isCampaignExpired({ status: "published", examDate: row.campaignExamDate });
    },
    findById(id) {
      return db.image.findUnique({
        where: { id },
        select: { data: true, storageKey: true, deletedAt: true, replacedAt: true },
      });
    },
  };
}
