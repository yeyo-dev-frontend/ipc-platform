// Metadatos de búsqueda y de vista previa al compartir de cada ruta pública.
// Lo usan el sitio (hooks/globals/useRouteMeta.js, al navegar) y la compilación
// (seo/seoPlugin.js: HTML por ruta, sitemap.xml y robots.txt). Sin imports: se
// carga también desde Node en vite.config.js.

const SITE_NAME = "Instituto Privado Celendín"
const SHARE_IMAGE = "/og-image.jpg"
const SHARE_IMAGE_ALT = "Logotipo del Instituto Privado Celendín"

const HOME_DESCRIPTION =
  "Instituto Privado Celendín en Celendín, Cajamarca: carreras técnicas de Administración de Empresas, Contabilidad, Computación e Informática y Traducción de Idiomas. Conoce la admisión."

const PUBLIC_PAGES = [
  {
    path: "/",
    title: `${SITE_NAME} | Carreras técnicas en Celendín, Cajamarca`,
    description: HOME_DESCRIPTION,
  },
  {
    path: "/admissions",
    title: "Admisión",
    description:
      "Requisitos, pasos, costos y convocatoria del examen de admisión del Instituto Privado Celendín. Solicita orientación sobre la carrera que te interesa.",
  },
  {
    path: "/career/administration",
    title: "Administración de Empresas",
    description:
      "Carrera técnica de Administración de Empresas: gestión empresarial, marketing, finanzas, talento humano y emprendimiento, en modalidad presencial en Celendín.",
  },
  {
    path: "/career/accounting",
    title: "Contabilidad",
    description:
      "Carrera técnica de Contabilidad: registro contable, tributación, análisis financiero y control interno para respaldar decisiones en cualquier organización.",
  },
  {
    path: "/career/computer-science",
    title: "Computación e Informática",
    description:
      "Carrera de Computación e Informática del Instituto Privado Celendín: áreas de aprendizaje, campo laboral, plan de estudios y malla curricular.",
  },
  {
    path: "/career/language-translation",
    title: "Traducción de Idiomas",
    description:
      "Carrera de Traducción de Idiomas del Instituto Privado Celendín: áreas de formación, campo laboral, plan de estudios y malla curricular.",
  },
  {
    path: "/about-us",
    title: "Nosotros",
    description:
      "Conoce la historia, la identidad institucional, el equipo y los convenios del Instituto Privado Celendín.",
  },
  {
    path: "/events",
    title: "Eventos",
    description:
      "Agenda de eventos y actividades del Instituto Privado Celendín: fechas, lugares y detalles de cada actividad.",
  },
  {
    path: "/student-life",
    title: "Vida estudiantil",
    description:
      "Bienestar, acompañamiento y actividades que forman parte de la vida estudiantil en el Instituto Privado Celendín.",
  },
  {
    path: "/alumni",
    title: "Egresados y titulación",
    description:
      "Egresados del Instituto Privado Celendín, cifras institucionales y requisitos, procesos y cronogramas de titulación.",
  },
  {
    path: "/privacy",
    title: "Política de privacidad",
    description:
      "Cómo el Instituto Privado Celendín trata los datos personales que envías desde el formulario de consultas.",
  },
]

const NOT_FOUND_PAGE = {
  path: null,
  title: "Página no encontrada",
  description: HOME_DESCRIPTION,
  noindex: true,
}

function normalizePath(pathname = "/") {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, "")
  return clean === "" ? "/" : clean
}

function pageMetaFor(pathname) {
  const path = normalizePath(pathname)
  return PUBLIC_PAGES.find((page) => page.path === path) ?? NOT_FOUND_PAGE
}

function fullTitle(page) {
  return page.path === "/" ? page.title : `${page.title} | ${SITE_NAME}`
}

export {
  NOT_FOUND_PAGE,
  PUBLIC_PAGES,
  SHARE_IMAGE,
  SHARE_IMAGE_ALT,
  SITE_NAME,
  fullTitle,
  normalizePath,
  pageMetaFor,
}
