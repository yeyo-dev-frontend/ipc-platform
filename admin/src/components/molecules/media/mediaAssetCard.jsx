import { useState } from "react";
import { FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { Image } from "@ipc/image";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import {
  mediaDeleteCountdown,
  mediaPreviewUrl,
  mediaStatus,
  usageLabel,
} from "../../../helpers/mediaUsage";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { LocalImageInput } from "./localImageInput";
import { useFeedback } from "../../../context/feedbackContext";

const MAX_LISTED_USAGES = 3;

function UsageList({ usages }) {
  if (!usages.length) {
    return (
      <Paragraph
        size="small"
        className="text-muted"
        text="No aparece en ningún evento, convocatoria, carrera ni bloque de contenido."
      />
    );
  }
  const shown = usages.slice(0, MAX_LISTED_USAGES);
  const hidden = usages.length - shown.length;
  return (
    <ul className="space-y-1 font-poppins text-xs text-ink" aria-label="Dónde se usa">
      {shown.map((usage, index) => (
        <li key={index} className="truncate" title={usageLabel(usage)}>
          {usageLabel(usage)}
        </li>
      ))}
      {hidden > 0 && (
        <li className="text-muted">
          y {hidden} {hidden === 1 ? "uso más" : "usos más"}
        </li>
      )}
    </ul>
  );
}

export function MediaAssetCard({ item, busy, disabled, onReplace, onRemove, onError }) {
  const [mode, setMode] = useState("idle");
  const { confirm } = useFeedback();
  const preview = useImagePreview({ file: null, url: mediaPreviewUrl(item) });
  const status = mediaStatus(item);
  const countdown = mediaDeleteCountdown(item);
  const inUse = item.usageCount > 0;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-card">
      <div className="relative aspect-4/3 w-full overflow-hidden bg-blue-dark">
        {preview.src ? (
          <Image
            src={preview.src}
            alt={item.usages[0] ? usageLabel(item.usages[0]) : "Imagen sin uso"}
            className="h-full w-full"
            imageClassName="object-cover"
          />
        ) : (
          <div className="grid h-full w-full place-items-center font-poppins text-xs text-white/70">
            {preview.error ? "Sin vista previa" : "Cargando…"}
          </div>
        )}
        <Badge
          variant={status.variant}
          text={status.label}
          className="absolute top-2 left-2 shadow"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <Paragraph
          size="small"
          className="text-muted"
          text={
            item.replacedAt
              ? `Reemplazada el ${formatLimaDateTime(item.replacedAt)}`
              : `Subida el ${formatLimaDateTime(item.createdAt)}`
          }
        />
        <UsageList usages={item.usages} />
        {countdown && (
          <Paragraph
            size="small"
            className={countdown.soon ? "font-semibold text-warning-light" : "text-muted"}
            text={`${countdown.label} si nadie la usa.`}
          />
        )}

        {mode === "replace" && (
          <div className="space-y-2">
            <LocalImageInput
              file={null}
              disabled={disabled || busy}
              onSelect={async (file) => {
                if (await onReplace(item, file)) setMode("idle");
              }}
              onError={onError}
            />
            {inUse && (
              <Paragraph
                size="small"
                className="text-blue-light"
                text="La foto nueva aparecerá al instante en todos los lugares de arriba, también en el sitio público si ya está publicada."
              />
            )}
          </div>
        )}


        <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled || busy}
            aria-expanded={mode === "replace"}
            onClick={() => setMode(mode === "replace" ? "idle" : "replace")}
          >
            <FiRefreshCw aria-hidden="true" />
            {mode === "replace" ? "Cancelar reemplazo" : "Reemplazar"}
          </Button>
          {!inUse && (
            <Button
              variant="outline"
              size="sm"
              disabled={disabled || busy}
              onClick={async () => {
                const accepted = await confirm({
                  tone: "danger",
                  title: "¿Eliminar esta imagen?",
                  message:
                    "Se borrará del servidor para siempre. No está en uso en ninguna página, pero no se podrá recuperar.",
                  confirmText: "Eliminar definitivamente",
                });
                if (accepted) onRemove(item);
              }}
            >
              <FiTrash2 aria-hidden="true" />
              Eliminar
            </Button>
          )}
        </div>
        {inUse && (
          <Paragraph
            size="small"
            className="-mt-1 text-muted"
            text="Para borrarla, quítala antes de donde aparece (también cuenta el historial de Contenido) o reemplázala."
          />
        )}
      </div>
    </article>
  );
}
