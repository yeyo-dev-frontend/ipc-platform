import { useId, useRef, useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import {
  formatFileSize,
  pickFileFromTransfer,
  validateLocalImageFile,
} from "../../../helpers/imageValidation";
import { Input } from "../../atoms/input";
import { Label } from "../../atoms/label";
import { Paragraph } from "../../atoms/paragraph";

export function LocalImageInput({
  file,
  saved,
  savedLabel = "Imagen guardada en el servidor",
  disabled,
  onSelect,
  onError,
}) {
  const id = useId();
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);

  function acceptFile(chosen) {
    if (!chosen || disabled) return;
    const message = validateLocalImageFile(chosen);
    if (message) onError(message);
    else onSelect(chosen);
  }

  function handleInputChange(event) {
    acceptFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDragEnter(event) {
    if (disabled) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  }

  function handleDragOver(event) {
    if (disabled) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  }

  function handleDragLeave(event) {
    if (disabled) return;
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  }

  function handleDrop(event) {
    if (disabled) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const chosen = pickFileFromTransfer(event.dataTransfer);
    if (chosen) acceptFile(chosen);
  }

  function handlePaste(event) {
    if (disabled) return;
    const chosen = pickFileFromTransfer(event.clipboardData);
    if (!chosen) return;
    event.preventDefault();
    acceptFile(chosen);
  }

  return (
    <div
      tabIndex={disabled ? -1 : 0}
      role="region"
      aria-label="Zona para arrastrar, pegar o seleccionar una imagen local"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`grid grid-cols-1 justify-items-center gap-3 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${
        dragging
          ? "border-blue-light bg-blue/12"
          : "border-line bg-surface hover:border-blue-light/50"
      }`}
    >
      <FiUploadCloud
        aria-hidden="true"
        className={`text-3xl transition-transform ${
          dragging ? "scale-110 text-white" : "text-blue-light"
        }`}
      />
      <div className="space-y-1">
        {/* En pantallas táctiles no se arrastra ni se pega con Ctrl+V. */}
        <Paragraph size="sm" variant="ink" weight="semibold">
          {dragging ? (
            "Suelta la imagen aquí"
          ) : (
            <>
              <span className="pointer-coarse:hidden">
                Arrastra una imagen aquí, pega con Ctrl+V o selecciónala
              </span>
              <span className="hidden pointer-coarse:inline">
                Elige una foto de tu galería o tómala con la cámara
              </span>
            </>
          )}
        </Paragraph>
        <Paragraph
          size="small"
          className="text-muted"
          text="JPG, PNG o WebP · Máximo 5 MB (se optimiza automáticamente a WebP)"
        />
      </div>
      <div className="relative">
        <Input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled}
          onChange={handleInputChange}
          className="peer sr-only"
        />
        <Label
          htmlFor={id}
          variant="light"
          text={file || saved ? "Cambiar archivo" : "Seleccionar imagen"}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-blue-light/25 bg-blue px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-strong peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus peer-disabled:cursor-not-allowed peer-disabled:opacity-60"
        />
      </div>
      {(file || saved) && (
        <Paragraph
          size="small"
          className="max-w-full break-all text-blue-light"
          text={
            file
              ? `${file.name}${file.size ? ` (${formatFileSize(file.size)})` : ""}`
              : savedLabel
          }
        />
      )}
    </div>
  );
}
