import { SectionChanges } from "../sectionChanges";
import { Fragment } from "react";
import {
  ALUMNI_STAT_ICON_OPTIONS,
  fieldErrorFor,
} from "../../../../helpers/contentMeta";
import { Title } from "../../../atoms/titles";
import { Field } from "../../field";
import { SelectField } from "../../selectField";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../removeButton";

export function AlumniStatsBlockEditor({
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
    if (data.items.length >= 6) return;
    onChange((current) => ({
      ...current,
      items: [...current.items, { number: "", label: "", iconKey: "graduation" }],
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
          <Title level="h4" text="Indicadores de egresados (1 a 6)" />
          <SectionChanges fields={["items"]} />
        </div>
        <AddItemButton
          label="Añadir indicador"
          count={data.items.length}
          max={6}
          disabled={disabled}
          reveal={revealItems}
          onAdd={addItem}
        />
      </div>

      <div ref={itemsListRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {data.items.map((item, index) => (
          <Fragment key={itemKey(item, index)}>
          <RemovedItems changes={itemsChanges} at={index} itemLabel="Indicador" full={data.items.length >= 6} disabled={disabled} />
          <section
            {...itemsChanges.itemProps(index)}
            className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
            <div className="flex items-center justify-between gap-2">
              <Title level="h5" text={`Indicador ${index + 1}`} />
              <RemoveButton
                  label={`Quitar indicador ${index + 1}`}
                  disabled={disabled || data.items.length <= 1}
                  onClick={() => removeItem(index)}
                />
            </div>
            <Field
              label="Cifra destacada (ej. 96% o 150+)"
              value={item.number}
              onChange={(event) =>
                updateItem(index, "number", event.target.value)
              }
              disabled={disabled}
              errorMessage={fieldErrorFor(fieldErrors, `items.${index}.number`)}
            />
            <Field
              label="Etiqueta visible"
              value={item.label}
              onChange={(event) =>
                updateItem(index, "label", event.target.value)
              }
              disabled={disabled}
              errorMessage={fieldErrorFor(fieldErrors, `items.${index}.label`)}
            />
            <SelectField
              label="Ícono"
              options={ALUMNI_STAT_ICON_OPTIONS}
              value={item.iconKey}
              onChange={(event) =>
                updateItem(index, "iconKey", event.target.value)
              }
              disabled={disabled}
            />
          </section>
          </Fragment>
        ))}
        <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Indicador" full={data.items.length >= 6} disabled={disabled} />
      </div>
    </div>
  );
}
