import { surfaceClass } from "../../../helpers/surface";
import { EventImageField } from "./eventImageField";
import { uploadImage } from "../../../services/images";
import { useEffect, useRef, useState } from "react";
import { CheckboxField } from "../../molecules/checkboxField";
import { Field } from "../../molecules/field";
import { TextareaField } from "../../molecules/textareaField";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { StatusBanner } from "../../molecules/statusBanner";
import { createEvent, editEvent } from "../../../services/events";

import {
  useDraftGuard,
  useUnsavedChanges,
} from "../../../context/unsavedChangesContext";
import {
  cleanHighlights,
  normalizeEventErrors,
  validateEventForm,
  focusEventError,
  EVENT_DESCRIPTION_MAX,
  EVENT_HIGHLIGHTS_MAX,
} from "../../../helpers/eventFormErrors";
import { StringListEditor } from "../../molecules/careers/stringListEditor";
import {
  fromLimaInputValue,
  toLimaInputValue,
} from "../../../helpers/eventDates";

const TRACKED_FIELDS = [
  "title",
  "startsAt",
  "endsAt",
  "location",
  "description",
  "featured",
];

function buildFormSnapshot(form, currentImage, highlights) {
  const fields = [...new FormData(form)].filter(([name]) =>
    TRACKED_FIELDS.includes(name),
  );
  return JSON.stringify({
    fields,
    highlights: cleanHighlights(highlights),
    url: currentImage.url,
    crop: currentImage.crop ?? { x: 50, y: 50, zoom: 1 },
  });
}

// Valores actuales del formulario para la vista previa.
function readValues(form, image, highlights) {
  const fields = new FormData(form);
  return {
    title: String(fields.get("title") ?? ""),
    location: String(fields.get("location") ?? ""),
    description: String(fields.get("description") ?? ""),
    startsAt: String(fields.get("startsAt") ?? form.elements.namedItem("startsAt")?.value ?? ""),
    endsAt: String(fields.get("endsAt") ?? form.elements.namedItem("endsAt")?.value ?? ""),
    featured: fields.get("featured") === "on",
    highlights: cleanHighlights(highlights),
    image,
  };
}

