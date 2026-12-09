import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { AppError } from "../../middleware/errors.js";

const canUploadImages = (role) => role === "admin" || role === "events" || role === "admissions";
// Reemplazar o borrar afecta a todas las áreas que usan la imagen: solo administración.
const canManageImages = (role) => role === "admin";

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
function matchesEtag(header, etag) {
  if (!header) return false;
  return header
    .split(",")
    .map((part) => part.trim())
    .some((part) => part === "*" || part === etag || part === `W/${etag}`);
}
export async function normalizeImage(file) {
  if (!(file instanceof File) || !file.size || file.size > IMAGE_MAX_BYTES)
    throw new AppError(
      422,
      "INVALID_IMAGE",
      "Selecciona una imagen JPG, PNG o WebP de hasta 5 MB.",
    );
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const options = { limitInputPixels: 25_000_000, failOn: "warning" };
    const metadata = await sharp(buffer, options).metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages ?? 1) > 1)
      throw new Error("format");
    return await sharp(buffer, options)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new AppError(
      422,
      "INVALID_IMAGE",
      "La imagen debe ser JPG, PNG o WebP estática, válida y de hasta 25 megapíxeles.",
    );
  }
}

export function createImageService(repository, auth, storage) {
  function assertCanUpload(actor) {
    if (!canUploadImages(actor.admin.role))
      throw new AppError(403, "FORBIDDEN", "No tienes permisos para subir imágenes.");
  }
  function assertCanManage(actor) {
    if (!canManageImages(actor.admin.role))
      throw new AppError(
        403,
        "FORBIDDEN",
        "Solo el rol administración puede gestionar los medios.",
      );
  }
  function assertId(id) {
    if (!z.uuid().safeParse(id).success)
      throw new AppError(404, "IMAGE_NOT_FOUND", "Imagen no encontrada.");
  }
  return {
    assertCanUpload,
    assertCanManage,
    async remove(id, actor, requestId) {
      assertCanManage(actor);
      assertId(id);
      const image = await repository.remove(id, actor.admin.id, requestId);
      // Si falla el borrado del archivo, la fila queda marcada y el job la limpia.
      try {
        if (image.storageKey) await storage.remove(image.storageKey);
        await repository.purge(id);
      } catch {
        // Sin acción: la limpieza programada reintenta.
      }
    },
    async replace(id, file, actor, requestId) {
      assertCanManage(actor);
      assertId(id);
      const data = await normalizeImage(file);
      const key = randomUUID() + ".webp";
      await storage.write(key, data);
      let result;
      try {
        result = await repository.replace(id, key, actor.admin.id, requestId);
      } catch (error) {
        await storage.remove(key).catch(() => {});
        throw error;
      }
      if (result.previousKey) await storage.remove(result.previousKey).catch(() => {});
      return { imageUrl: "/api/v1/media/" + id, replacedAt: result.replacedAt.toISOString() };
    },
    list(actor, page, filters) {
      assertCanUpload(actor);
      return repository.list(page, filters);
    },
    async upload(file, actor, requestId) {
      assertCanUpload(actor);
      const data = await normalizeImage(file);
      const id = randomUUID();
      const key = id + ".webp";
      await storage.write(key, data);
      let image;
      try {
        image = await repository.create(id, key, actor.admin.id, requestId);
      } catch (error) {
        await storage.remove(key).catch(() => {});
        throw error;
      }
      return { imageUrl: "/api/v1/media/" + image.id };
    },
    async read(id, accessToken, ifNoneMatch) {
      const missing = () => new AppError(404, "IMAGE_NOT_FOUND", "Imagen no encontrada.");
      if (!z.uuid().safeParse(id).success) throw missing();
      const isPublic = await repository.isPublished(id);
      if (!isPublic) {
        if (!accessToken) throw missing();
        const actor = await auth.authenticate(accessToken);
        if (!canUploadImages(actor.admin.role)) throw missing();
      }
      const image = await repository.findById(id);
      if (!image || image.deletedAt) throw missing();
      // La URL no cambia al reemplazar: la ETag sí, para que el navegador descargue la nueva.
      const etag = image.replacedAt ? `"${id}-${image.replacedAt.getTime()}"` : `"${id}"`;
      if (isPublic && matchesEtag(ifNoneMatch, etag)) {
        return { isPublic, etag, notModified: true, data: null };
      }
      const data = image.storageKey ? await storage.read(image.storageKey) : image.data;
      if (!data) throw missing();
      return { isPublic, etag, notModified: false, data };
    },
  };
}
