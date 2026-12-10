import { ensureItemKeys } from "./itemKeys.js";
export const CONTENT_SECTION_TABS = [
  { id: "all", label: "Todos" },
  { id: "general", label: "Sitio y contacto" },
  { id: "home", label: "Inicio" },
  { id: "admissions", label: "Admisión" },
  { id: "about", label: "Nosotros" },
  { id: "alumni", label: "Egresados" },
  { id: "studentLife", label: "Vida estudiantil" },
];

// Bloques con fotos (hero y galerías): vista previa propia.
export const MEDIA_BLOCK_KEYS = new Set([
  "home.hero",
  "studentLife.activities",
  "studentLife.infrastructure",
]);

export const AGREEMENT_ICON_OPTIONS = [
  { value: "buildings", text: "Universidad / Institución" },
  { value: "student", text: "Educación / Colegio" },
  { value: "teacher", text: "Docencia / Formación" },
  { value: "users", text: "Asociación / Comunidad" },
  { value: "monitor", text: "Diseño y tecnología" },
  { value: "laptop", text: "Innovación digital" },
];

export const STAT_PREFIX_OPTIONS = [
  { value: "+", text: "Con prefijo +" },
  { value: "", text: "Sin prefijo" },
];

export const TIMELINE_ICON_OPTIONS = [
  { value: "landmark", text: "Fundación / Institución" },
  { value: "growth", text: "Crecimiento / Evolución" },
  { value: "graduation", text: "Formación / Presente" },
  { value: "rocket", text: "Futuro / Innovación" },
];

export const ALUMNI_STAT_ICON_OPTIONS = [
  { value: "graduation", text: "Titulados (birrete)" },
  { value: "percentage", text: "Empleabilidad (%)" },
  { value: "calendar", text: "Trayectoria (calendario)" },
  { value: "briefcase", text: "Empresas (maletín)" },
];

export const WELLBEING_ICON_OPTIONS = [
  { value: "heart", text: "Acompañamiento (corazón)" },
  { value: "compass", text: "Orientación (brújula)" },
  { value: "users", text: "Integración (comunidad)" },
  { value: "trending", text: "Desarrollo personal (crecimiento)" },
  { value: "smile", text: "Convivencia (bienestar)" },
];

// Misma etiqueta de estado para bloques de contenido y carreras.
export function publicationStatus({ published, hasDraftChanges }) {
  if (published && hasDraftChanges) {
    return { label: "En la web · con cambios pendientes", variant: "warning" };
  }
  if (published) return { label: "En la web", variant: "success" };
  if (hasDraftChanges) return { label: "Borrador sin publicar", variant: "institutional" };
  return { label: "Texto original del sitio", variant: "neutral" };
}

export function contentStatusMeta(block) {
  if (!block) return { label: "Sin datos", variant: "neutral" };
  return publicationStatus({
    published: block.isPublished,
    hasDraftChanges: block.hasDraftChanges,
  });
}

// Copia editable de un bloque, con id estable en cada elemento de sus listas.
export function cloneContentData(value) {
  return ensureItemKeys(structuredClone(value));
}

export function areContentValuesEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function fieldErrorFor(fields, path) {
  if (!fields) return "";
  return fields[path] || fields[`data.${path}`] || "";
}
