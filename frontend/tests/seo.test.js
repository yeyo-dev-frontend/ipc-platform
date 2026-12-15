import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"

import { NOT_FOUND_PAGE, PUBLIC_PAGES, pageMetaFor } from "../src/data/seo.js"
import { headEntries, normalizeSiteUrl, renderHead, structuredData } from "../src/helpers/seoHead.js"
import { fileFor, injectApp } from "../seo/prerender.js"
import { replaceHead, robotsTxt, sitemapXml } from "../seo/seoPlugin.js"

const SITE = "https://www.ejemplo.edu.pe"

test("cada ruta del sitio tiene metadatos propios y únicos", async () => {
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8")
  const routes = [...app.matchAll(/path: '([^']+)'/g)].map((match) => match[1]).filter((p) => p !== "*")
  assert.deepEqual(PUBLIC_PAGES.map((page) => page.path).sort(), routes.sort())

  const titles = new Set(PUBLIC_PAGES.map((page) => page.title))
  const descriptions = new Set(PUBLIC_PAGES.map((page) => page.description))
  assert.equal(titles.size, PUBLIC_PAGES.length)
  assert.equal(descriptions.size, PUBLIC_PAGES.length)
  for (const page of PUBLIC_PAGES) {
    assert.ok(page.description.length >= 70 && page.description.length <= 200, page.path)
  }
})

test("pageMetaFor tolera barra final y consulta, y da 404 a lo desconocido", () => {
  assert.equal(pageMetaFor("/admissions/").path, "/admissions")
  assert.equal(pageMetaFor("/events?id=3#x").path, "/events")
  assert.equal(pageMetaFor("/").path, "/")
  assert.equal(pageMetaFor("/no-existe"), NOT_FOUND_PAGE)
})

test("normalizeSiteUrl acepta solo http(s) y devuelve el origen", () => {
  assert.equal(normalizeSiteUrl("https://www.ejemplo.edu.pe/"), SITE)
  assert.equal(normalizeSiteUrl("javascript:alert(1)"), "")
  assert.equal(normalizeSiteUrl("no es url"), "")
  assert.equal(normalizeSiteUrl(undefined), "")
})

test("headEntries: URL absolutas con dominio y omitidas sin él", () => {
  const page = pageMetaFor("/career/accounting")
  const withSite = headEntries(page, SITE)
  const content = (entries, key) => entries.metas.find((meta) => meta.key === key).content
  assert.equal(withSite.title, "Contabilidad | Instituto Privado Celendín")
  assert.equal(withSite.canonical, `${SITE}/career/accounting`)
  assert.equal(content(withSite, "og:image"), `${SITE}/og-image.jpg`)
  assert.equal(content(withSite, "twitter:card"), "summary_large_image")

  const withoutSite = headEntries(page, "")
  assert.equal(withoutSite.canonical, "")
  assert.equal(content(withoutSite, "og:url"), "")
  assert.equal(content(withoutSite, "twitter:card"), "summary")
})

test("la página 404 no se indexa ni declara canonical", () => {
  const entries = headEntries(NOT_FOUND_PAGE, SITE)
  assert.equal(entries.canonical, "")
  assert.equal(entries.metas.find((meta) => meta.key === "robots").content, "noindex, follow")
})

test("renderHead escapa el contenido", () => {
  const html = renderHead({ path: "/x", title: 'A "B" <C>', description: "d & e" }, SITE)
  assert.match(html, /<title>A &quot;B&quot; &lt;C&gt; \| Instituto Privado Celendín<\/title>/)
  assert.match(html, /content="d &amp; e"/)
  assert.match(html, /"name":"A \\"B\\" \\u003cC>"/)
})

test("datos estructurados: organización y sitio en Inicio, migas de pan en el resto", () => {
  const home = structuredData(pageMetaFor("/"), SITE)
  assert.deepEqual(home["@graph"].map((item) => item["@type"]), ["EducationalOrganization", "WebSite"])
  assert.equal(home["@graph"][1].publisher["@id"], `${SITE}/#organization`)

  const crumbs = structuredData(pageMetaFor("/career/accounting"), SITE)
  assert.equal(crumbs["@type"], "BreadcrumbList")
  assert.deepEqual(
    crumbs.itemListElement.map((item) => [item.position, item.name, item.item]),
    [[1, "Inicio", `${SITE}/`], [2, "Contabilidad", `${SITE}/career/accounting`]],
  )

  // Sin dominio: la organización sí (no exige URL), WebSite y migas de pan no.
  assert.deepEqual(structuredData(pageMetaFor("/"), "")["@graph"].map((item) => item["@type"]), ["EducationalOrganization"])
  assert.equal(structuredData(pageMetaFor("/events"), ""), null)
  assert.equal(structuredData(NOT_FOUND_PAGE, SITE), null)
})

test("prerender: archivo por ruta e inserción del HTML de la app", () => {
  assert.equal(fileFor("/"), "index.html")
  assert.equal(fileFor("/career/accounting"), "career/accounting.html")
  const page = '<body><div id="root"></div><script src="/a.js"></script></body>'
  // «$&» no debe interpretarse como patrón de reemplazo.
  assert.equal(injectApp(page, "<p>$& 1</p>"), '<body><div id="root"><p>$& 1</p></div><script src="/a.js"></script></body>')
  assert.throws(() => injectApp("<body></body>", "<p></p>"))
})

test("replaceHead sustituye solo el bloque SEO", () => {
  const base = `<head>\n<meta charset="UTF-8" />\n${renderHead(pageMetaFor("/"), SITE)}\n<script src="/a.js"></script>\n</head>`
  const html = replaceHead(base, pageMetaFor("/events"), SITE)
  assert.match(html, /<title>Eventos \| Instituto Privado Celendín<\/title>/)
  assert.doesNotMatch(html, /Carreras técnicas en Celendín/)
  assert.match(html, /<meta charset="UTF-8" \/>/)
  assert.match(html, /<script src="\/a.js"><\/script>/)
  assert.throws(() => replaceHead("<head></head>", NOT_FOUND_PAGE, SITE))
})

test("robots.txt y sitemap.xml", () => {
  assert.equal(robotsTxt(""), "User-agent: *\nAllow: /\n")
  assert.match(robotsTxt(SITE), /\nSitemap: https:\/\/www\.ejemplo\.edu\.pe\/sitemap\.xml\n$/)
  const sitemap = sitemapXml(SITE)
  assert.equal(sitemap.match(/<loc>/g).length, PUBLIC_PAGES.length)
  assert.match(sitemap, /<loc>https:\/\/www\.ejemplo\.edu\.pe\/career\/computer-science<\/loc>/)
})
