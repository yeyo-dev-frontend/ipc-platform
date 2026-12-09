// ¿Alguno de estos campos del borrador difiere de lo publicado?
// (Las claves internas de las listas son Symbol y no cuentan.)
export function sectionHasChanges(draft, live, fields) {
  if (!draft || !live) return false;
  return fields.some(
    (field) => JSON.stringify(draft[field] ?? null) !== JSON.stringify(live[field] ?? null),
  );
}

// Copia de lo publicado solo para estos campos, lista para mezclar en el borrador.
export function restoreSection(live, fields) {
  return Object.fromEntries(
    fields.map((field) => [
      field,
      live[field] === undefined ? undefined : structuredClone(live[field]),
    ]),
  );
}
