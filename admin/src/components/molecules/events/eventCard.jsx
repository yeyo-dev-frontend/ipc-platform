import { Image } from "@ipc/image";
import {
  FiCalendar,
  FiClock,
  FiImage,
  FiPauseCircle,
  FiSlash,
  FiTrash2,
} from "react-icons/fi";
import { eventSituation } from "../../../helpers/eventSituation";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { ActionMenu } from "../actionMenu";
import { formatLimaRange } from "../../../helpers/eventDates";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { EventHistory } from "../../organisms/events/eventHistory";
import { EventScheduleForm } from "../../organisms/events/eventScheduleForm";

const PENDING_LABELS = {
  title: "título",
  description: "descripción",
  location: "lugar",
  imageUrl: "foto",
  imageCrop: "encuadre de la foto",
  highlights: "puntos destacados",
  featured: "destacado",
};

function describePending(fields) {
  return fields.map((field) => PENDING_LABELS[field] ?? field).join(", ");
}

function situationVariant(status) {
  if (status === "cancelled") return "danger";
  if (status === "postponed") return "warning";
  return "institutional";
}

function EventThumbnail({ url, crop }) {
  const preview = useImagePreview({ file: null, url: url || "" });
  return (
    <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-md border border-line bg-surface sm:w-36">
      {preview.src ? (
        <Image fill crop={crop} src={preview.src} alt="" draggable={false} />
      ) : (
        <span className="absolute inset-0 grid place-content-center text-xl text-muted/70">
          <FiImage aria-label="Sin foto" />
        </span>
      )}
    </div>
  );
}

export function EventCard({
  event,
  busy,
  activeAction,
  isShowingHistory,
  onEdit,
  onScheduleAction,
  onCancelSchedule,
  onSavedSchedule,
  onToggleHistory,
  onCloseHistory,
  onDelete,
  onTogglePublication,
  onPublishChanges,
  onDiscardChanges,
}) {
  const situation = eventSituation(event);
  const pendingFields = Object.keys(event.pendingChanges ?? {});
  const hasPending = event.published && pendingFields.length > 0;
  const shown = { ...event, ...(hasPending ? event.pendingChanges : {}) };

  // Solo Editar y Publicar/Retirar quedan a la vista; el resto, en el menú.
  const moreActions = [
    {
      id: "reschedule",
      label:
        event.status === "cancelled" ? "Reactivar y reprogramar" : "Reprogramar",
      Icon: FiCalendar,
      onSelect: () => onScheduleAction(event, "reschedule"),
    },
    event.status === "scheduled" && {
      id: "postpone",
      label: "Posponer",
      Icon: FiPauseCircle,
      onSelect: () => onScheduleAction(event, "postpone"),
    },
    event.status !== "cancelled" && {
      id: "cancel",
      label: "Anular evento",
      Icon: FiSlash,
      tone: "danger",
      onSelect: () => onScheduleAction(event, "cancel"),
    },
    {
      id: "history",
      label: isShowingHistory ? "Ocultar historial" : "Ver historial",
      Icon: FiClock,
      onSelect: () => onToggleHistory(event),
    },
    !event.published && {
      id: "delete",
      label: "Eliminar borrador",
      Icon: FiTrash2,
      tone: "danger",
      onSelect: () => onDelete(event),
    },
  ].filter(Boolean);

  return (
    <li
      className={`rounded-xl border border-line bg-card shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] [&>*:last-child]:rounded-b-xl ${
        event.published
          ? "border-l-4 border-l-blue-light"
          : "border-l-4 border-l-muted/50"
      }`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-[min(100%,18rem)] flex-1 items-start gap-3 sm:gap-4">
          <EventThumbnail url={shown.imageUrl} crop={shown.imageCrop} />
          <div className="min-w-0">
            <Title level="h4" text={event.title} className="break-words" />
            <Paragraph size="sm" className="mt-1 tabular-nums">
              {(event.status !== "scheduled" ? "Horario anterior: " : "") +
                formatLimaRange(event.startsAt, event.endsAt) +
                " · " +
                event.location}
            </Paragraph>
          </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={event.published ? "success" : "neutral"}
              text={event.published ? "Publicado" : "Borrador"}
            />
            {hasPending && (
              <Badge variant="warning" text="Cambios sin publicar" />
            )}
            <Badge variant={situationVariant(event.status)} text={situation} />
            {event.featured && (
              <Badge variant="institutional" text="Destacado" />
            )}
          </div>
        </div>

        {event.scheduleNotice && (
          <Paragraph
            size="small"
            variant="ink"
            text={"Aviso vigente: " + event.scheduleNotice}
            className="mt-3 rounded-md border border-line/80 bg-surface px-3 py-2"
          />
        )}

        {hasPending && (
          <div className="mt-3 flex flex-col gap-3 rounded-md border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <Paragraph
              size="small"
              variant="ink"
              text={`Tienes cambios guardados sin publicar (${describePending(pendingFields)}). La web sigue mostrando la versión anterior.`}
            />
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                size="sm"
                text="Publicar cambios"
                disabled={busy}
                onClick={() => onPublishChanges(event)}
              />
              <Button
                variant="outline"
                size="sm"
                text="Descartar"
                disabled={busy}
                onClick={() => onDiscardChanges(event)}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line bg-surface/65 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        <ActionMenu
          items={moreActions}
          disabled={busy}
          className="sm:mr-auto"
        />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button
            variant="secondary"
            size="sm"
            text={hasPending ? "Seguir editando" : "Editar"}
            disabled={busy}
            onClick={() => onEdit(event)}
          />
          <Button
            variant={event.published ? "secondary" : "primary"}
            size="sm"
            text={event.published ? "Retirar de la web" : "Publicar"}
            disabled={busy}
            onClick={() => onTogglePublication(event)}
          />
        </div>
      </div>

      {activeAction && (
        <div className="border-t border-line bg-surface/45 p-5 sm:p-6">
          <EventScheduleForm
            key={event.id + activeAction}
            event={event}
            action={activeAction}
            inline
            onCancel={onCancelSchedule}
            onSaved={onSavedSchedule}
          />
        </div>
      )}

      {isShowingHistory && (
        <div className="border-t border-line bg-surface/45 p-5 sm:p-6">
          <EventHistory
            key={event.id}
            event={event}
            inline
            onClose={onCloseHistory}
          />
        </div>
      )}
    </li>
  );
}
