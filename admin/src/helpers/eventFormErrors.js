export const EVENT_DESCRIPTION_MAX = 600;

export function normalizeEventErrors(fields = {}) {
  const errors = {};
  for (const [path, messages] of Object.entries(fields)) {
    const name = path.split(".")[0];
    errors[name] ??= Array.isArray(messages)
      ? messages.join(" ")
      : String(messages);
  }
  return errors;
}
export const EVENT_HIGHLIGHTS_MAX = 4;

export function cleanHighlights(items = []) {
  return items.map((item) => item.trim()).filter(Boolean);
}

export function validateEventForm(form, highlightItems = []) {
  const errors = {};
  for (const control of form.elements) {
    if (control.name && control.willValidate && !control.validity.valid) {
      errors[control.name] = control.validity.valueMissing
        ? "Completa este campo."
        : control.type === "url"
          ? "Introduce un enlace HTTPS válido."
          : "Revisa el valor de este campo.";
    }
  }
  const start = form.elements.namedItem("startsAt").value;
  const end = form.elements.namedItem("endsAt").value;
  if (start && end && end <= start)
    errors.endsAt = "La finalización debe ser posterior al inicio.";
  const description = form.elements.namedItem("description").value.trim();
  if (description.length > EVENT_DESCRIPTION_MAX)
    errors.description = `Resume la descripción a ${EVENT_DESCRIPTION_MAX} caracteres como máximo.`;
  const highlights = cleanHighlights(highlightItems);
  if (
    highlights.length > EVENT_HIGHLIGHTS_MAX ||
    highlights.some((line) => line.length > 160)
  )
    errors.highlights =
      "Escribe hasta cuatro puntos destacados de 160 caracteres cada uno.";
  return errors;
}
export function focusEventError(form, errors) {
  const first = [...form.elements].find(
    (control) => errors[control.name] && control.focus,
  );
  (first || form.querySelector('[role="alert"]'))?.focus();
}
