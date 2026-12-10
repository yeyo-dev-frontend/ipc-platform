import { useState } from "react";
import { Image } from "@ipc/image";
import { isLowResolution } from "../../../helpers/imageFrames";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { Button } from "../../atoms/button";
import { Label } from "../../atoms/label";
import { Paragraph } from "../../atoms/paragraph";
import { Field } from "../../molecules/field";
import { LocalImageInput } from "../../molecules/media/localImageInput";
import { MediaLibraryBrowser } from "../media/mediaLibraryBrowser";
import { MediaSourceTabs } from "../../molecules/media/mediaSourceTabs";

const TAB_TO_MODE = { file: "upload", library: "library", link: "url" };
const MODE_TO_TAB = { upload: "file", library: "library", url: "link" };
const POSTER_SIZE = { width: 1080, height: 1350 };
// Altura máxima del afiche en la web (34rem en escritorio) a escala.
const POSTER_VIEWS = [
  { id: "desktop", label: "Escritorio", maxHeight: "max-h-72" },
  { id: "mobile", label: "Celular", maxHeight: "max-h-48" },
];

export function CampaignBannerField({
  mode,
  file,
  url,
  savedUrl,
  alt,
  disabled,
  errorMessage,
  onModeChange,
  onFileSelect,
  onLibrarySelect,
  onUrlChange,
  onAltChange,
  onClear,
  onError,
}) {
  const isLocal = mode === "upload" || mode === "library";
  const [size, setSize] = useState(null);
  const lowResolution = isLowResolution(size, POSTER_SIZE);
  const preview = useImagePreview({
    file: mode === "upload" ? file : null,
    url: isLocal ? savedUrl : url,
  });

  const hasImage = Boolean(
    mode === "upload"
      ? file || savedUrl
      : mode === "library"
        ? savedUrl
        : url?.trim(),
  );

  return (
    <fieldset className="space-y-3 rounded-xl border border-line bg-surface/55 p-4">
      <div>
        <Label as="legend" text="Afiche o banner diseñado (opcional)" />
        <Paragraph
          size="sm"
          text="Se mostrará completo y sin recortes junto a la información de la convocatoria."
          className="mt-0.5 text-xs"
        />
      </div>

      <MediaSourceTabs
        mode={MODE_TO_TAB[mode] || "file"}
        disabled={disabled}
        onChange={(tab) => onModeChange(TAB_TO_MODE[tab] || "upload")}
      />

      {mode === "upload" && (
        <LocalImageInput
          file={file}
          saved={Boolean(savedUrl)}
          savedLabel="Afiche guardado en el servidor"
          disabled={disabled}
          onSelect={onFileSelect}
          onError={onError}
        />
      )}

      {mode === "library" && (
        <MediaLibraryBrowser
          selectedUrl={savedUrl}
          disabled={disabled}
          onSelect={onLibrarySelect}
        />
      )}

      {mode === "url" && (
        <Field
          label="Enlace del afiche (HTTPS)"
          type="url"
          value={url}
          disabled={disabled}
          placeholder="https://ejemplo.com/afiche-admision.webp"
          errorMessage={errorMessage}
          onChange={(event) => onUrlChange(event.target.value)}
        />
      )}

      {isLocal && errorMessage && (
        <Paragraph size="sm" variant="danger" text={errorMessage} />
      )}

      {hasImage && (
        <div className="space-y-2.5 rounded-lg border border-line bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-poppins text-xs font-semibold text-muted">
              Así se verá en la web
            </span>
            <Button
              type="button"
              variant="link"
              size="sm"
              text="Quitar afiche"
              disabled={disabled}
              onClick={onClear}
              className="min-h-8 py-0 text-xs"
            />
          </div>

          {preview.loading && (
            <Paragraph
              role="status"
              size="sm"
              text="Cargando vista previa del afiche…"
            />
          )}
          {preview.error && (
            <Paragraph size="sm" variant="danger" text={preview.error} />
          )}
          {!preview.loading && !preview.error && preview.src && (
            <div className="space-y-3">
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 font-poppins text-xs ${
                  lowResolution
                    ? "border-warning/40 bg-warning/10 text-warning-light"
                    : "border-line bg-surface/70 text-muted"
                }`}
              >
                <span>
                  Medida recomendada:{" "}
                  <strong className="font-semibold text-ink">
                    {POSTER_SIZE.width} × {POSTER_SIZE.height} px (vertical)
                  </strong>
                </span>
                {size && (
                  <span className="tabular-nums">
                    Tu afiche: {size.width} × {size.height} px
                  </span>
                )}
                <span className="basis-full">
                  {lowResolution
                    ? "Es más pequeño de lo recomendado: puede verse borroso al ampliarlo. Puedes usarlo igual."
                    : "Cualquier otra forma también sirve: el marco se ajusta al afiche y nunca lo recorta."}
                </span>
              </div>
              <div className="flex flex-wrap items-end justify-center gap-5 rounded-lg bg-blue-dark/40 p-4">
                {POSTER_VIEWS.map((view) => (
                  <figure key={view.id} className="grid justify-items-center gap-1.5">
                    <div className="w-fit max-w-full overflow-hidden rounded-xl border border-white/15 bg-blue-deep p-1.5 shadow-xl">
                      <Image
                        src={preview.src}
                        alt={view.id === "desktop" ? alt || "Vista previa del afiche de admisión" : ""}
                        className="overflow-hidden rounded-lg bg-blue-dark"
                        imageClassName={`mx-auto h-auto w-auto max-w-full object-contain ${view.maxHeight}`}
                        onLoad={(event) =>
                          setSize({
                            width: event.target.naturalWidth,
                            height: event.target.naturalHeight,
                          })
                        }
                      />
                    </div>
                    <figcaption className="font-poppins text-[11px] text-muted">
                      {view.label}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Field
        label="Descripción accesible del afiche (alt)"
        value={alt}
        maxLength={200}
        disabled={disabled}
        placeholder="Ej. Afiche de Admisión 2027-I con fecha de examen y carreras"
        onChange={(event) => onAltChange(event.target.value)}
      />
    </fieldset>
  );
}
