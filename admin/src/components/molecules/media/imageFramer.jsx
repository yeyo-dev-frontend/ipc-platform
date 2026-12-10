import { useRef, useState } from "react";
import { FiAlertTriangle, FiCrosshair } from "react-icons/fi";
import { Image } from "@ipc/image";
import {
  DEFAULT_CROP,
  isLowResolution,
} from "../../../helpers/imageFrames";
import { Button } from "../../atoms/button";
import { Label } from "../../atoms/label";
import { Paragraph } from "../../atoms/paragraph";
import { Slider } from "../../atoms/slider";

const clamp = (value) => Math.round(Math.max(0, Math.min(100, value)));
const SHADES = {
  left: "bg-linear-to-r from-black via-black/80 via-45% to-transparent",
  full: "bg-linear-to-r from-blue-deep/95 via-blue-deep/85 to-blue-deep/65",
};

// Encuadre de una foto: se marca el punto importante (clic, arrastre o
// flechas) y se ve al instante cómo queda en cada forma de la web pública.
export function ImageFramer({
  src,
  crop,
  onChange,
  onError,
  disabled = false,
  preset,
}) {
  const value = crop ?? DEFAULT_CROP;
  const [size, setSize] = useState(null);
  const stageRef = useRef(null);
  const dragging = useRef(false);
  // En pantallas táctiles la foto no captura el dedo: deslizar sobre ella
  // desplaza la página y un toque corto marca el punto.
  const touchStart = useRef(null);
  const low = isLowResolution(size, preset?.recommended);

  function pointAt(event) {
    const box = stageRef.current.getBoundingClientRect();
    onChange({
      ...value,
      x: clamp(((event.clientX - box.left) / box.width) * 100),
      y: clamp(((event.clientY - box.top) / box.height) * 100),
    });
  }

  function handleKey(event) {
    const step = event.shiftKey ? 10 : 2;
    const moves = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move || disabled) return;
    event.preventDefault();
    onChange({ ...value, x: clamp(value.x + move[0]), y: clamp(value.y + move[1]) });
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {preset?.recommended && (
        <div
          className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 font-poppins text-xs ${
            low
              ? "border-warning/40 bg-warning/10 text-warning-light"
              : "border-line bg-surface/70 text-muted"
          }`}
        >
          {low && <FiAlertTriangle aria-hidden="true" className="size-4 shrink-0" />}
          <span>
            Medida recomendada:{" "}
            <strong className="font-semibold text-ink">
              {preset.recommended.width} × {preset.recommended.height} px
            </strong>
          </span>
          {size && (
            <span className="tabular-nums">
              Tu foto: {size.width} × {size.height} px
            </span>
          )}
          {low && (
            <span className="basis-full">
              Es más pequeña de lo recomendado: puede verse borrosa en pantallas
              grandes. Puedes usarla igual.
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-1 content-start gap-2">
          <Paragraph
            size="small"
            className="font-bold text-ink"
            text="Toca lo más importante de la foto"
          />
          <div className="rounded-lg bg-blue-dark/70 p-2">
            <div
              ref={stageRef}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-label="Punto de enfoque de la foto"
              aria-valuetext={`${value.x} % horizontal, ${value.y} % vertical`}
              aria-valuenow={value.x}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-disabled={disabled || undefined}
              onKeyDown={handleKey}
              onPointerDown={(event) => {
                if (disabled || event.button !== 0 || !size) return;
                if (event.pointerType === "touch") {
                  touchStart.current = { x: event.clientX, y: event.clientY };
                  return;
                }
                dragging.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
                pointAt(event);
              }}
              onPointerMove={(event) => dragging.current && pointAt(event)}
              onPointerUp={(event) => {
                dragging.current = false;
                const start = touchStart.current;
                touchStart.current = null;
                if (
                  start &&
                  Math.hypot(event.clientX - start.x, event.clientY - start.y) < 10
                )
                  pointAt(event);
              }}
              onPointerCancel={() => {
                dragging.current = false;
                touchStart.current = null;
              }}
              onLostPointerCapture={() => {
                dragging.current = false;
              }}
              style={{
                aspectRatio: size ? `${size.width} / ${size.height}` : "16 / 9",
                width: size
                  ? `min(100%, ${(18 * size.width) / size.height}rem)`
                  : "100%",
              }}
              className={`relative mx-auto touch-manipulation select-none overflow-hidden rounded-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                disabled ? "" : "cursor-crosshair"
              }`}
            >
              <Image
                fill
                src={src}
                alt=""
                draggable={false}
                onLoad={(event) =>
                  setSize({
                    width: event.target.naturalWidth,
                    height: event.target.naturalHeight,
                  })
                }
                onError={onError}
              />
              {size && (
                <span
                  aria-hidden="true"
                  style={{ left: `${value.x}%`, top: `${value.y}%` }}
                  className="pointer-events-none absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-blue/70 text-white shadow-[0_0_0_3px_rgba(0,0,0,0.35)]"
                >
                  <FiCrosshair className="size-4" />
                </span>
              )}
            </div>
          </div>
          <Paragraph
            size="small"
            className="text-muted"
            text="Toca o haz clic sobre la foto (con el ratón también puedes arrastrar). Con el teclado, usa las flechas; Mayús va más rápido."
          />
        </div>

        <div className="grid grid-cols-1 content-start gap-3">
          <Paragraph
            size="small"
            className="font-bold text-ink"
            text="Así se verá en la web"
          />
          {preset?.hint && (
            <Paragraph size="small" className="text-muted" text={preset.hint} />
          )}
          <div className="flex flex-wrap items-end gap-3">
            {(preset?.frames ?? []).map((frame) => (
              <figure
                key={frame.id}
                className="grid min-w-0 gap-1.5"
                style={{
                  width:
                    frame.ratio >= 1
                      ? "min(100%, 12rem)"
                      : `min(100%, ${9 * frame.ratio}rem)`,
                }}
              >
                <div
                  className="relative w-full overflow-hidden rounded-md border border-line bg-blue-dark"
                  style={{ aspectRatio: frame.ratio }}
                >
                  <Image fill src={src} crop={value} alt="" draggable={false} />
                  {frame.shade && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-0 ${SHADES[frame.shade]}`}
                    />
                  )}
                </div>
                <figcaption className="font-poppins text-[11px] text-muted">
                  {frame.label}
                </figcaption>
              </figure>
            ))}
          </div>

          <Label className="grid grid-cols-1 gap-1 text-sm font-bold">
            Acercamiento · {value.zoom.toFixed(2)}×
            <Slider
              name="imageZoom"
              aria-valuetext={`${value.zoom.toFixed(2)} veces`}
              min="1"
              max="3"
              step="0.05"
              value={value.zoom}
              disabled={disabled || !size}
              onChange={(event) =>
                onChange({ ...value, zoom: Number(event.target.value) })
              }
            />
          </Label>
          <Button
            variant="link"
            size="sm"
            text="Centrar de nuevo"
            className="justify-self-start"
            disabled={disabled}
            onClick={() => onChange(DEFAULT_CROP)}
          />
        </div>
      </div>
    </div>
  );
}
