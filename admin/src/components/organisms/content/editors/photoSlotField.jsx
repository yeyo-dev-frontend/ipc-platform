import { MEDIA_PRESETS } from "@ipc/media-presets";
import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Field } from "../../../molecules/field";
import { InlineImagePicker } from "../../media/inlineImagePicker";

// Foto de un bloque con imágenes: Biblioteca/equipo/enlace, o la foto base del
// sitio (preset) mientras no se elija otra. Incluye el texto alternativo.
export function PhotoSlotField({
  item,
  label,
  errorPath,
  fieldErrors,
  disabled,
  onChange,
  framePreset,
}) {
  const presetSrc = MEDIA_PRESETS[item.preset] || "";
  return (
    <div className="grid grid-cols-1 gap-3">
      <InlineImagePicker
        label={label}
        value={item.imageUrl || ""}
        alt={item.alt}
        disabled={disabled}
        fallbackSrc={presetSrc}
        fallbackLabel="Foto actual del sitio (incluida en el código)"
        size="lg"
        emptyLabel="Falta elegir una foto: es obligatoria para publicar"
        errorMessage={fieldErrorFor(fieldErrors, `${errorPath}.imageUrl`)}
        onChange={(imageUrl) => onChange({ imageUrl, imageCrop: undefined })}
        framePreset={framePreset}
        crop={item.imageCrop}
        onCropChange={(imageCrop) => onChange({ imageCrop })}
      />
      <Field
        label="Descripción de la foto (texto alternativo)"
        value={item.alt}
        maxLength={160}
        placeholder="Ej.: Estudiantes en el laboratorio de cómputo"
        disabled={disabled}
        errorMessage={fieldErrorFor(fieldErrors, `${errorPath}.alt`)}
        onChange={(event) => onChange({ alt: event.target.value })}
      />
    </div>
  );
}
