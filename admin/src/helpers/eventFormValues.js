import { cleanHighlights } from "./eventFormErrors";
import { fromLimaInputValue, toLimaInputValue } from "./eventDates";

export const EVENT_TRACKED_FIELDS = [
  "title",
  "startsAt",
  "endsAt",
  "location",
  "description",
  "featured",
];

const DEFAULT_CROP = { x: 50, y: 50, zoom: 1 };

// Huella del formulario para saber si hay cambios sin guardar.
export function buildEventSnapshot(form, image, highlights) {
  const fields = [...new FormData(form)].filter(([name]) =>
    EVENT_TRACKED_FIELDS.includes(name),
  );
  return JSON.stringify({
    fields,
    highlights: cleanHighlights(highlights),
    url: image.url,
    crop: image.crop ?? DEFAULT_CROP,
  });
}

// Valores actuales del formulario para la vista previa. Las fechas de un
// evento publicado están deshabilitadas y no viajan en FormData.
export function readEventValues(form, image, highlights) {
  const fields = new FormData(form);
  const dateValue = (name) =>
    String(fields.get(name) ?? form.elements.namedItem(name)?.value ?? "");
  return {
    title: String(fields.get("title") ?? ""),
    location: String(fields.get("location") ?? ""),
    description: String(fields.get("description") ?? ""),
    startsAt: dateValue("startsAt"),
    endsAt: dateValue("endsAt"),
    featured: fields.get("featured") === "on",
    highlights: cleanHighlights(highlights),
    image,
  };
}

// Datos que se envían al guardar. En un evento publicado las fechas no se
// envían: se cambian con «Reprogramar» o «Posponer».
export function buildEventPayload(
  fields,
  { image, highlights, event, isPublished },
) {
  const data = Object.fromEntries(
    EVENT_TRACKED_FIELDS.map((name) => [name, fields.get(name)]),
  );
  data.featured = data.featured === "on";
  data.imageCrop = image.crop ?? DEFAULT_CROP;
  data.imageUrl = image.url.trim() || null;
  data.highlights = cleanHighlights(highlights);
  if (isPublished) {
    delete data.startsAt;
    delete data.endsAt;
    return data;
  }
  data.startsAt = fromLimaInputValue(
    data.startsAt,
    toLimaInputValue(event?.startsAt),
    event?.startsAt,
  );
  data.endsAt = fromLimaInputValue(
    data.endsAt,
    toLimaInputValue(event?.endsAt),
    event?.endsAt,
  );
  return data;
}
