import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Paragraph } from "../../../atoms/paragraph";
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

export function PrivacyBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const sectionsChanges = useListChanges("sections", data.sections, onChange);
  const [sectionsListRef, revealSections] = useListReveal();
  const setField = (name) => (event) => {
    const value = event.target.value;
    onChange((current) => ({ ...current, [name]: value }));
  };

  const updateSection = (index, key, value) => {
    onChange((current) => ({
      ...current,
      sections: current.sections.map((section, i) =>
        i === index ? { ...section, [key]: value } : section,
      ),
    }));
  };

  const addSection = () => {
    if (data.sections.length >= 12) return;
    onChange((current) => ({
      ...current,
      sections: [...current.sections, { title: "", text: "" }],
    }));
  };

  const removeSection = (index) => {
    if (data.sections.length <= 1) return;
    onChange((current) => ({
      ...current,
      sections: current.sections.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["title"]} label="Título" />
      <Field
        label="Título principal de la página"
        value={data.title}
        onChange={setField("title")}
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, "title")}
      />

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Aviso destacado superior (opcional)" />
            <SectionChanges fields={["noticeTitle", "noticeBody"]} />
          </div>
          <Paragraph
            size="sm"
            text="Déjalo vacío cuando la política sea definitiva y ya no necesite el aviso de borrador."
          />
        </div>
        <Field
          label="Título del aviso"
          value={data.noticeTitle}
          onChange={setField("noticeTitle")}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "noticeTitle")}
        />
        <TextareaField
          label="Texto del aviso"
          rows={2}
          value={data.noticeBody}
          onChange={setField("noticeBody")}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "noticeBody")}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Secciones de la política (1 a 12)" />
            <SectionChanges fields={["sections"]} />
          </div>
          <AddItemButton
            label="Añadir sección"
            count={data.sections.length}
            max={12}
            disabled={disabled}
            reveal={revealSections}
            onAdd={addSection}
          />
        </div>

        <div ref={sectionsListRef} className="grid grid-cols-1 gap-3">
          {data.sections.map((section, index) => (
            <Fragment key={itemKey(section, index)}>
            <RemovedItems changes={sectionsChanges} at={index} itemLabel="Sección" full={data.sections.length >= 12} disabled={disabled} />
            <div
              {...sectionsChanges.itemProps(index)}
              className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-card p-3.5"
            >
              <ItemChangeBadge changes={sectionsChanges} index={index} disabled={disabled} />
              <div className="flex items-center justify-between gap-2">
                <Title level="h5" text={`Sección ${index + 1}`} />
                <RemoveButton
                  label={`Quitar sección ${index + 1}`}
                  disabled={disabled || data.sections.length <= 1}
                  onClick={() => removeSection(index)}
                />
              </div>
              <Field
                label="Encabezado"
                value={section.title}
                onChange={(event) =>
                  updateSection(index, "title", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `sections.${index}.title`,
                )}
              />
              <TextareaField
                label="Contenido"
                rows={4}
                value={section.text}
                onChange={(event) =>
                  updateSection(index, "text", event.target.value)
                }
                disabled={disabled}
                errorMessage={fieldErrorFor(
                  fieldErrors,
                  `sections.${index}.text`,
                )}
              />
            </div>
            </Fragment>
          ))}
          <RemovedItems changes={sectionsChanges} at={data.sections.length} itemLabel="Sección" full={data.sections.length >= 12} disabled={disabled} />
        </div>
      </section>
    </div>
  );
}
