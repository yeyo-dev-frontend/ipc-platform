import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

import { NOT_FOUND_PAGE, PUBLIC_PAGES } from "../src/data/seo.js"
import {
  SEO_END,
  SEO_START,
  absoluteUrl,
  normalizeSiteUrl,
  renderHead,
} from "../src/helpers/seoHead.js"

// Plugin de Vite para el SEO del sitio público:
// - index.html recibe el <head> de Inicio en lugar de <!-- seo -->;
// - al compilar escribe <ruta>.html (p. ej. career/accounting.html) para cada página con su propio
//   <head> (los rastreadores de redes sociales no ejecutan JavaScript), 404.html
//   (noindex), robots.txt y, con dominio conocido, sitemap.xml.
// El dominio sale de VITE_SITE_URL (p. ej. https://www.ipc.edu.pe).

const PLACEHOLDER = "<!-- seo -->"
const HOME_PAGE = PUBLIC_PAGES.find((page) => page.path === "/")

function replaceHead(html, page, siteUrl) {
  const start = html.indexOf(SEO_START)
  const end = html.indexOf(SEO_END)
  if (start === -1 || end === -1) throw new Error("seoPlugin: index.html sin bloque SEO")
  return html.slice(0, start) + renderHead(page, siteUrl) + html.slice(end + SEO_END.length)
}

// Sin «Disallow: /api/»: Google necesita la API para renderizar el contenido, las
// imágenes y los PDF de cada página. El panel se excluye con su meta noindex.
function robotsTxt(siteUrl) {
  const lines = ["User-agent: *", "Allow: /"]
  const sitemap = absoluteUrl(siteUrl, "/sitemap.xml")
  if (sitemap) lines.push("", `Sitemap: ${sitemap}`)
  return `${lines.join("\n")}\n`
}

function sitemapXml(siteUrl) {
  const urls = PUBLIC_PAGES.map(
    (page) => `  <url>\n    <loc>${absoluteUrl(siteUrl, page.path)}</loc>\n  </url>`,
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n")
}

function seoPlugin({ siteUrl } = {}) {
  const origin = normalizeSiteUrl(siteUrl)
  let outDir = "dist"
  let ssrBuild = false

  return {
    name: "ipc-seo",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
      ssrBuild = Boolean(config.build.ssr)
      if (config.command === "build" && !ssrBuild && !origin) {
        config.logger.warn(
          "\n[ipc-seo] VITE_SITE_URL no está definido: se omiten canonical, og:url, og:image y sitemap.xml.",
        )
      }
    },
    transformIndexHtml(html) {
      if (!html.includes(PLACEHOLDER)) throw new Error("seoPlugin: falta <!-- seo --> en index.html")
      return html.replace(PLACEHOLDER, renderHead(HOME_PAGE, origin))
    },
    async writeBundle() {
      if (ssrBuild) return
      const html = await readFile(path.join(outDir, "index.html"), "utf8")
      const write = async (file, content) => {
        await mkdir(path.dirname(path.join(outDir, file)), { recursive: true })
        await writeFile(path.join(outDir, file), content)
      }
      for (const page of PUBLIC_PAGES) {
        if (page.path === "/") continue
        await write(`${page.path.slice(1)}.html`, replaceHead(html, page, origin))
      }
      await write("404.html", replaceHead(html, NOT_FOUND_PAGE, origin))
      await write("robots.txt", robotsTxt(origin))
      if (origin) await write("sitemap.xml", sitemapXml(origin))
    },
  }
}

export { replaceHead, robotsTxt, seoPlugin, sitemapXml }
