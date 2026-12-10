import { FiCornerUpLeft, FiSave, FiUploadCloud } from "react-icons/fi";
import { Button } from "../atoms/button";

// Barra de guardar y publicar pegada al borde inferior mientras se edita un
// formulario largo: las acciones y el estado siempre a la vista.
export function StickyActionBar({
  dirty,
  busy,
  busyLabel = "Guardando…",
  statusText,
  canSave,
  onUndo,
  onSave,
  onPublish,
}) {
  return (
    <div className="sticky bottom-0 z-30 -mx-4 -mb-4 border-t border-line bg-card/95 px-4 py-3 backdrop-blur-md sm:-mx-5 sm:-mb-5 sm:rounded-b-xl sm:px-5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p
          aria-live="polite"
          className={`flex min-w-0 items-center gap-2 font-poppins text-sm ${
            dirty ? "font-semibold text-warning-light" : "text-muted"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${dirty ? "bg-warning" : "bg-muted/60"}`}
          />
          <span className="truncate">{busy ? busyLabel : statusText}</span>
        </p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
          {dirty && (
            <Button
              variant="link"
              size="sm"
              disabled={busy}
              onClick={onUndo}
              className="col-span-2 justify-self-start sm:col-span-1"
            >
              <FiCornerUpLeft aria-hidden="true" />
              Deshacer cambios
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || !canSave}
            onClick={onSave}
          >
            <FiSave aria-hidden="true" />
            Guardar borrador
          </Button>
          <Button variant="primary" size="sm" disabled={busy} onClick={onPublish}>
            <FiUploadCloud aria-hidden="true" />
            Publicar en la web
          </Button>
        </div>
      </div>
    </div>
  );
}
