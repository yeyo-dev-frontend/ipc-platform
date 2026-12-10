import { FiEye, FiUploadCloud } from "react-icons/fi";
import { useFeedback } from "../../../context/feedbackContext";
import { formatFileSize } from "../../../helpers/imageValidation";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";

// Nueva versión subida sobre un PDF publicado: la web sigue con el actual hasta publicarla.
export function PendingVersionNotice({
  doc,
  busy,
  onPreview,
  onPublish,
  onDiscard,
}) {
  const { confirm } = useFeedback();
  return (
    <div className="space-y-2.5 rounded-lg border border-warning/40 bg-warning/8 p-3 font-poppins text-xs">
      <div className="flex items-center gap-2 font-semibold text-warning-soft">
        <FiUploadCloud aria-hidden="true" className="shrink-0" />
        <span className="truncate">Nueva versión: {doc.pendingFileName}</span>
        <span className="shrink-0 font-normal text-muted">
          ({formatFileSize(doc.pendingSizeBytes)})
        </span>
      </div>
      <Paragraph
        variant="inherit"
        size="inherit"
        align="inherit"
        weight="inherit"
        className="text-ink/80"
      >
        La web sigue mostrando el PDF actual hasta que publiques esta versión.
      </Paragraph>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => onPreview(doc, { pending: true })}
        >
          <FiEye aria-hidden="true" />
          Ver nueva versión
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={busy}
          onClick={async () => {
            const accepted = await confirm({
              title: `¿Publicar la nueva versión de «${doc.title}»?`,
              message: `«${doc.pendingFileName}» sustituirá en la web a «${doc.fileName}». El enlace público sigue siendo el mismo; el PDF anterior se borra del servidor.`,
              confirmText: "Publicar nueva versión",
              secondaryText: "Ver nueva versión",
            });
            if (accepted === true) onPublish(doc);
            else if (accepted === "secondary")
              onPreview(doc, { pending: true });
          }}
        >
          Publicar nueva versión
        </Button>
        <Button
          type="button"
          variant="link"
          size="sm"
          disabled={busy}
          onClick={async () => {
            const accepted = await confirm({
              tone: "danger",
              title: "¿Descartar la nueva versión?",
              message: `Se borrará «${doc.pendingFileName}». La web seguirá mostrando el PDF actual.`,
              confirmText: "Descartar nueva versión",
            });
            if (accepted) onDiscard(doc);
          }}
        >
          Descartar
        </Button>
      </div>
    </div>
  );
}
