import { readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import { PUBLIC_PAGES } from "../src/data/seo.js"

// Paso final de `pnpm build`: escribe el HTML de cada página dentro de su
// <div id="root"> (dist/index.html, dist/<ruta>.html y dist/404.html) para que los
// buscadores lean el contenido sin ejecutar JavaScript. En el navegador, main.jsx
// monta la app con createRoot y sustituye ese HTML.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(ROOT, "dist")
const SSR_DIST = path.join(ROOT, "dist-ssr")
const EMPTY_ROOT = '<div id="root"></div>'

function fileFor(pagePath) {
  return pagePath === "/" ? "index.html" : `${pagePath.slice(1)}.html`
}

function injectApp(html, appHtml) {
  if (!html.includes(EMPTY_ROOT)) throw new Error('prerender: falta <div id="root"></div>')
  return html.replace(EMPTY_ROOT, () => `<div id="root">${appHtml}</div>`)
}

async function prerender() {
  const { render } = await import(pathToFileURL(path.join(SSR_DIST, "entry-server.js")).href)
  const targets = [
    ...PUBLIC_PAGES.map((page) => ({ url: page.path, file: fileFor(page.path) })),
    { url: "/404", file: "404.html" },
  ]
  for (const { url, file } of targets) {
    const target = path.join(DIST, file)
    const html = await readFile(target, "utf8")
    await writeFile(target, injectApp(html, await render(url)))
  }
  await rm(SSR_DIST, { recursive: true, force: true })
  console.log(`prerender: ${targets.length} páginas con su contenido en dist/`)
}

// Solo al ejecutarlo (node seo/prerender.js); las pruebas importan sus funciones.
if (import.meta.main) await prerender()

export { fileFor, injectApp }
