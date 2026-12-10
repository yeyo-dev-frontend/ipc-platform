import { itemHeading } from "../../../../helpers/itemHeading";
import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { moveItem, removeItemAt, updateItemAt } from "../../../../helpers/listItems";
import { Paragraph } from "../../../atoms/paragraph";
import { Title } from "../../../atoms/titles";
import { Field } from "../../../molecules/field";
import { TextareaField } from "../../../molecules/textareaField";
import { EditableItemHeader } from "../../../molecules/content/editors/editableItemHeader";
import { PhotoSlotField } from "./photoSlotField";
import { IMAGE_FRAMES } from "../../../../helpers/imageFrames";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../../molecules/addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../../../molecules/content/itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { SectionChanges } from "../../../molecules/content/sectionChanges";

const MIN_ITEMS = 3;
const MAX_ITEMS = 12;

export function ActivitiesBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const itemsChanges = useListChanges("items", data.items, onChange);
  const [itemsListRef, revealItems] = useListReveal();
  const setItems = (update) =>
    onChange((current) => ({ ...current, items: update(current.items) }));

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["title"]} label="Textos de introducción" />
      <Field
        label="Título de la sección"
        value={data.title}
        maxLength={120}
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, "title")}
        onChange={(event) =>
          onChange((current) => ({ ...current, title: event.target.value }))
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text={`Actividades (${MIN_ITEMS} a ${MAX_ITEMS})`} />
            <SectionChanges fields={["items"]} />
          </div>
          <Paragraph
            size="sm"
            text="Cada tarjeta del carrusel lleva una foto, un título y una descripción breve. En escritorio se ven 3 a la vez."
          />
        </div>
        <AddItemButton
          label="Añadir actividad"
          count={data.items.length}
          max={MAX_ITEMS}
          disabled={disabled}
          reveal={revealItems}
          onAdd={() =>
            setItems((items) => [
              ...items,
              { title: "", description: "", imageUrl: "", preset: "", alt: "" },
            ])}
        />
      </div>

      <div ref={itemsListRef} className="grid grid-cols-1 gap-4">
        {data.items.map((item, index) => (
          <Fragment key={itemKey(item, index)}>
          <RemovedItems changes={itemsChanges} at={index} itemLabel="Actividad" full={data.items.length >= MAX_ITEMS} disabled={disabled} />
          <section
            {...itemsChanges.itemProps(index)}
            className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
            <EditableItemHeader
              title={itemHeading("Actividad", index, item.title)}
              index={index}
              total={data.items.length}
              min={MIN_ITEMS}
              disabled={disabled}
              onMove={(from, to) => setItems((items) => moveItem(items, from, to))}
              onRemove={(i) => setItems((items) => removeItemAt(items, i))}
            />
            <PhotoSlotField
              framePreset={IMAGE_FRAMES.activity}
              item={item}
              label="Foto de la actividad"
              errorPath={`items.${index}`}
              fieldErrors={fieldErrors}
              disabled={disabled}
              onChange={(patch) => setItems((items) => updateItemAt(items, index, patch))}
            />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <Field
                label="Título"
                data-first-field
                value={item.title}
                maxLength={80}
                disabled={disabled}
                errorMessage={fieldErrorFor(fieldErrors, `items.${index}.title`)}
                onChange={(event) =>
                  setItems((items) =>
                    updateItemAt(items, index, { title: event.target.value }),
                  )
                }
              />
              <TextareaField
                label="Descripción"
                rows={2}
                maxLength={300}
                showCount
                value={item.description}
                disabled={disabled}
                errorMessage={fieldErrorFor(fieldErrors, `items.${index}.description`)}
                onChange={(event) =>
                  setItems((items) =>
                    updateItemAt(items, index, { description: event.target.value }),
                  )
                }
              />
            </div>
          </section>
          </Fragment>
        ))}
        <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Actividad" full={data.items.length >= MAX_ITEMS} disabled={disabled} />
      </div>
    </div>
  );
}
