// Encabezado de una tarjeta repetible: «Pilar 5 · Convivencia». El número orienta al
// reordenar y el título escrito ayuda a reconocer cada tarjeta al bajar por la lista.
const MAX_NAME = 40;

export function itemHeading(label, index, name) {
  const base = `${label} ${index + 1}`;
  const clean = String(name ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!clean) return base;
  return `${base} · ${clean.length > MAX_NAME ? clean.slice(0, MAX_NAME - 1) + "…" : clean}`;
}
