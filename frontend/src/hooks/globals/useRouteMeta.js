import { useEffect } from "react"
import { useLocation } from "react-router-dom"

import { pageMetaFor } from "../../data/seo.js"
import { headEntries } from "../../helpers/seoHead.js"

const SITE_URL = import.meta.env.VITE_SITE_URL

function setMeta({ attr, key, content }) {
  let element = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!content) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement("meta")
    element.setAttribute(attr, key)
    document.head.append(element)
  }
  element.setAttribute("content", content)
}

function setCanonical(href) {
  let element = document.head.querySelector('link[rel="canonical"]')
  if (!href) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement("link")
    element.rel = "canonical"
    document.head.append(element)
  }
  element.href = href
}

// Actualiza título, descripción, robots, OpenGraph y canonical al cambiar de ruta.
// La primera carga ya trae el <head> de su ruta desde la compilación (seo/seoPlugin.js).
function useRouteMeta() {
  const { pathname } = useLocation()

  useEffect(() => {
    const siteUrl = SITE_URL || window.location.origin
    const { title, metas, canonical } = headEntries(pageMetaFor(pathname), siteUrl)
    document.title = title
    metas.forEach(setMeta)
    setCanonical(canonical)
  }, [pathname])
}

export { useRouteMeta }
