import { FiRotateCcw } from "react-icons/fi";
import { useDraftSections } from "../../../context/draftSectionsContext";
import { useFeedback } from "../../../context/feedbackContext";
import { restoreSection, sectionHasChanges } from "../../../helpers/sectionChanges";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";

// Marca «Cambios sin publicar» en una sección y permite volver solo esa
// sección a lo que muestra la web. No aparece si la sección no cambió.
export function SectionChanges({ fields, label, className = "" }) {
  const sections = useDraftSections();
  const { confirm } = useFeedback();
  if (!sections || !sectionHasChanges(sections.data, sections.live, fields)) {
    return null;
  }

  async function discard() {
    const accepted = await confirm({
      tone: "danger",
      title: label
        ? `¿Descartar los cambios de «${label}»?`
        : "¿Descartar los cambios de esta sección?",
      message:
        "Esta sección vuelve a lo que muestra la web. El resto de tus cambios se mantiene. Recuerda guardar el borrador después.",
      confirmText: "Descartar esta sección",
      cancelText: "Mantener cambios",
    });
    if (accepted) {
      sections.onChange((current) => ({
        ...current,
        ...restoreSection(sections.live, fields),
      }));
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <Badge
        variant="warning"
        text={label ? `${label}: cambios sin publicar` : "Cambios sin publicar"}
      />
      <Button
        type="button"
        variant="link"
        size="sm"
        disabled={sections.disabled}
        onClick={discard}
        className="min-h-8 py-0.5 text-xs"
      >
        <FiRotateCcw aria-hidden="true" />
        Descartar
      </Button>
    </div>
  );
}
