import { FiCheckCircle, FiEdit3, FiFileText, FiGlobe } from "react-icons/fi";
import { twMerge } from "tailwind-merge";
import { formatLimaDateTime } from "../../../helpers/eventDates";

const tones = {
  pending: "border-warning/30 bg-warning/10 text-warning-soft",
  draft: "border-blue-light/30 bg-blue/12 text-blue-light",
  live: "border-success-light/25 bg-success/10 text-success-pale",
  base: "border-line bg-soft text-muted",
};

function describe(block, dirty) {
  if (dirty) {
    return {
      tone: "pending",
      Icon: FiEdit3,
      title: "Cambios sin guardar",
      text: "Guarda el borrador para no perderlos o publícalos directamente.",
    };
  }
  if (block.hasDraftChanges) {
    const savedAt = block.updatedAt
      ? ` el ${formatLimaDateTime(block.updatedAt)}`
      : "";
    const author = block.updatedByName ? ` por ${block.updatedByName}` : "";
    return {
      tone: "draft",
      Icon: FiFileText,
      title: `Borrador guardado${savedAt}${author}`,
      text: block.isPublished
        ? "La web sigue mostrando la versión publicada hasta que pulses «Publicar en la web»."
        : "La web sigue mostrando el texto original del sitio hasta que pulses «Publicar en la web».",
    };
  }
  if (block.isPublished) {
    return {
      tone: "live",
      Icon: FiGlobe,
      title: "Al día con la web",
      text: "Lo que ves aquí es lo que muestra la web.",
    };
  }
  return {
    tone: "base",
    Icon: FiCheckCircle,
    title: "Texto original del sitio",
    text: "La web muestra los textos originales del sitio. Edita y guarda para crear un borrador.",
  };
}

export function ContentSaveStatus({ block, dirty, className = "" }) {
  const { tone, Icon, title, text } = describe(block, dirty);

  return (
    <div
      className={twMerge(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 font-poppins text-sm",
        tones[tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-base" />
      <div className="min-w-0">
        <span className="font-semibold">
          {title.endsWith(".") ? title : `${title}.`}
        </span>{" "}
        <span className="text-ink/75">{text}</span>
      </div>
    </div>
  );
}
