import { LoadingList } from "../loadingList";
import { useState } from "react";
import { FiChevronDown, FiChevronUp, FiRotateCcw } from "react-icons/fi";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Pagination } from "../pagination";
import { ContentPreview } from "./contentPreview";
import { useFeedback } from "../../../context/feedbackContext";
import { describeChanges } from "../../../helpers/contentChanges";

export function ContentRevisionHistory({
  blockKey,
  revisions,
  page,
  live,
  busy,
  onPageChange,
  onRestore,
}) {
  const [expanded, setExpanded] = useState(null);
  const { confirm } = useFeedback();

  if (!revisions) {
    return (
      <LoadingList label="Cargando historial…" count={3} />
    );
  }

  if (!revisions.items.length) {
    return (
      <div className="mt-4 rounded-xl border border-line bg-card p-4 sm:p-6">
        <Paragraph text="Aún no hay revisiones publicadas para este bloque. La primera revisión se creará al pulsar «Publicar en la web»." />
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <Paragraph
        size="sm"
        text="Cada publicación queda guardada de forma inmutable. Restaurar una revisión anterior crea siempre una nueva revisión sin borrar el historial."
      />

      <ul className="grid grid-cols-1 gap-3">
        {revisions.items.map((rev, index) => {
          const isOpen = expanded === rev.revisionNumber;
          const previous = revisions.items[index + 1];
          const changes = previous ? describeChanges(previous.data, rev.data) : null;

          return (
            <li
              key={rev.id}
              className="rounded-xl border border-line bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        rev.isCurrentPublished ? "success" : "institutional"
                      }
                      text={`Versión ${rev.revisionNumber}`}
                    />
                    {rev.isCurrentPublished && (
                      <Badge variant="success" text="Vigente en la web" />
                    )}
                    {rev.restoredFromRevision && (
                      <Badge
                        variant="warning"
                        text={`Recupera la versión ${rev.restoredFromRevision}`}
                      />
                    )}
                  </div>
                  <Paragraph
                    size="sm"
                    className="text-ink"
                    text={rev.summary || "Publicación sin nota adicional."}
                  />
                  <Paragraph
                    size="sm"
                    className="text-xs"
                    text={`${formatLimaDateTime(rev.createdAt)} · ${rev.actorName}`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setExpanded(isOpen ? null : rev.revisionNumber)
                    }
                  >
                    {isOpen ? (
                      <FiChevronUp aria-hidden="true" />
                    ) : (
                      <FiChevronDown aria-hidden="true" />
                    )}
                    {isOpen ? "Ocultar cambios" : "Ver cambios"}
                  </Button>

                  {!rev.isCurrentPublished && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        const accepted = await confirm({
                          title: `¿Volver a publicar la revisión #${rev.revisionNumber}?`,
                          message:
                            "Su contenido pasará a la web como una revisión nueva; el historial no se borra. Así cambiará la web:",
                          details: describeChanges(live, rev.data),
                          note: "Se descartará cualquier borrador pendiente de este bloque.",
                          confirmText: "Restaurar y publicar",
                        });
                        if (accepted) await onRestore(rev.revisionNumber);
                      }}
                    >
                      <FiRotateCcw aria-hidden="true" />
                      Restaurar
                    </Button>
                  )}
                </div>
              </div>


              {isOpen && (
                <div className="mt-4 space-y-4 border-t border-line pt-4">
                  <div className="rounded-lg border border-line bg-surface/60 px-4 py-3 font-poppins text-sm">
                    <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="font-semibold text-ink">
                      {previous
                        ? `Qué cambió respecto a la revisión #${previous.revisionNumber}`
                        : "Qué cambió en esta publicación"}
                    </Paragraph>
                    {!previous ? (
                      <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="mt-1 text-muted">
                        No hay una revisión anterior en esta página para comparar.
                      </Paragraph>
                    ) : changes.length ? (
                      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink/85">
                        {changes.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    ) : (
                      <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="mt-1 text-muted">
                        Mismo contenido que la revisión anterior.
                      </Paragraph>
                    )}
                  </div>
                  <ContentPreview blockKey={blockKey} data={rev.data} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <Pagination
        page={page}
        totalPages={revisions.totalPages}
        totalItems={revisions.total}
        pageSize={revisions.pageSize}
        disabled={busy}
        onPageChange={onPageChange}
        itemLabel="revisiones"
        ariaLabel="Paginación del historial de revisiones"
      />
    </div>
  );
}
