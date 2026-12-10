import { useState } from "react";
import { Image } from "@ipc/image";
import { FiCalendar, FiCheckCircle, FiClock } from "react-icons/fi";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { CampaignForm } from "./campaignForm";

const PENDING_LABELS = {
  eyebrow: "etiqueta",
  title: "título",
  examDate: "fecha del examen",
  examDateLabel: "texto de la fecha",
  introduction: "introducción",
  description: "descripción",
  guidanceTitle: "título de orientación",
  guidance: "orientación",
  ctaLabel: "botón",
  bannerUrl: "afiche",
  bannerAlt: "texto alternativo del afiche",
};

function describePending(fields) {
  const labels = fields
    .filter((field) => !(field === "examDateLabel" && fields.includes("examDate")))
    .map((field) => PENDING_LABELS[field] ?? field);
  return labels.join(", ");
}

export function CurrentCampaignCard({
  campaign,
  busy,
  isEditing,
  onEdit,
  onCancelEdit,
  onSavedEdit,
  onPublish,
  onUnpublish,
  onPublishChanges,
  onDiscardChanges,
  onRequestConfirm,
}) {
  const isPublished = campaign.status === "published";
  const pendingFields = isPublished ? Object.keys(campaign.pendingChanges ?? {}) : [];
  const hasPending = pendingFields.length > 0;
  // Versión con los cambios pendientes aplicados: se edita y se puede previsualizar.
  const withPending = { ...campaign, ...(campaign.pendingChanges ?? {}) };
  const [showPending, setShowPending] = useState(false);
  const shown = hasPending && showPending ? withPending : campaign;
  const preview = useImagePreview({ file: null, url: shown.bannerUrl });

  return (
    <article
      className={`mt-4 overflow-hidden rounded-xl border border-line border-l-4 bg-card shadow-card ${
        isPublished ? "border-l-success-light" : "border-l-warning"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/65 px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={isPublished ? "success" : "warning"}
            text={
              isPublished
                ? "Publicada en la página de Admisión"
                : "En preparación (borrador)"
            }
          />
          {hasPending && <Badge variant="warning" text="Cambios sin publicar" />}
          {!shown.bannerUrl && (
            <Badge variant="neutral" text="Sin afiche cargado" />
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 font-poppins text-xs text-muted tabular-nums">
          <FiClock aria-hidden="true" />
          {isPublished && campaign.publishedAt
            ? `Publicada el ${formatLimaDateTime(campaign.publishedAt)}`
            : `Actualizada el ${formatLimaDateTime(campaign.updatedAt)}`}
        </span>
      </div>

      {hasPending && (
        <div className="flex flex-col gap-3 border-b border-line bg-warning/10 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Paragraph
            size="small"
            variant="ink"
            text={`Tienes cambios guardados sin publicar (${describePending(pendingFields)}). ${
              showPending
                ? "Estás viendo la versión con los cambios."
                : "Estás viendo lo que muestra la web ahora."
            }`}
          />
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              variant="link"
              size="sm"
              aria-pressed={showPending}
              text={showPending ? "Ver versión publicada" : "Ver con los cambios"}
              onClick={() => setShowPending((value) => !value)}
            />
            <Button
              size="sm"
              text="Publicar cambios"
              disabled={busy}
              onClick={onPublishChanges}
            />
            <Button
              variant="outline"
              size="sm"
              text="Descartar"
              disabled={busy}
              onClick={onDiscardChanges}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-[1.15fr_0.85fr] lg:p-6">
        <div className="min-w-0 space-y-3">
          <div>
            <span className="block font-poppins text-xs font-bold tracking-wider text-orange uppercase">
              {shown.eyebrow}
            </span>
            <Title level="h3" text={shown.title} className="mt-1" />
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-blue-light/25 bg-blue/12 px-3 py-1.5 font-poppins text-sm font-semibold text-blue-light">
            <FiCalendar aria-hidden="true" />
            <span>{shown.examDateLabel}</span>
          </div>

          {shown.examDate && (
            <Paragraph
              size="sm"
              className="text-xs"
              text="Cierre automático: al terminar el día del examen en hora de Lima, pasará sola al Historial."
            />
          )}

          <Paragraph size="sm" variant="ink" text={shown.introduction} />
          <Paragraph size="sm" text={shown.description} />

          <div className="rounded-lg border border-line/80 bg-surface/70 px-3.5 py-2.5">
            <span className="block font-poppins text-xs font-semibold text-ink">
              {shown.guidanceTitle}
            </span>
            <Paragraph size="sm" className="mt-1 text-xs" text={shown.guidance} />
          </div>

          <span className="inline-block rounded-md border border-orange/35 bg-orange/15 px-3 py-1 font-poppins text-xs font-semibold text-orange">
            Botón: {shown.ctaLabel}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-blue-dark/70 p-3">
          {shown.bannerUrl && preview.src ? (
            <Image
              src={preview.src}
              alt={shown.bannerAlt || shown.title}
              className="w-full overflow-hidden rounded-lg"
              imageClassName="mx-auto h-auto max-h-80 w-full object-contain"
            />
          ) : (
            <div className="py-10 text-center">
              <Paragraph
                size="sm"
                text={
                  preview.loading
                    ? "Cargando afiche…"
                    : "Todavía no has subido el afiche diseñado de esta convocatoria."
                }
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/65 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isEditing ? "primary" : "secondary"}
            size="sm"
            aria-expanded={isEditing}
            text={
              isEditing
                ? "Cerrar edición"
                : isPublished
                  ? hasPending
                    ? "Seguir editando cambios"
                    : "Editar información / afiche"
                  : "Editar borrador"
            }
            disabled={busy}
            onClick={onEdit}
          />

          {isPublished ? (
            <Button
              variant="outline"
              size="sm"
              text="Pasar a borrador"
              disabled={busy}
              onClick={onUnpublish}
            />
          ) : (
            <Button
              variant="outline"
              size="sm"
              text="Descartar borrador"
              disabled={busy}
              onClick={() => onRequestConfirm("delete")}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isPublished && (
            <Button
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={onPublish}
            >
              <FiCheckCircle aria-hidden="true" />
              Publicar en la web
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            text="Finalizar convocatoria"
            disabled={busy}
            onClick={() => onRequestConfirm("finish")}
          />
        </div>
      </div>

      {isEditing && (
        <div className="border-t border-line bg-surface/45 p-5 sm:p-6">
          <CampaignForm
            key={campaign.id + ":" + campaign.version}
            campaign={withPending}
            inline
            onCancel={onCancelEdit}
            onSaved={onSavedEdit}
          />
        </div>
      )}
    </article>
  );
}
