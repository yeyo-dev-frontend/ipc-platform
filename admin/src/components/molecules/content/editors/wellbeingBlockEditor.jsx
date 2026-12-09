import { SectionChanges } from "../sectionChanges";
import { Fragment } from "react";
import {
  fieldErrorFor,
  WELLBEING_ICON_OPTIONS,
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

export function WellbeingBlockEditor({
  data,
  onChange,
  fieldErrors,
  disabled,
}) {
  const itemsChanges = useListChanges("items", data.items, onChange);
  const [itemsListRef, revealItems] = useListReveal();
  const updateItem = (index, key, value) => {
    onChange((current) => ({
      ...current,
      items: current.items.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const addItem = () => {
    if (data.items.length >= 9) return;
    onChange((current) => ({
      ...current,
      items: [
        ...current.items,
        { title: "", description: "", iconKey: "heart" },
      ],
    }));
  };

  const removeItem = (index) => {
    if (data.items.length <= 1) return;
    onChange((current) => ({
      ...current,
      items: current.items.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["title", "intro"]} label="Textos de introducción" />
      <div className="grid grid-cols-1 gap-4">
        <Field
          label="Título de la sección"
          value={data.title}
          onChange={(event) =>
            onChange((current) => ({ ...current, title: event.target.value }))
          }
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "title")}
        />
        <TextareaField
          label="Descripción introductoria"
          rows={3}
          value={data.intro}
          onChange={(event) =>
            onChange((current) => ({ ...current, intro: event.target.value }))
          }
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "intro")}
        />
      </div>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Pilares de bienestar (1 a 9)" />
            <SectionChanges fields={["items"]} />
          </div>
          <AddItemButton
            label="Añadir pilar"
            count={data.items.length}
            max={9}
            disabled={disabled}
            reveal={revealItems}
            onAdd={addItem}
          />
        </div>

        <div ref={itemsListRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.items.map((item, index) => (
            <Fragment key={itemKey(item, index)}>
            <RemovedItems changes={itemsChanges} at={index} itemLabel="Pilar" full={data.items.length >= 9} disabled={disabled} />
            <div
              {...itemsChanges.itemProps(index)}
              className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-3.5"
            >
              <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
              <div className="flex items-center justify-between gap-2">
                <Title level="h5" text={`Pilar ${index + 1}`} />
                <RemoveButton
                  label={`Quitar pilar ${index + 1}`}
                  disabled={disabled || data.items.length <= 1}
                  onClick={() => removeItem(index)}
                />
              </div>
              <Field
                label="Título"
                value={item.title}
                onChange={(event) =>
                  updateItem(index, "title", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `items.${index}.title`,
                )}
              />
              <SelectField
                label="Ícono"
                options={WELLBEING_ICON_OPTIONS}
                value={item.iconKey}
                onChange={(event) =>
                  updateItem(index, "iconKey", event.target.value)
                }
                disabled={disabled}
              />
              <TextareaField
                label="Descripción"
                rows={2}
                value={item.description}
                onChange={(event) =>
                  updateItem(index, "description", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `items.${index}.description`,
                )}
              />
            </div>
            </Fragment>
          ))}
          <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Pilar" full={data.items.length >= 9} disabled={disabled} />
        </div>
      </section>
    </div>
  );
}
