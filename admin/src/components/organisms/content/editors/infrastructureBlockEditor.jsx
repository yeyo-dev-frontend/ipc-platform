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

const MIN_ITEMS = 7;
const MAX_ITEMS = 14;
const MOSAIC_CELLS = 7;

export function InfrastructureBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const itemsChanges = useListChanges("items", data.items, onChange);
  const [itemsListRef, revealItems] = useListReveal();
  const setItems = (update) =>
    onChange((current) => ({ ...current, items: update(current.items) }));
  const setText = (key) => (event) =>
    onChange((current) => ({ ...current, [key]: event.target.value }));

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["title", "intro", "note"]} label="Textos de introducción" />
      <Field
        label="Título de la sección"
        value={data.title}
        maxLength={120}
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, "title")}
        onChange={setText("title")}
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TextareaField
          label="Introducción"
          rows={2}
          maxLength={400}
          showCount
          value={data.intro}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "intro")}
          onChange={setText("intro")}
        />
        <Field
          label="Nota breve (opcional)"
          value={data.note}
          maxLength={160}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "note")}
          onChange={setText("note")}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text={`Espacios (${MIN_ITEMS} a ${MAX_ITEMS})`} />
            <SectionChanges fields={["items"]} />
          </div>
          <Paragraph
            size="sm"
            text={`Los ${MOSAIC_CELLS} primeros forman el mosaico (el 1.º es la foto grande); el visor muestra todos. Las categorías se listan debajo sin repetirse.`}
          />
        </div>
        <AddItemButton
          label="Añadir espacio"
          count={data.items.length}
          max={MAX_ITEMS}
          disabled={disabled}
          reveal={revealItems}
          onAdd={() =>
            setItems((items) => [
              ...items,
              {
                title: "",
                category: "",
                description: "",
                imageUrl: "",
                preset: "",
                alt: "",
              },
            ])}
        />
      </div>

      <div ref={itemsListRef} className="grid grid-cols-1 gap-4">
        {data.items.map((item, index) => (
          <Fragment key={itemKey(item, index)}>
          <RemovedItems changes={itemsChanges} at={index} itemLabel="Espacio" full={data.items.length >= MAX_ITEMS} disabled={disabled} />
          <section
            {...itemsChanges.itemProps(index)}
            className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
            <EditableItemHeader
              title={
                itemHeading("Espacio", index, item.title) +
                (index >= MOSAIC_CELLS ? " · solo en el visor" : "")
              }
              index={index}
              total={data.items.length}
              min={MIN_ITEMS}
              disabled={disabled}
              onMove={(from, to) => setItems((items) => moveItem(items, from, to))}
              onRemove={(i) => setItems((items) => removeItemAt(items, i))}
            />
            <PhotoSlotField
              framePreset={IMAGE_FRAMES.infrastructure}
              item={item}
              label="Foto del espacio"
              errorPath={`items.${index}`}
              fieldErrors={fieldErrors}
              disabled={disabled}
              onChange={(patch) => setItems((items) => updateItemAt(items, index, patch))}
            />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Field
                label="Nombre del espacio"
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
              <Field
                label="Categoría"
                value={item.category}
                maxLength={40}
                placeholder="Ej.: Laboratorios"
                disabled={disabled}
                errorMessage={fieldErrorFor(fieldErrors, `items.${index}.category`)}
                onChange={(event) =>
                  setItems((items) =>
                    updateItemAt(items, index, { category: event.target.value }),
                  )
                }
              />
            </div>
            <TextareaField
              label="Descripción"
              rows={2}
              maxLength={240}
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
          </section>
          </Fragment>
        ))}
        <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Espacio" full={data.items.length >= MAX_ITEMS} disabled={disabled} />
      </div>
    </div>
  );
}
