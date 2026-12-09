import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Title } from "../../../atoms/titles";
import { Field } from "../../field";
import { TextareaField } from "../../textareaField";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../removeButton";
import { SectionChanges } from "../sectionChanges";

export function IdentityBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const valuesChanges = useListChanges("values", data.values, onChange);
  const [valuesListRef, revealValues] = useListReveal();
  const setField = (name) => (event) => {
    const value = event.target.value;
    onChange((current) => ({ ...current, [name]: value }));
  };

  const updateValue = (index, field, value) => {
    onChange((current) => ({
      ...current,
      values: current.values.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const addValue = () => {
    if (data.values.length >= 8) return;
    onChange((current) => ({
      ...current,
      values: [...current.values, { title: "", text: "" }],
    }));
  };

  const removeValue = (index) => {
    if (data.values.length <= 1) return;
    onChange((current) => ({
      ...current,
      values: current.values.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["missionTitle", "missionText", "visionTitle", "visionText"]} label="Misión y visión" />
      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4 md:grid-cols-2">
        <div className="grid grid-cols-1 gap-3">
          <Field
            label="Título de misión"
            value={data.missionTitle}
            onChange={setField("missionTitle")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "missionTitle")}
          />
          <TextareaField
            label="Texto de misión"
            rows={5}
            value={data.missionText}
            onChange={setField("missionText")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "missionText")}
          />
        </div>
        <div className="grid grid-cols-1 gap-3">
          <Field
            label="Título de visión"
            value={data.visionTitle}
            onChange={setField("visionTitle")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "visionTitle")}
          />
          <TextareaField
            label="Texto de visión"
            rows={5}
            value={data.visionText}
            onChange={setField("visionText")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "visionText")}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Valores institucionales (1 a 8)" />
            <SectionChanges fields={["values", "valuesIntro"]} />
          </div>
          <AddItemButton
            label="Añadir valor"
            count={data.values.length}
            max={8}
            disabled={disabled}
            reveal={revealValues}
            onAdd={addValue}
          />
        </div>

        <Field
          label="Introducción de valores"
          value={data.valuesIntro}
          onChange={setField("valuesIntro")}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "valuesIntro")}
        />

        <div ref={valuesListRef} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.values.map((item, index) => (
            <Fragment key={itemKey(item, index)}>
            <RemovedItems changes={valuesChanges} at={index} itemLabel="Valor" full={data.values.length >= 8} disabled={disabled} />
            <div
              {...valuesChanges.itemProps(index)}
              className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-3"
            >
              <ItemChangeBadge changes={valuesChanges} index={index} disabled={disabled} />
              <div className="flex items-center justify-between gap-2">
                <Title level="h5" text={`Valor ${index + 1}`} />
                <RemoveButton
                  label={`Quitar valor ${index + 1}`}
                  disabled={disabled || data.values.length <= 1}
                  onClick={() => removeValue(index)}
                />
              </div>
              <Field
                label="Nombre"
                value={item.title}
                onChange={(event) =>
                  updateValue(index, "title", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `values.${index}.title`,
                )}
              />
              <TextareaField
                label="Descripción"
                rows={2}
                value={item.text}
                onChange={(event) =>
                  updateValue(index, "text", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `values.${index}.text`,
                )}
              />
            </div>
            </Fragment>
          ))}
          <RemovedItems changes={valuesChanges} at={data.values.length} itemLabel="Valor" full={data.values.length >= 8} disabled={disabled} />
        </div>
      </section>
    </div>
  );
}
