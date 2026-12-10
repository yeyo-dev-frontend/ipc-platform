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
  normalizeEventErrors,
  validateEventForm,
  focusEventError,
  EVENT_DESCRIPTION_MAX,
} from "../../../helpers/eventFormErrors";
import { toLimaInputValue } from "../../../helpers/eventDates";
import {
  EVENT_TRACKED_FIELDS,
  buildEventPayload,
  buildEventSnapshot,
  readEventValues,
} from "../../../helpers/eventFormValues";
import { EventDateFields } from "../../molecules/events/eventDateFields";
import { EventHighlightsField } from "../../molecules/events/eventHighlightsField";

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
    const snapshot = buildEventSnapshot(formRef.current, nextImage, nextHighlights);
    initialSnapshot.current ??= snapshot;
    setDirty(Boolean(nextImage.file) || snapshot !== initialSnapshot.current);
    onValuesChange?.(readEventValues(formRef.current, nextImage, nextHighlights));
  }
  useEffect(() => {
    initialSnapshot.current ??= buildEventSnapshot(
      formRef.current,
      initialImageRef.current,
      initialHighlightsRef.current,
    );
    onValuesChange?.(
      readEventValues(formRef.current, initialImageRef.current, initialHighlightsRef.current),
    );
    // Solo al montar: los cambios llegan por trackChanges.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!busy && (error || Object.keys(fieldErrors).length))
      focusEventError(formRef.current, fieldErrors);
  }, [fieldErrors, error, busy]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const validation = validateEventForm(e.currentTarget, highlights);
    setFieldErrors(validation);
    if (Object.keys(validation).length) {
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    const data = buildEventPayload(new FormData(e.currentTarget), {
      image,
      highlights,
      event,
      isPublished,
    });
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
      id="event-form"
      ref={formRef}
      noValidate
      aria-busy={busy}
      onChange={(event) => {
        if (EVENT_TRACKED_FIELDS.includes(event.target.name)) trackChanges();
      }}
      onSubmit={submit}
      className={surfaceClass({ className: "@container grid min-w-0 gap-4" })}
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
        <EventDateFields
          startsAt={toLimaInputValue(event?.startsAt)}
          endsAt={toLimaInputValue(event?.endsAt)}
          errors={fieldErrors}
          locked={isPublished}
        />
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
        <EventHighlightsField
          items={highlights}
          errorMessage={fieldErrors.highlights}
          disabled={busy}
          onChange={(next) => {
            setHighlights(next);
            trackChanges(image, next);
          }}
        />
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
