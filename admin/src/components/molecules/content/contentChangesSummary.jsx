import { Paragraph } from "../../atoms/paragraph";
import { FiGitCommit } from "react-icons/fi";
import { countChanges, summarizeChanges } from "../../../helpers/contentChanges";

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

// Lista breve de lo que cambiará en la web al publicar el borrador actual.
export function ContentChangesSummary({ live, draft }) {
  if (!live) return null;
  const summary = summarizeChanges(live, draft);
  if (countChanges(summary) === 0) return null;

  const parts = [
    summary.added && plural(summary.added, "elemento nuevo", "elementos nuevos"),
    summary.modified &&
      plural(summary.modified, "elemento modificado", "elementos modificados"),
    summary.removed &&
      plural(summary.removed, "elemento que se eliminará", "elementos que se eliminarán"),
    summary.moved &&
      plural(summary.moved, "elemento cambiado de posición", "elementos cambiados de posición"),
    summary.fields &&
      plural(summary.fields, "texto general modificado", "textos generales modificados"),
  ].filter(Boolean);

  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-line bg-soft/60 px-3.5 py-2.5 font-poppins text-sm"
    >
      <FiGitCommit aria-hidden="true" className="mt-0.5 shrink-0 text-base text-blue-light" />
      <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="min-w-0 text-ink/85">
        <span className="font-semibold text-ink">Diferencias con la web: </span>
        {parts.join(" · ")}. Cada elemento lleva su etiqueta abajo.
      </Paragraph>
    </div>
  );
}
