import { FiPlus } from "react-icons/fi";
import { Button } from "../../atoms/button";
import { Title } from "../../atoms/titles";
import { AddItemButton } from "../addItemButton";
import { SectionChanges } from "../content/sectionChanges";

// Bloque del editor de carreras: título, botón «Añadir» opcional y contenido.
export function EditorSection({
  title,
  addLabel,
  onAdd,
  addDisabled = false,
  // Con count y maxItems muestra «N de máx.»; reveal (useListReveal) resalta el nuevo.
  count,
  maxItems,
  reveal,
  // Campos del borrador que cubre la sección: marca sus cambios sin publicar.
  fields,
  children,
}) {
  return (
    <section className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Title level="h4" text={title} />
          {fields && <SectionChanges fields={fields} />}
        </div>
        {onAdd && maxItems !== undefined && (
          <AddItemButton
            label={addLabel}
            count={count}
            max={maxItems}
            disabled={addDisabled}
            reveal={reveal}
            onAdd={onAdd}
          />
        )}
        {onAdd && maxItems === undefined && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={addDisabled}
            onClick={onAdd}
          >
            <FiPlus aria-hidden="true" />
            {addLabel}
          </Button>
        )}
      </div>
      {children}
    </section>
  );
}
