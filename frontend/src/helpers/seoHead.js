import {
  SHARE_IMAGE,
  SHARE_IMAGE_ALT,
  SITE_NAME,
  fullTitle,
} from "../data/seo.js"

// Etiquetas <head> de una página pública. Sin DOM: la compilación las escribe en el
// HTML de cada ruta y useRouteMeta las aplica al navegar. Sin dominio conocido
// (VITE_SITE_URL) se omiten las que exigen una URL absoluta.

const SEO_START = "<!-- seo:start -->"
const SEO_END = "<!-- seo:end -->"

function normalizeSiteUrl(siteUrl) {
  if (!siteUrl) return ""
  try {
    const url = new URL(siteUrl)
    if (url.protocol !== "https:" && url.protocol !== "http:") return ""
    return url.origin
  } catch {
    return ""
  }
}

function absoluteUrl(siteUrl, path) {
  const origin = normalizeSiteUrl(siteUrl)
  return origin ? `${origin}${path}` : ""
}

function headEntries(page, siteUrl) {
  const title = fullTitle(page)
  const pageUrl = page.path ? absoluteUrl(siteUrl, page.path) : ""
  const imageUrl = absoluteUrl(siteUrl, SHARE_IMAGE)

  const metas = [
    ["name", "description", page.description],
    ["name", "robots", page.noindex ? "noindex, follow" : "index, follow"],
    ["property", "og:type", "website"],
    ["property", "og:site_name", SITE_NAME],
    ["property", "og:locale", "es_PE"],
    ["property", "og:title", title],
    ["property", "og:description", page.description],
    ["property", "og:url", pageUrl],
    ["property", "og:image", imageUrl],
    ["property", "og:image:width", imageUrl && "1200"],
    ["property", "og:image:height", imageUrl && "630"],
    ["property", "og:image:alt", imageUrl && SHARE_IMAGE_ALT],
    ["name", "twitter:card", imageUrl ? "summary_large_image" : "summary"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", page.description],
  ].map(([attr, key, content]) => ({ attr, key, content: content || "" }))

  const canonical = page.noindex ? "" : pageUrl
  return { title, metas, canonical }
}

function organizationJsonLd(siteUrl) {
  const url = absoluteUrl(siteUrl, "/")
  return {
    "@type": "EducationalOrganization",
    ...(url && { "@id": `${url}#organization` }),
    name: SITE_NAME,
    alternateName: "IPC",
    ...(url && { url, logo: absoluteUrl(siteUrl, "/icon-512.png") }),
    address: {
      "@type": "PostalAddress",
      streetAddress: "Jr. Dos de Mayo 1390",
      addressLocality: "Celendín",
      addressRegion: "Cajamarca",
      addressCountry: "PE",
    },
  }
}

// Datos estructurados de schema.org. Inicio: la organización y el sitio (Google toma
// de WebSite el nombre que muestra en los resultados). Resto: migas de pan, que
// exigen URL absolutas y por eso solo se emiten con dominio conocido.
function structuredData(page, siteUrl) {
  const home = absoluteUrl(siteUrl, "/")
  if (page.path === "/") {
    const graph = [organizationJsonLd(siteUrl)]
    if (home) {
      graph.push({
        "@type": "WebSite",
        "@id": `${home}#website`,
        url: home,
        name: SITE_NAME,
        alternateName: ["IPC", "IPC Celendín"],
        inLanguage: "es-PE",
        publisher: { "@id": `${home}#organization` },
      })
    }
    return { "@context": "https://schema.org", "@graph": graph }
  }
  if (!page.path || !home) return null
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: home },
      { "@type": "ListItem", position: 2, name: page.title, item: absoluteUrl(siteUrl, page.path) },
    ],
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}

function renderHead(page, siteUrl) {
  const { title, metas, canonical } = headEntries(page, siteUrl)
  const lines = [`<title>${escapeHtml(title)}</title>`]
  for (const { attr, key, content } of metas) {
    if (content) lines.push(`<meta ${attr}="${key}" content="${escapeHtml(content)}" />`)
  }
  if (canonical) lines.push(`<link rel="canonical" href="${escapeHtml(canonical)}" />`)
  const data = structuredData(page, siteUrl)
  if (data) {
    // «<» escapado: el JSON no puede cerrar la etiqueta <script>.
    const json = JSON.stringify(data).replaceAll("<", "\\u003c")
    lines.push(`<script type="application/ld+json">${json}</script>`)
  }
  return [SEO_START, ...lines, SEO_END].join("\n    ")
}

export {
  SEO_END,
  SEO_START,
  absoluteUrl,
  headEntries,
  normalizeSiteUrl,
  organizationJsonLd,
  renderHead,
  structuredData,
}
