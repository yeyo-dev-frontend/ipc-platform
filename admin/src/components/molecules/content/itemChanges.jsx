import { Paragraph } from "../../atoms/paragraph";
import { FiCornerUpLeft, FiRotateCcw } from "react-icons/fi";
import { twMerge } from "tailwind-merge";
import { describeItem } from "../../../helpers/contentChanges";

const BADGES = {
  new: {
    text: "Nuevo",
    hint: "Todavía no está en la web: aparecerá al publicar.",
    tone: "border-blue-light/45 bg-info-soft text-blue-light",
  },
  modified: {
    text: "Modificado",
    hint: "La web muestra otra versión de este elemento hasta que publiques.",
    tone: "border-warning/45 bg-warning-tint text-warning-light",
  },
  moved: {
    text: "Cambió de posición",
    hint: "El contenido es el mismo que en la web; solo cambia el orden.",
    tone: "border-line bg-soft text-muted",
  },
};


// Etiqueta de estado de un elemento: flota sobre el borde de la tarjeta o, en
// filas de un solo campo («compact»), en la esquina de la fila de la etiqueta.
export function ItemChangeBadge({ changes, index, compact = false, disabled }) {
  const status = changes.statusAt(index);
  const meta = BADGES[status];
  if (!meta) return null;

  return (
    <span
      title={meta.hint}
      className={twMerge(
        "inline-flex w-fit items-center gap-1.5 rounded-md border px-2 py-0.5 font-poppins text-xs font-semibold",
        compact ? "absolute top-0 right-0 z-10" : "absolute -top-3 left-3 z-10",
        meta.tone,
      )}
    >
      {meta.text}
      <span className="sr-only">. {meta.hint}</span>
      {status === "modified" && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => changes.revert(index)}
          className="inline-flex cursor-pointer items-center gap-1 border-l border-current/30 pl-1.5 font-semibold underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
        >
          <FiCornerUpLeft aria-hidden="true" />
          Deshacer
        </button>
      )}
    </span>
  );
}

// Elementos que están en la web pero no en el borrador, mostrados donde
// estaban: se quitarán al publicar salvo que se restauren.
export function RemovedItems({
  changes,
  at,
  itemLabel = "Elemento",
  full = false,
  disabled,
  compact = false,
}) {
  const entries = changes.removedAt(at);
  if (!entries.length) return null;

  return entries.map((entry) => (
    <div
      key={`removed-${entry.baseIndex}`}
      className={twMerge(
        "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-danger-light/50 bg-danger/6 font-poppins text-sm",
        compact ? "px-3 py-2" : "min-h-24 p-3.5",
      )}
    >
      <div className="min-w-0 space-y-1">
        <span className="inline-flex w-fit items-center rounded-md border border-danger-light/40 bg-danger/12 px-2 py-0.5 text-xs font-semibold text-danger-soft">
          Se eliminará al publicar
        </span>
        <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="truncate text-muted line-through decoration-danger-light/60">
          {itemLabel}: {describeItem(entry.item)}
        </Paragraph>
      </div>
      <button
        type="button"
        disabled={disabled || full}
        title={full ? "La lista está llena: quita otro elemento para restaurar este." : undefined}
        onClick={() => changes.restore(entry)}
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line bg-soft px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:border-blue-light/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-55"
      >
        <FiRotateCcw aria-hidden="true" />
        Restaurar
      </button>
    </div>
  ));
}
