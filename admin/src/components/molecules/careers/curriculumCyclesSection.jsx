import { fieldErrorFor } from "../../../helpers/contentMeta";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { Field } from "../field";
import { useListReveal } from "../../../hooks/useListReveal";
import { EditorSection } from "./editorSection";
import { RemoveButton } from "../removeButton";
import { StringListEditor } from "./stringListEditor";
import { itemKey } from "../../../helpers/itemKeys";

const MAX_CYCLES = 8;
const MAX_COURSES = 12;

// Malla curricular: ciclos con su lista de cursos (1 a 12 por ciclo).
export function CurriculumCyclesSection({
  cycles,
  fieldErrors,
  disabled,
  onChange,
}) {
  const [listRef, reveal] = useListReveal();
  const updateCycle = (index, patch) =>
    onChange(
      cycles.map((cycle, i) => (i === index ? { ...cycle, ...patch } : cycle)),
    );
  const add = () =>
    cycles.length < MAX_CYCLES &&
    onChange([...cycles, { title: `CICLO ${cycles.length + 1}`, courses: [""] }]);
  const remove = (index) => onChange(cycles.filter((_, i) => i !== index));

  return (
    <EditorSection
      fields={["curriculumCycles"]}
      title="Ciclos académicos y cursos (opcional, 0 a 8)"
      addLabel="Añadir ciclo"
      onAdd={add}
      addDisabled={disabled}
      count={cycles.length}
      maxItems={MAX_CYCLES}
      reveal={reveal}
    >
      {cycles.length > 0 && (
        <Paragraph
          size="sm"
          text="En un curso, pulsa Enter para añadir el siguiente; Retroceso en un curso vacío lo quita."
        />
      )}
      <div ref={listRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {cycles.map((cycle, index) => {
          const courses = cycle.courses?.length ? cycle.courses : [""];
          return (
            <div
              key={itemKey(cycle, index)}
              className="grid grid-cols-1 content-start gap-3 rounded-lg border border-line bg-card p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <Title level="h5" text={cycle.title || `Ciclo ${index + 1}`} />
                <RemoveButton
                  label={`Quitar ciclo ${index + 1}`}
                  disabled={disabled}
                  onClick={() => remove(index)}
                />
              </div>
              <Field
                label="Nombre del ciclo"
                value={cycle.title}
                disabled={disabled}
                onChange={(event) =>
                  updateCycle(index, { title: event.target.value })
                }
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `curriculumCycles.${index}.title`,
                )}
              />
              <StringListEditor
                itemLabel="Curso"
                items={courses}
                minItems={1}
                maxItems={MAX_COURSES}
                fieldPrefix={`curriculumCycles.${index}.courses`}
                fieldErrors={fieldErrors}
                disabled={disabled}
                onChange={(next) => updateCycle(index, { courses: next })}
              />
              <Paragraph
                size="sm"
                text={`${courses.filter((c) => c.trim()).length} de ${MAX_COURSES} cursos`}
              />
              {fieldErrorFor(fieldErrors, `curriculumCycles.${index}.courses`) && (
                <Paragraph
                  size="sm"
                  variant="danger"
                  text={fieldErrorFor(
                    fieldErrors,
                    `curriculumCycles.${index}.courses`,
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </EditorSection>
  );
}