export function EventForm({ event: original, onSaved, onCancel, onValuesChange }) {
  // En un evento publicado se edita una copia: lo publicado más los cambios
  // pendientes. La web no cambia hasta «Publicar cambios».
  const isPublished = Boolean(original?.published);
  const event = original && { ...original, ...(original.pendingChanges ?? {}) };
  const [image, setImage] = useState({
    url: event?.imageUrl ?? "",
    file: null,
    crop: event?.imageCrop ?? { x: 50, y: 50, zoom: 1 },
  });
  const [highlights, setHighlights] = useState(() =>
    event?.highlights?.length ? [...event.highlights] : [""],
  );
  const formRef = useRef(null);
  const initialImageRef = useRef(image);
  const initialHighlightsRef = useRef(highlights);
  const { allowNextNavigation } = useUnsavedChanges();
  const initialSnapshot = useRef(null);
  const [dirty, setDirty] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirmExit = useDraftGuard(dirty, busy);
  function trackChanges(nextImage = image, nextHighlights = highlights) {
    const snapshot = buildFormSnapshot(formRef.current, nextImage, nextHighlights);
    initialSnapshot.current ??= snapshot;
    setDirty(Boolean(nextImage.file) || snapshot !== initialSnapshot.current);
    onValuesChange?.(readValues(formRef.current, nextImage, nextHighlights));
  }
  useEffect(() => {
    initialSnapshot.current ??= buildFormSnapshot(
      formRef.current,
      initialImageRef.current,
      initialHighlightsRef.current,
    );
    onValuesChange?.(
      readValues(formRef.current, initialImageRef.current, initialHighlightsRef.current),
    );
    // Solo al montar: los cambios llegan por trackChanges.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!busy && (error || Object.keys(fieldErrors).length))
      focusEventError(formRef.current, fieldErrors);
  }, [fieldErrors, error, busy]);
  const originalTime = toLimaInputValue(event?.startsAt);
  const originalEnd = toLimaInputValue(event?.endsAt);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const validation = validateEventForm(e.currentTarget, highlights);
    setFieldErrors(validation);
    if (Object.keys(validation).length) {
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    const fields = new FormData(e.currentTarget);
    const data = Object.fromEntries(
      [
        "title",
        "startsAt",
        "endsAt",
        "location",
        "description",
        "featured",
      ].map((name) => [name, fields.get(name)]),
    );
    data.featured = data.featured === "on";
    data.imageCrop = image.crop ?? { x: 50, y: 50, zoom: 1 };
    data.imageUrl = image.url.trim() || null;
    data.highlights = cleanHighlights(highlights);
    data.startsAt = fromLimaInputValue(
      data.startsAt,
      originalTime,
      event?.startsAt,
    );
    data.endsAt = fromLimaInputValue(data.endsAt, originalEnd, event?.endsAt);
    if (isPublished) {
      delete data.startsAt;
      delete data.endsAt;
    }
    setBusy(true);
    setError("");
    try {
      if (image.file) {
        const uploaded = await uploadImage(image.file);
        data.imageUrl = uploaded.imageUrl;
        setImage({ ...image, url: uploaded.imageUrl, file: null });
      }
      const saved = original
        ? await editEvent(original, data)
        : await createEvent(data);
      setDirty(false);
      allowNextNavigation();
      onSaved(saved);
    } catch (failure) {
      setFieldErrors(normalizeEventErrors(failure.fields));
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      ref={formRef}
      noValidate
      aria-busy={busy}
      onChange={(event) => {
        if (TRACKED_FIELDS.includes(event.target.name)) trackChanges();
      }}
      onSubmit={submit}
      className={surfaceClass({ className: "grid min-w-0 gap-4" })}
    >
      <div className="border-b border-line/60 pb-3">
        <Title
          level="h3"
          className="text-lg leading-snug"
          text={
            !event
              ? "Nuevo evento"
              : isPublished
                ? `Editar evento publicado: ${original.title}`
                : `Editar borrador: ${event.title}`
          }
        />
        {isPublished && (
          <Paragraph
            size="sm"
            className="mt-1"
            text="Los cambios se guardan como pendientes: la web sigue mostrando la versión actual hasta que pulses «Publicar cambios»."
          />
        )}
      </div>
      <fieldset disabled={busy} className="contents">
        <Field
          label="Título"
          name="title"
          errorMessage={fieldErrors.title}
          defaultValue={event?.title}
          maxLength={160}
          required
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Inicio (hora de Lima)"
            name="startsAt"
            errorMessage={fieldErrors.startsAt}
            type="datetime-local"
            defaultValue={originalTime}
            disabled={isPublished}
            required
          />
          <Field
            label="Finalización (hora de Lima)"
            name="endsAt"
            type="datetime-local"
            defaultValue={originalEnd}
            errorMessage={fieldErrors.endsAt}
            disabled={isPublished}
            required
          />
          {isPublished && (
            <Paragraph
              size="sm"
              className="sm:col-span-2"
              text="La fecha de un evento publicado se cambia con «Reprogramar» o «Posponer», para que la web muestre el aviso del cambio."
            />
          )}
        </div>
        <Field
          label="Lugar"
          name="location"
          errorMessage={fieldErrors.location}
          defaultValue={event?.location}
          maxLength={200}
          required
        />
        <TextareaField
          label="Descripción"
          name="description"
          errorMessage={fieldErrors.description}
          defaultValue={event?.description}
          maxLength={EVENT_DESCRIPTION_MAX}
          showCount
          required
        />
        <EventImageField
          value={image}
          errorMessage={fieldErrors.imageUrl || fieldErrors.imageCrop}
          onChange={(next) => {
            setImage(next);
            trackChanges(next);
          }}
          disabled={busy}
        />
        <fieldset className="grid gap-2.5">
          <legend className="mb-1 font-poppins text-sm font-semibold text-ink">
            Puntos destacados (opcional, hasta {EVENT_HIGHLIGHTS_MAX})
          </legend>
          <StringListEditor
            itemLabel="Punto"
            items={highlights}
            maxItems={EVENT_HIGHLIGHTS_MAX}
            fieldPrefix="highlights"
            fieldErrors={{}}
            disabled={busy}
            onChange={(next) => {
              setHighlights(next);
              trackChanges(image, next);
            }}
          />
          <Paragraph
            size="sm"
            text={
              highlights.length < EVENT_HIGHLIGHTS_MAX
                ? "Pulsa Enter al final de un punto para añadir otro."
                : "Ya tienes los cuatro puntos posibles."
            }
          />
          {fieldErrors.highlights && (
            <Paragraph
              role="alert"
              size="sm"
              variant="danger"
              text={fieldErrors.highlights}
            />
          )}
        </fieldset>
        <CheckboxField
          name="featured"
          defaultChecked={event?.featured ?? false}
          disabled={busy}
          label="Destacar evento"
        />
        {error && (
          <StatusBanner
            role="alert"
            tabIndex={-1}
            variant="danger"
            text={error}
          />
        )}
        <div className="flex flex-col gap-2.5 border-t border-line/60 pt-4 sm:flex-row sm:flex-wrap sm:gap-3">
          <Button
            type="submit"
            text={
              busy
                ? "Guardando…"
                : isPublished
                  ? "Guardar cambios pendientes"
                  : "Guardar borrador"
            }
            disabled={busy}
          />
          <Button
            variant="secondary"
            text="Cancelar"
            disabled={busy}
            onClick={async () => {
              if (!(await confirmExit())) return;
              allowNextNavigation();
              onCancel();
            }}
          />
        </div>
      </fieldset>
    </form>
  );
}
