import { fieldErrorFor } from "../../../helpers/contentMeta";
import { IMAGE_FRAMES } from "../../../helpers/imageFrames";
import { Field } from "../../molecules/field";
import { InlineImagePicker } from "../media/inlineImagePicker";
import { TextareaField } from "../../molecules/textareaField";
import { CurriculumCyclesSection } from "../../molecules/careers/curriculumCyclesSection";
import { EditorSection } from "../../molecules/careers/editorSection";
import { PairListSection } from "../../molecules/careers/pairListSection";
import { StringListEditor } from "../../molecules/careers/stringListEditor";

export function CareerEditor({ data, onChange, fieldErrors, disabled }) {
  const setField = (key) => (event) => {
    const value = event.target.value;
    onChange((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <EditorSection
        title="Datos generales y portada"
        fields={[
          "coverImageUrl",
          "coverImageCrop",
          "title",
          "degreeTitle",
          "duration",
          "modality",
          "shortSummary",
        ]}
      >
        <InlineImagePicker
          label="Imagen de portada de la carrera (opcional)"
          value={data.coverImageUrl || ""}
          alt={data.title}
          disabled={disabled}
          errorMessage={fieldErrorFor(fieldErrors, "coverImageUrl")}
          onChange={(coverImageUrl) =>
            onChange((current) => ({
              ...current,
              coverImageUrl,
              coverImageCrop: undefined,
            }))
          }
          framePreset={IMAGE_FRAMES.careerCover}
          crop={data.coverImageCrop}
          onCropChange={(coverImageCrop) =>
            onChange((current) => ({ ...current, coverImageCrop }))
          }
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="Nombre de la carrera"
            value={data.title}
            disabled={disabled}
            onChange={setField("title")}
            errorMessage={fieldErrorFor(fieldErrors, "title")}
          />
          <Field
            label="Título obtenido"
            value={data.degreeTitle}
            disabled={disabled}
            onChange={setField("degreeTitle")}
            errorMessage={fieldErrorFor(fieldErrors, "degreeTitle")}
          />
          <Field
            label="Duración"
            value={data.duration}
            disabled={disabled}
            onChange={setField("duration")}
            errorMessage={fieldErrorFor(fieldErrors, "duration")}
          />
          <Field
            label="Modalidad"
            value={data.modality}
            disabled={disabled}
            onChange={setField("modality")}
            errorMessage={fieldErrorFor(fieldErrors, "modality")}
          />
        </div>
        <TextareaField
          label="Descripción / resumen principal"
          rows={3}
          value={data.shortSummary}
          disabled={disabled}
          onChange={setField("shortSummary")}
          errorMessage={fieldErrorFor(fieldErrors, "shortSummary")}
        />
      </EditorSection>

      <PairListSection
        title="Puntos destacados / capacidades (0 a 4)"
        addLabel="Añadir destacado"
        items={data.highlights}
        minItems={0}
        maxItems={4}
        fieldPrefix="highlights"
        fieldErrors={fieldErrors}
        disabled={disabled}
        onDataChange={onChange}
        onChange={(highlights) =>
          onChange((current) => ({ ...current, highlights }))
        }
      />

      <PairListSection
        title="Áreas de aprendizaje (1 a 8)"
        addLabel="Añadir área"
        items={data.learningAreas}
        minItems={1}
        maxItems={8}
        fieldPrefix="learningAreas"
        fieldErrors={fieldErrors}
        disabled={disabled}
        onDataChange={onChange}
        onChange={(learningAreas) =>
          onChange((current) => ({ ...current, learningAreas }))
        }
      />

      <EditorSection
        fields={["workplaces"]}
        title="Campo laboral / ámbitos (1 a 10)"
        addLabel="Añadir ámbito"
        addDisabled={disabled || data.workplaces.length >= 10}
        onAdd={() =>
          onChange((current) => ({
            ...current,
            workplaces: [...current.workplaces, ""],
          }))
        }
      >
        <StringListEditor
          itemLabel="Ámbito"
          items={data.workplaces}
          minItems={1}
          maxItems={10}
          fieldPrefix="workplaces"
          fieldErrors={fieldErrors}
          disabled={disabled}
          onChange={(workplaces) =>
            onChange((current) => ({ ...current, workplaces }))
          }
          className="grid grid-cols-1 gap-2.5 md:grid-cols-2"
        />
      </EditorSection>

      <PairListSection
        title="Beneficios de estudiar esta carrera (1 a 6)"
        addLabel="Añadir beneficio"
        items={data.benefits}
        minItems={1}
        maxItems={6}
        fieldPrefix="benefits"
        fieldErrors={fieldErrors}
        disabled={disabled}
        onDataChange={onChange}
        onChange={(benefits) =>
          onChange((current) => ({ ...current, benefits }))
        }
      />

      <CurriculumCyclesSection
        cycles={data.curriculumCycles}
        fieldErrors={fieldErrors}
        disabled={disabled}
        onChange={(curriculumCycles) =>
          onChange((current) => ({ ...current, curriculumCycles }))
        }
      />
    </div>
  );
}
