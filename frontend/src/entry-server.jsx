import { StrictMode } from "react"
import { prerenderToNodeStream } from "react-dom/static"
import { StaticRouter } from "react-router-dom"

import App from "./App.jsx"
import { PdfViewerProvider } from "./context/pdfViewer/pdfViewerProvide.jsx"
import { SiteContentProvider } from "./context/siteContent/siteContentProvider.jsx"

// Entrada de compilación «de servidor» (vite build --ssr) que usa seo/prerender.js
// para escribir el HTML de cada página en dist. Mismo árbol que main.jsx, con
// StaticRouter. prerenderToNodeStream espera a las páginas cargadas con lazy().
// Los datos de la API se piden en efectos, así que el HTML lleva los textos base.
async function render(url) {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <SiteContentProvider>
        <PdfViewerProvider>
          <StaticRouter location={url}>
            <App />
          </StaticRouter>
        </PdfViewerProvider>
      </SiteContentProvider>
    </StrictMode>,
  )
  let html = ""
  for await (const chunk of prelude) html += chunk
  return html
}

export { render }
