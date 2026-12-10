import { etag } from "hono/etag";

const withEtag = etag();

// Datos públicos que el sitio vuelve a consultar cada pocos segundos: el navegador
// puede guardar la respuesta, pero la revalida siempre. Si nada cambió responde 304
// sin cuerpo; en cuanto se publica algo, la ETag cambia y llega el contenido nuevo.
export async function revalidate(c, next) {
  await withEtag(c, async () => {
    c.header("Cache-Control", "no-cache");
    await next();
  });
}
