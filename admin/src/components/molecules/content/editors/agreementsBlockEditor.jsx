import { SectionChanges } from "../sectionChanges";
import { Fragment } from "react";
import {
  AGREEMENT_ICON_OPTIONS,
  fieldErrorFor,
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

export function AgreementsBlockEditor({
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
    if (data.items.length >= 12) return;
    onChange((current) => ({
      ...current,
      items: [
        ...current.items,
        { title: "", description: "", iconKey: "buildings" },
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
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Title level="h4" text="Convenios e instituciones aliadas (1 a 12)" />
          <SectionChanges fields={["items"]} />
        </div>
        <AddItemButton
          label="Añadir convenio"
          count={data.items.length}
          max={12}
          disabled={disabled}
          reveal={revealItems}
          onAdd={addItem}
        />
      </div>

      <div ref={itemsListRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {data.items.map((item, index) => (
          <Fragment key={itemKey(item, index)}>
          <RemovedItems changes={itemsChanges} at={index} itemLabel="Convenio" full={data.items.length >= 12} disabled={disabled} />
          <section
            {...itemsChanges.itemProps(index)}
            className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
            <div className="flex items-center justify-between gap-2">
              <Title level="h5" text={`Convenio ${index + 1}`} />
              <RemoveButton
                  label={`Quitar convenio ${index + 1}`}
                  disabled={disabled || data.items.length <= 1}
                  onClick={() => removeItem(index)}
                />
            </div>
            <Field
              label="Institución aliada"
              value={item.title}
              onChange={(event) =>
                updateItem(index, "title", event.target.value)
              }
              disabled={disabled}
              errorMessage={fieldErrorFor(fieldErrors, `items.${index}.title`)}
            />
            <SelectField
              label="Ícono representativo"
              options={AGREEMENT_ICON_OPTIONS}
              value={item.iconKey}
              onChange={(event) =>
                updateItem(index, "iconKey", event.target.value)
              }
              disabled={disabled}
            />
            <TextareaField
              label="Descripción breve"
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
          </section>
          </Fragment>
        ))}
        <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Convenio" full={data.items.length >= 12} disabled={disabled} />
      </div>
    </div>
  );
}
