import { useState } from "react";
import { FiCrop, FiImage, FiMaximize2, FiX } from "react-icons/fi";
import { Image } from "@ipc/image";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { uploadImage } from "../../../services/images";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Field } from "../../molecules/field";
import { ImageFramer } from "../../molecules/media/imageFramer";
import { ImageLightbox } from "../../molecules/media/imageLightbox";
import { LocalImageInput } from "../../molecules/media/localImageInput";
import { MediaLibraryBrowser } from "./mediaLibraryBrowser";
import { MediaSourceTabs } from "../../molecules/media/mediaSourceTabs";

const THUMB_SIZE = {
  md: "h-20 w-20",
  lg: "aspect-video w-full sm:w-56",
};

export function InlineImagePicker({
  label = "Fotografía",
  value = "",
  alt = "",
  disabled = false,
  errorMessage = "",
  // Foto que se muestra si no se elige ninguna (p. ej. la foto base del sitio).
  fallbackSrc = "",
  fallbackLabel = "",
  emptyLabel = "Sin fotografía (se mostrará respaldo institucional)",
  // md: retrato cuadrado; lg: foto horizontal grande (portada y galerías).
  size = "md",
  onChange,
  // Encuadre opcional: forma de la foto en la web (IMAGE_FRAMES) y su valor.
  framePreset,
  crop,
  onCropChange,
}) {
  const [zoomed, setZoomed] = useState(false);
  const [framing, setFraming] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(
    value && !value.startsWith("/api/v1/media/") ? "link" : "file",
  );
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState("");
  const preview = useImagePreview({ file: null, url: value });
  const previewSrc = preview.src || (!value ? fallbackSrc : "");

  async function handleFileSelect(file) {
    setUploading(true);
    setLocalError("");
    try {
      const { imageUrl } = await uploadImage(file);
      onChange(imageUrl);
      setOpen(false);
    } catch (err) {
      setLocalError(err.message || "No se pudo subir la imagen al servidor.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface/60 p-2.5">
        {previewSrc ? (
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`Ampliar ${label}`}
            title="Ver en grande"
            className={`group relative shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-line bg-blue-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${THUMB_SIZE[size] || THUMB_SIZE.md}`}
          >
            <Image
              src={previewSrc}
              alt={alt || label}
              crop={framePreset ? crop : undefined}
              className="h-full w-full"
              imageClassName="object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <span
              aria-hidden="true"
              className="absolute right-1.5 bottom-1.5 grid h-7 w-7 place-items-center rounded-md bg-black/60 text-white opacity-90 transition-opacity group-hover:opacity-100"
            >
              <FiMaximize2 className="h-3.5 w-3.5" />
            </span>
          </button>
        ) : (
          <div
            className={`grid shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-blue-dark text-white/60 ${THUMB_SIZE[size] || THUMB_SIZE.md}`}
          >
            <FiImage aria-hidden="true" className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-40 flex-1">
          <Paragraph
            variant="inherit"
            size="inherit"
            weight="inherit"
            align="inherit"
            className="font-poppins text-xs font-semibold text-ink"
          >
            {label}
          </Paragraph>
          <Paragraph
            variant="inherit"
            size="inherit"
            weight="inherit"
            align="inherit"
            className="truncate font-poppins text-[11px] text-muted"
          >
            {uploading
              ? "Subiendo imagen optimizada…"
              : value?.startsWith("/api/v1/media/")
                ? "Guardada en el servidor (Biblioteca IPC)"
                : value
                  ? value
                  : fallbackSrc
                    ? fallbackLabel || "Foto base del sitio"
                    : emptyLabel}
          </Paragraph>
        </div>

        <div className="flex flex-wrap gap-1.5 max-sm:w-full max-sm:[&>button:first-child]:flex-1">
          {framePreset && previewSrc && (
            <Button
              type="button"
              variant={framing ? "primary" : "secondary"}
              size="sm"
              aria-expanded={framing}
              disabled={disabled || uploading}
              onClick={() => {
                setOpen(false);
                setFraming((prev) => !prev);
              }}
            >
              <FiCrop aria-hidden="true" />
              {framing ? "Cerrar encuadre" : "Encuadrar"}
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled || uploading}
            onClick={() => {
              setLocalError("");
              setFraming(false);
              setOpen((prev) => !prev);
            }}
          >
            {open ? "Cerrar selector" : value ? "Cambiar foto" : "Elegir foto"}
          </Button>
          {value && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              aria-label={
                fallbackSrc ? `Volver a la foto base en ${label}` : `Quitar ${label}`
              }
              disabled={disabled || uploading}
              onClick={() => {
                setLocalError("");
                onChange("");
              }}
            >
              <FiX aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {open && (
        <div className="space-y-3 rounded-xl border border-blue-light/30 bg-card p-3">
          <MediaSourceTabs
            mode={mode}
            disabled={disabled || uploading}
            onChange={(next) => {
              setLocalError("");
              setMode(next);
            }}
          />

          {mode === "file" && (
            <LocalImageInput
              file={null}
              saved={Boolean(value?.startsWith("/api/v1/media/"))}
              savedLabel="Imagen actual guardada en el servidor"
              disabled={disabled || uploading}
              onSelect={handleFileSelect}
              onError={setLocalError}
            />
          )}

          {mode === "library" && (
            <MediaLibraryBrowser
              selectedUrl={value}
              disabled={disabled || uploading}
              onSelect={(selectedUrl) => {
                setLocalError("");
                onChange(selectedUrl);
                setOpen(false);
              }}
            />
          )}

          {mode === "link" && (
            <Field
              label="Enlace directo HTTPS"
              type="url"
              value={value.startsWith("/api/v1/media/") ? "" : value}
              disabled={disabled || uploading}
              placeholder="https://sitio.com/foto.webp"
              onChange={(event) => {
                setLocalError("");
                onChange(event.target.value);
              }}
            />
          )}
        </div>
      )}

      {framing && framePreset && previewSrc && (
        <div className="rounded-xl border border-blue-light/30 bg-card p-3 sm:p-4">
          <ImageFramer
            key={previewSrc}
            src={previewSrc}
            crop={crop}
            preset={framePreset}
            disabled={disabled}
            onChange={onCropChange}
            onError={() => setLocalError("No se pudo mostrar la imagen para encuadrarla.")}
          />
        </div>
      )}

      {zoomed && previewSrc && (
        <ImageLightbox
          src={previewSrc}
          alt={alt || label}
          caption={alt || label}
          onClose={() => setZoomed(false)}
        />
      )}

      {(localError || errorMessage) && (
        <Paragraph
          role="alert"
          size="sm"
          variant="danger"
          text={localError || errorMessage}
        />
      )}
    </div>
  );
}
