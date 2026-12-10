import { useRef, useState } from "react";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Field } from "../../molecules/field";
import { LocalImageInput } from "../../molecules/media/localImageInput";
import { MediaLibraryBrowser } from "../media/mediaLibraryBrowser";
import { MediaSourceTabs } from "../../molecules/media/mediaSourceTabs";
import { ImageFramer } from "../../molecules/media/imageFramer";
import { IMAGE_FRAMES } from "../../../helpers/imageFrames";

export function EventImageField({ value, onChange, disabled, errorMessage }) {
  const [mode, setMode] = useState(
    value.file || value.url?.startsWith("/api/") ? "file" : "link",
  );
  const sources = useRef({
    link: { url: "", file: null },
    file: { url: "", file: null },
    library: { url: "", file: null },
  });
  const [error, setError] = useState("");
  const preview = useImagePreview(value);

  function change(next) {
    setError("");
    onChange({ ...value, ...next });
  }

  function switchMode(next) {
    sources.current[mode] = { url: value.url ?? "", file: value.file ?? null };
    setMode(next);
    if (next === "library" && value.url?.startsWith("/api/v1/media/")) {
      change({ url: value.url, file: null });
      return;
    }
    change(sources.current[next]);
  }

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 rounded-xl border border-line bg-surface/60 p-4 sm:p-5"
    >
      <legend className="px-2 text-base font-bold text-blue-light">
        Foto del evento
      </legend>

      <MediaSourceTabs mode={mode} disabled={disabled} onChange={switchMode} />

      <div className="mt-4 grid grid-cols-1 gap-3">
        {mode === "link" && (
          <>
            <Field
              label="Enlace de la imagen"
              errorMessage={errorMessage}
              name="imageUrl"
              autoComplete="off"
              spellCheck={false}
              type="url"
              pattern="https://.+"
              value={value.url ?? ""}
              placeholder="https://sitio.com/imagen.jpg…"
              onChange={(e) => change({ url: e.target.value, file: null })}
              maxLength={2048}
            />
            <Paragraph
              size="small"
              text="Pega el enlace HTTPS directo a la imagen."
              className="text-muted"
            />
          </>
        )}

        {mode === "file" && (
          <LocalImageInput
            file={value.file}
            saved={Boolean(value.url?.startsWith("/api/v1/media/"))}
            savedLabel="Imagen guardada del evento"
            disabled={disabled}
            onSelect={(file) => change({ file, url: "" })}
            onError={setError}
          />
        )}

        {mode === "library" && (
          <MediaLibraryBrowser
            selectedUrl={value.url ?? ""}
            disabled={disabled}
            onSelect={(url) => change({ url, file: null })}
          />
        )}

        {(value.file || value.url) && (
          <div className="mt-1">
            <div className="mb-2 flex items-center justify-between gap-3">
              <Paragraph
                size="small"
                text="Encuadre"
                className="font-bold"
              />
              <Button
                variant="link"
                text="Quitar imagen"
                className="min-h-11"
                onClick={() => change({ url: "", file: null })}
              />
            </div>
            <ImageFramer
              key={preview.src}
              src={preview.src}
              crop={value.crop}
              preset={IMAGE_FRAMES.event}
              disabled={disabled}
              onChange={(crop) => onChange({ ...value, crop })}
              onError={() =>
                setError(
                  "No se pudo mostrar la imagen. Revisa el enlace o selecciona otro archivo.",
                )
              }
            />
          </div>
        )}

        {preview.loading && (
          <Paragraph size="small" role="status" text="Cargando vista previa…" />
        )}

        {(error || preview.error || (mode !== "link" && errorMessage)) && (
          <Paragraph
            size="small"
            role="alert"
            variant="danger"
            text={error || preview.error || errorMessage}
          />
        )}
      </div>
    </fieldset>
  );
}
