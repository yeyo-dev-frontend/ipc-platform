import { ItemCardHeader } from "../../../molecules/itemCardHeader";
import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Title } from "../../../atoms/titles";
import { Field } from "../../../molecules/field";
import { TextareaField } from "../../../molecules/textareaField";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../../molecules/addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../../../molecules/content/itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../../molecules/removeButton";
import { SectionChanges } from "../../../molecules/content/sectionChanges";

export function ProcessBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const shiftsChanges = useListChanges("shifts", data.shifts, onChange);
  const stepsChanges = useListChanges("steps", data.steps, onChange);
  const requirementsChanges = useListChanges("requirements", data.requirements, onChange);
  const [requirementsListRef, revealRequirements] = useListReveal();
  const [stepsListRef, revealSteps] = useListReveal();
  const [shiftsListRef, revealShifts] = useListReveal();
  const updateList = (key, index, value) => {
    onChange((current) => ({
      ...current,
      [key]: current[key].map((item, i) => (i === index ? value : item)),
    }));
  };

  const addListItem = (key, max, initial) => {
    if (data[key].length >= max) return;
    onChange((current) => ({ ...current, [key]: [...current[key], initial] }));
  };

  const removeListItem = (key, index) => {
    if (data[key].length <= 1) return;
    onChange((current) => ({
      ...current,
      [key]: current[key].filter((_, i) => i !== index),
    }));
  };

  const updateStep = (index, field, value) => {
    onChange((current) => ({
      ...current,
      steps: current.steps.map((step, i) =>
        i === index ? { ...step, [field]: value } : step,
      ),
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <section ref={requirementsListRef} className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Requisitos para postular (1 a 10)" />
            <SectionChanges fields={["requirements"]} />
          </div>
          <AddItemButton
            label="Añadir requisito"
            count={data.requirements.length}
            max={10}
            disabled={disabled}
            reveal={revealRequirements}
            onAdd={() => addListItem("requirements", 10, "")}
          />
        </div>
        {data.requirements.map((item, index) => (
          <Fragment key={itemKey(item, index)}>
          <RemovedItems changes={requirementsChanges} at={index} itemLabel="Requisito" full={data.requirements.length >= 10} disabled={disabled} compact />
          <div
            {...requirementsChanges.itemProps(index)}
              data-compact
            className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto]"
          >
            <ItemChangeBadge changes={requirementsChanges} index={index} disabled={disabled} compact />
            <Field
              label={`Requisito ${index + 1}`}
              value={item}
              onChange={(event) =>
                updateList("requirements", index, event.target.value)
              }
              disabled={disabled}
              errorMessage={fieldErrorFor(
                fieldErrors,
                `requirements.${index}`,
              )}
            />
            <RemoveButton
                  label={`Quitar requisito ${index + 1}`}
                  disabled={disabled || data.requirements.length <= 1}
                  onClick={() => removeListItem("requirements", index)}
                />
          </div>
          </Fragment>
        ))}
        <RemovedItems changes={requirementsChanges} at={data.requirements.length} itemLabel="Requisito" full={data.requirements.length >= 10} disabled={disabled} compact />
      </section>

      <section ref={stepsListRef} className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Pasos del proceso (1 a 6)" />
            <SectionChanges fields={["steps"]} />
          </div>
          <AddItemButton
            label="Añadir paso"
            count={data.steps.length}
            max={6}
            disabled={disabled}
            reveal={revealSteps}
            onAdd={() =>
              addListItem("steps", 6, { title: "", description: "" })}
          />
        </div>
        {data.steps.map((step, index) => (
          <Fragment key={itemKey(step, index)}>
          <RemovedItems changes={stepsChanges} at={index} itemLabel="Paso" full={data.steps.length >= 6} disabled={disabled} />
          <div
            {...stepsChanges.itemProps(index)}
            className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-3"
          >
            <ItemChangeBadge changes={stepsChanges} index={index} disabled={disabled} />
            <ItemCardHeader
                label="Paso"
                index={index}
                name={step.title}
                disabled={disabled || data.steps.length <= 1}
                onRemove={() => removeListItem("steps", index)}
              />
            <Field
              label="Título del paso"
              value={step.title}
              onChange={(event) =>
                updateStep(index, "title", event.target.value)
              }
              disabled={disabled}
              errorMessage={fieldErrorFor(fieldErrors, `steps.${index}.title`)}
            />
            <TextareaField
              label="Descripción"
              rows={2}
              value={step.description}
              onChange={(event) =>
                updateStep(index, "description", event.target.value)
              }
              disabled={disabled}
              errorMessage={fieldErrorFor(
                fieldErrors,
                `steps.${index}.description`,
              )}
            />
          </div>
          </Fragment>
        ))}
        <RemovedItems changes={stepsChanges} at={data.steps.length} itemLabel="Paso" full={data.steps.length >= 6} disabled={disabled} />
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Title level="h4" text="Modalidad y turnos" />
          <SectionChanges fields={["modality", "modalityDescription", "shifts"]} />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="Modalidad"
            value={data.modality}
            onChange={(event) =>
              onChange((current) => ({
                ...current,
                modality: event.target.value,
              }))
            }
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "modality")}
          />
          <Field
            label="Descripción de la modalidad"
            value={data.modalityDescription}
            onChange={(event) =>
              onChange((current) => ({
                ...current,
                modalityDescription: event.target.value,
              }))
            }
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "modalityDescription")}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Title level="h5" text="Turnos disponibles (1 a 4)" />
          <AddItemButton
            label="Añadir turno"
            count={data.shifts.length}
            max={4}
            disabled={disabled}
            reveal={revealShifts}
            onAdd={() => addListItem("shifts", 4, "")}
          />
        </div>
        <div ref={shiftsListRef} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {data.shifts.map((shift, index) => (
            <Fragment key={itemKey(shift, index)}>
            <RemovedItems changes={shiftsChanges} at={index} itemLabel="Turno" full={data.shifts.length >= 4} disabled={disabled} compact />
            <div
              {...shiftsChanges.itemProps(index)}
              data-compact
              className="grid items-end gap-2 grid-cols-[1fr_auto]"
            >
              <ItemChangeBadge changes={shiftsChanges} index={index} disabled={disabled} compact />
              <Field
                label={`Turno ${index + 1}`}
                value={shift}
                onChange={(event) =>
                  updateList("shifts", index, event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(fieldErrors, `shifts.${index}`)}
              />
              <RemoveButton
                  label={`Quitar turno ${index + 1}`}
                  disabled={disabled || data.shifts.length <= 1}
                  onClick={() => removeListItem("shifts", index)}
                />
            </div>
            </Fragment>
          ))}
          <RemovedItems changes={shiftsChanges} at={data.shifts.length} itemLabel="Turno" full={data.shifts.length >= 4} disabled={disabled} compact />
        </div>
      </section>
    </div>
  );
}
