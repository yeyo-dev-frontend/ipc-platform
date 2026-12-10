import assert from "node:assert/strict";
import test from "node:test";
import { buildEventPayload } from "../src/helpers/eventFormValues.js";

function fields(values) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

const base = {
  title: "Feria",
  location: "Auditorio",
  description: "Texto",
  startsAt: "2026-12-20T10:00",
  endsAt: "2026-12-20T12:00",
};

test("buildEventPayload arma los datos de un borrador nuevo", () => {
  const data = buildEventPayload(fields({ ...base, featured: "on" }), {
    image: { url: "  ", crop: null },
    highlights: [" Uno ", ""],
    event: null,
    isPublished: false,
  });
  assert.equal(data.featured, true);
  assert.equal(data.imageUrl, null);
  assert.deepEqual(data.imageCrop, { x: 50, y: 50, zoom: 1 });
  assert.deepEqual(data.highlights, ["Uno"]);
  assert.equal(data.startsAt, "2026-12-20T10:00:00-05:00");
  assert.equal(data.endsAt, "2026-12-20T12:00:00-05:00");
});

test("buildEventPayload conserva la fecha original si no cambió", () => {
  const event = { startsAt: "2026-12-20T15:00:00.000Z", endsAt: null };
  const data = buildEventPayload(fields({ ...base, endsAt: "" }), {
    image: { url: "/img.webp", crop: { x: 10, y: 20, zoom: 1.2 } },
    highlights: [],
    event,
    isPublished: false,
  });
  assert.equal(data.startsAt, event.startsAt);
  assert.equal(data.endsAt, null);
  assert.equal(data.featured, false);
  assert.equal(data.imageUrl, "/img.webp");
});

test("buildEventPayload no envía fechas de un evento publicado", () => {
  const data = buildEventPayload(fields(base), {
    image: { url: "", crop: null },
    highlights: [],
    event: { startsAt: "2026-12-20T15:00:00.000Z" },
    isPublished: true,
  });
  assert.equal("startsAt" in data, false);
  assert.equal("endsAt" in data, false);
});
