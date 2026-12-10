import { Fragment } from "react";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { moveItem, removeItemAt, updateItemAt } from "../../../../helpers/listItems";
import { Paragraph } from "../../../atoms/paragraph";
import { Title } from "../../../atoms/titles";
import { Field } from "../../../molecules/field";
import { EditableItemHeader } from "../../../molecules/content/editors/editableItemHeader";
import { PhotoSlotField } from "./photoSlotField";
import { IMAGE_FRAMES } from "../../../../helpers/imageFrames";
import { useListReveal } from "../../../../hooks/useListReveal";
import { AddItemButton } from "../../../molecules/addItemButton";
import { useListChanges } from "../../../../hooks/useListChanges";
import { ItemChangeBadge, RemovedItems } from "../../../molecules/content/itemChanges";
import { itemKey } from "../../../../helpers/itemKeys";
import { SectionChanges } from "../../../molecules/content/sectionChanges";

const MAX_SLIDES = 6;

export function HeroBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const slidesChanges = useListChanges("slides", data.slides, onChange);
  const [slidesListRef, revealSlides] = useListReveal();
  const setSlides = (update) =>
    onChange((current) => ({ ...current, slides: update(current.slides) }));

  return (
    <div className="grid grid-cols-1 gap-6">
      <SectionChanges fields={["eyebrow", "title"]} label="Frase y título" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field
          label="Frase destacada"
          value={data.eyebrow}
          maxLength={80}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "eyebrow")}
          onChange={(event) =>
            onChange((current) => ({ ...current, eyebrow: event.target.value }))
          }
        />
        <Field
          label="Título principal"
          value={data.title}
          maxLength={80}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "title")}
          onChange={(event) =>
            onChange((current) => ({ ...current, title: event.target.value }))
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text={`Fotos del carrusel (1 a ${MAX_SLIDES})`} />
            <SectionChanges fields={["slides"]} />
          </div>
          <Paragraph
            size="sm"
            text="Usa fotos horizontales con espacio libre a la izquierda: ahí va el texto sobre un degradado oscuro. Se recortan al ancho de la pantalla."
          />
        </div>
        <AddItemButton
          label="Añadir foto"
          count={data.slides.length}
          max={MAX_SLIDES}
          disabled={disabled}
          reveal={revealSlides}
          onAdd={() =>
            setSlides((slides) => [...slides, { imageUrl: "", preset: "", alt: "" }])}
        />
      </div>

      <div ref={slidesListRef} className="grid grid-cols-1 gap-4">
        {data.slides.map((slide, index) => (
          <Fragment key={itemKey(slide, index)}>
          <RemovedItems changes={slidesChanges} at={index} itemLabel="Diapositiva" full={data.slides.length >= MAX_SLIDES} disabled={disabled} />
          <section
            {...slidesChanges.itemProps(index)}
            className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4"
          >
            <ItemChangeBadge changes={slidesChanges} index={index} disabled={disabled} />
            <EditableItemHeader
              title={`Foto ${index + 1}`}
              index={index}
              total={data.slides.length}
              disabled={disabled}
              onMove={(from, to) => setSlides((slides) => moveItem(slides, from, to))}
              onRemove={(i) => setSlides((slides) => removeItemAt(slides, i))}
            />
            <PhotoSlotField
              framePreset={IMAGE_FRAMES.hero}
              item={slide}
              label={`Foto ${index + 1} del carrusel`}
              errorPath={`slides.${index}`}
              fieldErrors={fieldErrors}
              disabled={disabled}
              onChange={(patch) =>
                setSlides((slides) => updateItemAt(slides, index, patch))
              }
            />
          </section>
          </Fragment>
        ))}
        <RemovedItems changes={slidesChanges} at={data.slides.length} itemLabel="Diapositiva" full={data.slides.length >= MAX_SLIDES} disabled={disabled} />
      </div>
    </div>
  );
}
