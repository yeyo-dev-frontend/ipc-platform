import { FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { Paragraph } from "../../atoms/paragraph";
import { CopyButton } from "../copyButton";
import { InquiryActionsBar } from "./inquiryActionsBar";
import { InquiryNotesThread } from "./inquiryNotesThread";
import { InquiryQuickReplyButtons } from "./inquiryQuickReplyButtons";

export function InquiryDetailPanel({
  inquiry,
  archiveInfo,
  isAdmin,
  assignees,
  busy,
  detail,
  detailLoading,
  detailError,
  onAction,
  onAssign,
  onRetryDetail,
  onAddNote,
}) {
  const phoneHref = "tel:" + inquiry.phone.replace(/[^\d+]/g, "");

  return (
    <div className="flex flex-col gap-4 border-t border-line bg-surface/55 p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-line/80 bg-card/70 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0 space-y-1">
          <span className="flex items-center gap-1.5 font-poppins text-xs font-semibold text-muted">
            <FiMail aria-hidden="true" className="text-blue-light" />
            Correo electrónico
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-all font-poppins text-sm text-ink">
              {inquiry.email}
            </span>
            <CopyButton value={inquiry.email} label="correo electrónico" />
          </div>
        </div>

        <div className="min-w-0 space-y-1">
          <span className="flex items-center gap-1.5 font-poppins text-xs font-semibold text-muted">
            <FiPhone aria-hidden="true" className="text-blue-light" />
            Teléfono
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={phoneHref}
              className="font-poppins text-sm text-ink tabular-nums underline-offset-4 hover:text-blue-light hover:underline"
            >
              {inquiry.phone}
            </a>
            <CopyButton value={inquiry.phone} label="teléfono" />
          </div>
        </div>

        <div className="min-w-0 space-y-1 sm:col-span-2 lg:col-span-1">
          <span className="flex items-center gap-1.5 font-poppins text-xs font-semibold text-muted">
            <FiMapPin aria-hidden="true" className="text-blue-light" />
            Distrito o ciudad y registro
          </span>
          <Paragraph
            size="sm"
            variant="ink"
            className="break-words"
            text={inquiry.district || "—"}
          />
          <Paragraph
            size="sm"
            className="text-xs tabular-nums"
            text={`Recibida el ${formatLimaDateTime(inquiry.createdAt)}`}
          />
          {archiveInfo && inquiry.resolvedAt && (
            <Paragraph
              size="sm"
              className="text-xs text-success-pale tabular-nums"
              text={`Resuelta el ${formatLimaDateTime(inquiry.resolvedAt)} · ${archiveInfo.archiveLabel}`}
            />
          )}
        </div>
      </div>

      {inquiry.status === "in_progress" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line/80 bg-card/70 px-3.5 py-3">
          <InquiryQuickReplyButtons inquiry={inquiry} />
          <span className="font-poppins text-xs text-muted">
            Se abre en una pestaña nueva con un mensaje sugerido editable.
          </span>
        </div>
      )}

      {inquiry.status === "new" && (
        <Paragraph
          size="sm"
          className="rounded-lg border border-line/70 bg-card/50 px-3.5 py-2.5 text-xs"
          text="Toma y atiende la consulta para habilitar los accesos directos de WhatsApp y Gmail y evitar respuestas duplicadas."
        />
      )}

      <div className="rounded-lg border border-line/80 bg-card px-3.5 py-3">
        <span className="block font-poppins text-xs font-semibold tracking-wide text-muted uppercase">
          Mensaje del postulante
        </span>
        <Paragraph
          size="sm"
          variant="ink"
          className="mt-1 whitespace-pre-wrap break-words"
          text={inquiry.message}
        />
      </div>

      <InquiryActionsBar
        inquiry={inquiry}
        isAdmin={isAdmin}
        assignees={assignees}
        busy={busy}
        onAction={onAction}
        onAssign={onAssign}
      />

      <div className="rounded-lg border border-line/80 bg-card/60 p-3.5 sm:p-4">
        <InquiryNotesThread
          key={inquiry.id}
          inquiryId={inquiry.id}
          detail={detail}
          loading={detailLoading}
          error={detailError}
          busy={busy}
          onRetry={onRetryDetail}
          onAddNote={onAddNote}
        />
      </div>
    </div>
  );
}
