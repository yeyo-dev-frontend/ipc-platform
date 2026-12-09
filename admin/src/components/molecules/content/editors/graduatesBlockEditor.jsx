import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Title } from "../../../atoms/titles";
import { Field } from "../../field";
import { IMAGE_FRAMES } from "../../../../helpers/imageFrames";
import { InlineImagePicker } from "../../media/inlineImagePicker";
import { TextareaField } from "../../textareaField";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../removeButton";
import { SectionChanges } from "../sectionChanges";

export function GraduatesBlockEditor({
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
    if (data.items.length >= 20) return;
    onChange((current) => ({
      ...current,
      items: [
        ...current.items,
        { name: "", description: "", year: "2024", photoUrl: "" },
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
      <SectionChanges fields={["intro"]} label="Texto de introducción" />
      <TextareaField
        label="Descripción introductoria de Egresados destacados"
        rows={2}
        value={data.intro}
        onChange={(event) =>
          onChange((current) => ({ ...current, intro: event.target.value }))
        }
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, "intro")}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <Title level="h4" text="Perfiles destacados (1 a 20)" />
          <SectionChanges fields={["items"]} />
        </div>
        <AddItemButton
          label="Añadir egresado"
          count={data.items.length}
          max={20}
          disabled={disabled}
          reveal={revealItems}
          onAdd={addItem}
        />
      </div>

      <div ref={itemsListRef} className="grid grid-cols-1 gap-4">
        {data.items.map((item, index) => (
          <Fragment key={itemKey(item, index)}>
          <RemovedItems changes={itemsChanges} at={index} itemLabel="Egresado" full={data.items.length >= 20} disabled={disabled} />
          <section
            {...itemsChanges.itemProps(index)}
            className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
            <div className="flex items-center justify-between gap-2">
              <Title level="h5" text={item.name || `Egresado ${index + 1}`} />
              <RemoveButton
                  label={`Quitar egresado ${index + 1}`}
                  disabled={disabled || data.items.length <= 1}
                  onClick={() => removeItem(index)}
                />
            </div>

            <InlineImagePicker
              label="Foto del egresado"
              value={item.photoUrl || ""}
              alt={item.name}
              disabled={disabled}
              errorMessage={fieldErrorFor(
                fieldErrors,
                `items.${index}.photoUrl`,
              )}
              onChange={(photoUrl) => {
                updateItem(index, "photoUrl", photoUrl);
                updateItem(index, "imageCrop", undefined);
              }}
              framePreset={IMAGE_FRAMES.graduate}
              crop={item.imageCrop}
              onCropChange={(imageCrop) => updateItem(index, "imageCrop", imageCrop)}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem]">
              <Field
                label="Nombre completo"
                value={item.name}
                onChange={(event) =>
                  updateItem(index, "name", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(fieldErrors, `items.${index}.name`)}
              />
              <Field
                label="Año de promoción"
                value={item.year}
                maxLength={4}
                placeholder="2023"
                onChange={(event) =>
                  updateItem(index, "year", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(fieldErrors, `items.${index}.year`)}
              />
            </div>

            <TextareaField
              label="Cargo o reseña laboral"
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
        <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Egresado" full={data.items.length >= 20} disabled={disabled} />
      </div>
    </div>
  );
}
