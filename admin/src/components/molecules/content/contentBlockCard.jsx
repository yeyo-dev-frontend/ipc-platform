import { surfaceClass } from "../../../helpers/surface";
import { FiEdit3 } from "react-icons/fi";
import { contentStatusMeta } from "../../../helpers/contentMeta";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { BlockLocations } from "./blockLocations";

export function ContentBlockCard({ block, disabled, onOpen }) {
  const status = contentStatusMeta(block);

  return (
    <li className={surfaceClass({ padding: "md", interactive: true, className: "flex flex-col justify-between gap-4" })}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="institutional" text={block.sectionLabel} />
          <Badge variant={status.variant} text={status.label} />
        </div>

        <div>
          <Title level="h4" text={block.title} />
          <Paragraph size="sm" text={block.description} className="mt-1" />
        </div>

        <BlockLocations blockKey={block.key} pages={block.pages} compact />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="font-poppins text-xs text-muted">
          {block.hasDraftChanges && block.updatedAt ? (
            <span className="text-warning-light">
              Borrador guardado: {formatLimaDateTime(block.updatedAt)}
              {block.updatedByName ? ` · ${block.updatedByName}` : ""}
            </span>
          ) : block.publishedAt ? (
            <span>
              Publicado: {formatLimaDateTime(block.publishedAt)}
              {block.publishedByName ? ` · ${block.publishedByName}` : ""}
            </span>
          ) : (
            <span>Aún sin editar en el panel</span>
          )}
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={() => onOpen(block.key)}
        >
          <FiEdit3 aria-hidden="true" />
          Gestionar
        </Button>
      </div>
    </li>
  );
}
