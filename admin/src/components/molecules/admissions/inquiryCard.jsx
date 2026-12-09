import {
  FiArchive,
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiMessageSquare,
} from "react-icons/fi";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import {
  inquiryArchiveCountdown,
  inquiryElapsedInfo,
} from "../../../helpers/inquiryElapsedTime";
import {
  INQUIRY_CAREER_LABELS,
  INQUIRY_SHIFT_LABELS,
  inquiryNextActions,
  inquiryStatusInfo,
} from "../../../helpers/inquiryMeta";
import { Button } from "../../atoms/button";
import { InquiryDetailPanel } from "./inquiryDetailPanel";
import { InquiryQuickReplyButtons } from "./inquiryQuickReplyButtons";
import { Paragraph } from "../../atoms/paragraph";

export function InquiryCard({
  inquiry,
  nowMs,
  isAdmin,
  assignees,
  busy,
  isExpanded,
  detail,
  detailLoading,
  detailError,
  onAction,
  onAssign,
  onToggleDetail,
  onRetryDetail,
  onAddNote,
}) {
  const statusMeta = inquiryStatusInfo(inquiry.status);
  const careerLabel = INQUIRY_CAREER_LABELS[inquiry.career] || inquiry.career;
  const shiftLabel = INQUIRY_SHIFT_LABELS[inquiry.shift] || inquiry.shift;
  const elapsed = inquiryElapsedInfo(inquiry, nowMs);
  const archiveInfo = inquiryArchiveCountdown(inquiry, nowMs);
  const primaryAction = inquiryNextActions(inquiry)[0] ?? null;
  const canReplyDirectly = inquiry.status === "in_progress";
  const exactTimestamp = formatLimaDateTime(inquiry.createdAt);

  return (
    <li
      className={`overflow-hidden rounded-xl border border-line border-l-4 bg-card shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] ${
        elapsed.isOverdue ? "border-l-[#f87171]" : statusMeta.accent
      }`}
    >
      <div className="space-y-2.5 px-4 py-3.5 sm:px-5">
        {/* Lo importante a la vista: quién escribe y cuánto lleva esperando.
            El estado se lee en el color del borde (y en texto para lectores). */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onToggleDetail(inquiry.id)}
              disabled={busy}
              aria-expanded={isExpanded}
              className="max-w-full cursor-pointer truncate text-left font-hani text-lg font-bold text-ink transition-colors hover:text-blue-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none"
            >
              {inquiry.name}
            </button>
            <Paragraph
              size="sm"
              className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5"
            >
              <span className="inline-flex items-center gap-1.5 text-ink">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${statusMeta.dot || "bg-muted/60"}`}
                />
                {statusMeta.label}
              </span>
              <span aria-hidden="true">·</span>
              <span>{careerLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{shiftLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={inquiry.assignedTo ? "text-ink" : ""}>
                {inquiry.assignedTo
                  ? `Responsable: ${inquiry.assignedTo.name}`
                  : "Sin responsable"}
              </span>
              {inquiry.notesCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <FiMessageSquare aria-hidden="true" />
                    {inquiry.notesCount === 1
                      ? "1 nota"
                      : `${inquiry.notesCount} notas`}
                  </span>
                </>
              )}
            </Paragraph>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1 text-right font-poppins tabular-nums">
            <span
              title={`Recibida el ${exactTimestamp}`}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-semibold ${
                elapsed.isOverdue
                  ? "bg-[#ef4444]/15 text-[#fca5a5]"
                  : elapsed.isWarning
                    ? "bg-[#f59e0b]/12 text-[#fbbf24]"
                    : "text-muted"
              }`}
            >
              <FiClock aria-hidden="true" />
              {archiveInfo ? archiveInfo.resolvedLabel : elapsed.label}
            </span>
            {elapsed.isOverdue && (
              <span className="text-xs font-semibold text-[#fca5a5]">
                Más de 24 h sin atender
              </span>
            )}
            {archiveInfo && (
              <span
                title={`Resuelta el ${formatLimaDateTime(inquiry.resolvedAt)}`}
                className="inline-flex items-center gap-1 text-xs text-[#a7f3d0]"
              >
                <FiArchive aria-hidden="true" />
                {archiveInfo.archiveLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {!isExpanded ? (
            <Paragraph variant="inherit" size="inherit" weight="inherit" align="inherit" className="line-clamp-2 min-w-0 flex-1 font-poppins text-sm text-muted sm:line-clamp-none sm:truncate">
              {inquiry.message}
            </Paragraph>
          ) : (
            <span className="font-poppins text-xs text-muted tabular-nums">
              Recibida el {exactTimestamp}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!isExpanded && canReplyDirectly && (
              <InquiryQuickReplyButtons inquiry={inquiry} compact />
            )}
            {!isExpanded && primaryAction && (
              <Button
                variant={primaryAction.variant}
                size="sm"
                text={primaryAction.label}
                disabled={busy}
                onClick={() => onAction(inquiry, primaryAction)}
                className="min-h-10 px-3 py-1.5 text-xs sm:min-h-9"
              />
            )}
            <Button
              variant={isExpanded ? "secondary" : "outline"}
              size="sm"
              aria-expanded={isExpanded}
              disabled={busy}
              onClick={() => onToggleDetail(inquiry.id)}
              className="min-h-10 px-3 py-1.5 text-xs sm:min-h-9"
            >
              {isExpanded ? (
                <>
                  <FiChevronUp aria-hidden="true" />
                  Ocultar
                </>
              ) : (
                <>
                  <FiChevronDown aria-hidden="true" />
                  Detalle
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {isExpanded && (
        <InquiryDetailPanel
          inquiry={inquiry}
          archiveInfo={archiveInfo}
          isAdmin={isAdmin}
          assignees={assignees}
          busy={busy}
          detail={detail}
          detailLoading={detailLoading}
          detailError={detailError}
          onAction={onAction}
          onAssign={onAssign}
          onRetryDetail={onRetryDetail}
          onAddNote={onAddNote}
        />
      )}
    </li>
  );
}
