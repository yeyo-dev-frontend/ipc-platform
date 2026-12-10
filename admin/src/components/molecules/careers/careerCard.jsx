import { FiEdit3 } from "react-icons/fi";
import { publicationStatus } from "../../../helpers/contentMeta";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { surfaceClass } from "../../../helpers/surface";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";

// Tarjeta de una carrera en el catálogo: estado en la web, resumen y botón para editarla.
export function CareerCard({ career, busy, onOpen }) {
  const badge = publicationStatus({
    published: career.published,
    hasDraftChanges: career.hasDraftChanges,
  });
  const active = career.draftData;
  return (
    <li
      className={surfaceClass({
        padding: "md",
        interactive: true,
        className: "flex flex-col justify-between gap-4",
      })}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badge.variant} text={badge.label} />
        </div>
        <div>
          <Title level="h4" text={active.title} />
          <Paragraph
            size="sm"
            text={active.shortSummary}
            className="mt-1 line-clamp-3"
          />
        </div>
        <div className="flex flex-wrap gap-2 font-poppins text-xs text-muted">
          <span>{active.duration}</span>
          <span>·</span>
          <span>{active.modality}</span>
          <span>·</span>
          <span>{active.learningAreas.length} áreas</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <span className="font-poppins text-xs text-muted">
          {career.publishedAt
            ? `Publicada el ${formatLimaDateTime(career.publishedAt)}`
            : "Aún no se publicó desde el panel"}
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => onOpen(career.slug)}
        >
          <FiEdit3 aria-hidden="true" />
          Editar carrera
        </Button>
      </div>
    </li>
  );
}
