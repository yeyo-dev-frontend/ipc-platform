import { SectionChanges } from "../sectionChanges";
import { Fragment } from "react";
import {
  fieldErrorFor,
  TIMELINE_ICON_OPTIONS,
} from "../../../../helpers/contentMeta";
import { Title } from "../../../atoms/titles";
import { Field } from "../../field";
import { SelectField } from "../../selectField";
import { TextareaField } from "../../textareaField";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../removeButton";

export function TimelineBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const milestonesChanges = useListChanges("milestones", data.milestones, onChange);
  const [milestonesListRef, revealMilestones] = useListReveal();
  const updateMilestone = (index, key, value) => {
    onChange((current) => ({
      ...current,
      milestones: current.milestones.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const addMilestone = () => {
    if (data.milestones.length >= 6) return;
    onChange((current) => ({
      ...current,
      milestones: [
        ...current.milestones,
        { title: "", text: "", iconKey: "landmark" },
      ],
    }));
  };

  const removeMilestone = (index) => {
    if (data.milestones.length <= 1) return;
    onChange((current) => ({
      ...current,
      milestones: current.milestones.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["intro"]} label="Texto de introducción" />
      <TextareaField
        label="Introducción de Nuestro inicio"
        rows={3}
        value={data.intro}
        onChange={(event) =>
          onChange((current) => ({ ...current, intro: event.target.value }))
        }
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, "intro")}
      />

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Hitos de la línea de tiempo (1 a 6)" />
            <SectionChanges fields={["milestones"]} />
          </div>
          <AddItemButton
            label="Añadir hito"
            count={data.milestones.length}
            max={6}
            disabled={disabled}
            reveal={revealMilestones}
            onAdd={addMilestone}
          />
        </div>

        <div ref={milestonesListRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.milestones.map((item, index) => (
            <Fragment key={itemKey(item, index)}>
            <RemovedItems changes={milestonesChanges} at={index} itemLabel="Hito" full={data.milestones.length >= 6} disabled={disabled} />
            <div
              {...milestonesChanges.itemProps(index)}
              className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-3.5"
            >
              <ItemChangeBadge changes={milestonesChanges} index={index} disabled={disabled} />
              <div className="flex items-center justify-between gap-2">
                <Title
                  level="h5"
                  text={`Hito ${String(index + 1).padStart(2, "0")}`}
                />
                <RemoveButton
                  label={`Quitar hito ${index + 1}`}
                  disabled={disabled || data.milestones.length <= 1}
                  onClick={() => removeMilestone(index)}
                />
              </div>
              <Field
                label="Título"
                value={item.title}
                onChange={(event) =>
                  updateMilestone(index, "title", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `milestones.${index}.title`,
                )}
              />
              <SelectField
                label="Ícono"
                options={TIMELINE_ICON_OPTIONS}
                value={item.iconKey}
                onChange={(event) =>
                  updateMilestone(index, "iconKey", event.target.value)
                }
                disabled={disabled}
              />
              <TextareaField
                label="Relato breve"
                rows={2}
                value={item.text}
                onChange={(event) =>
                  updateMilestone(index, "text", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `milestones.${index}.text`,
                )}
              />
            </div>
            </Fragment>
          ))}
          <RemovedItems changes={milestonesChanges} at={data.milestones.length} itemLabel="Hito" full={data.milestones.length >= 6} disabled={disabled} />
        </div>
      </section>
    </div>
  );
}
