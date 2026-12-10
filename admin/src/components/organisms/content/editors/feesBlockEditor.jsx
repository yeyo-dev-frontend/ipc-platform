import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Paragraph } from "../../../atoms/paragraph";
import { Title } from "../../../atoms/titles";
import { Field } from "../../../molecules/field";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../../molecules/addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../../../molecules/content/itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { RemoveButton } from "../../../molecules/removeButton";
import { SectionChanges } from "../../../molecules/content/sectionChanges";

export function FeesBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const itemsChanges = useListChanges("items", data.items, onChange);
  const [itemsListRef, revealItems] = useListReveal();
  const setField = (name) => (event) => {
    const value = event.target.value;
    onChange((current) => ({ ...current, [name]: value }));
  };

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
      items: [...current.items, { label: "", amount: 0 }],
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
      <SectionChanges fields={["sectionTitle", "homeCardTitle", "currency"]} label="Títulos y moneda" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field
          label="Título en portada de Admisión"
          value={data.sectionTitle}
          onChange={setField("sectionTitle")}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "sectionTitle")}
        />
        <Field
          label="Título en tarjeta de Inicio"
          value={data.homeCardTitle}
          onChange={setField("homeCardTitle")}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "homeCardTitle")}
        />
        <Field
          label="Símbolo de moneda"
          value={data.currency}
          onChange={setField("currency")}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "currency")}
        />
      </div>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <Title level="h4" text="Conceptos e importes (1 a 6)" />
              <SectionChanges fields={["items", "footnote"]} />
            </div>
            <Paragraph
              size="sm"
              text="Ingresa montos enteros en soles sin decimales."
            />
          </div>
          <AddItemButton
            label="Añadir concepto"
            count={data.items.length}
            max={6}
            disabled={disabled}
            reveal={revealItems}
            onAdd={addItem}
          />
        </div>

        <div ref={itemsListRef} className="grid grid-cols-1 gap-3">
          {data.items.map((item, index) => (
            <Fragment key={itemKey(item, index)}>
            <RemovedItems changes={itemsChanges} at={index} itemLabel="Concepto" full={data.items.length >= 6} disabled={disabled} />
            <div
              {...itemsChanges.itemProps(index)}
              className="grid grid-cols-1 items-end gap-3 rounded-lg border border-line bg-card p-3 sm:grid-cols-[1fr_10rem_auto]"
            >
              <ItemChangeBadge changes={itemsChanges} index={index} disabled={disabled} />
              <Field
                label={`Concepto ${index + 1}`}
                value={item.label}
                onChange={(event) =>
                  updateItem(index, "label", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `items.${index}.label`,
                )}
              />
              <Field
                label={`Monto (${data.currency || "S/"})`}
                type="number"
                min="0"
                max="100000"
                step="1"
                value={item.amount}
                onChange={(event) => {
                  const raw = event.target.value;
                  updateItem(index, "amount", raw === "" ? "" : Number(raw));
                }}
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `items.${index}.amount`,
                )}
              />
              <RemoveButton
                  label={`Quitar concepto ${index + 1}`}
                  disabled={disabled || data.items.length <= 1}
                  onClick={() => removeItem(index)}
                />
            </div>
            </Fragment>
          ))}
          <RemovedItems changes={itemsChanges} at={data.items.length} itemLabel="Concepto" full={data.items.length >= 6} disabled={disabled} />
        </div>
      </section>

      <Field
        label="Nota aclaratoria al pie de la tarjeta (opcional)"
        value={data.footnote}
        onChange={setField("footnote")}
        disabled={disabled}
        placeholder="Ej. Consulta facilidades de pago y becas en secretaría."
        errorMessage={fieldErrorFor(fieldErrors, "footnote")}
      />
    </div>
  );
}
