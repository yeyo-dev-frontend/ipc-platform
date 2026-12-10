import { Paragraph } from "../../atoms/paragraph";
import { Image } from "@ipc/image";
import { FiCheckCircle, FiMapPin } from "react-icons/fi";
import { fromLimaInputValue } from "../../../helpers/eventDates";
import { useImagePreview } from "../../../hooks/useImagePreview";

const dateFormatter = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatDate(input) {
  const iso = fromLimaInputValue(input);
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime())
    ? dateFormatter.format(date)
    : "Fecha por definir";
}

// Copia reducida del bloque de eventos de la web (fondo claro, foto a un
// lado en escritorio y debajo del texto en celular).
export function EventPreview({ values, device = "desktop" }) {
  const preview = useImagePreview(values?.image ?? { file: null, url: "" });
  if (!values) return null;
  const desktop = device === "desktop";
  const photo = (
    <div
      className={`relative overflow-hidden rounded-md bg-neutral-200 ${
        desktop ? "h-full min-h-40" : "aspect-[3/4] w-full"
      }`}
    >
      {preview.src ? (
        <Image
          fill
          crop={values.image?.crop}
          src={preview.src}
          alt=""
          draggable={false}
        />
      ) : (
        <span className="absolute inset-0 grid place-content-center bg-site-navy px-4 text-center font-poppins text-xs text-white/70">
          Sin foto: en la web se verá este recuadro de color.
        </span>
      )}
    </div>
  );

  return (
    <div
      className={`mx-auto overflow-hidden rounded-xl bg-site-paper p-4 text-neutral-900 ${
        desktop ? "w-full" : "w-full max-w-[22rem]"
      }`}
    >
      <div
        className={
          desktop ? "grid grid-cols-[1.4fr_1fr] items-stretch gap-4" : "grid gap-4"
        }
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-7 place-content-center rounded-full bg-blue/40 font-poppins text-sm font-extrabold text-white">
              01
            </span>
            <span className="font-poppins text-sm font-extrabold text-blue">
              {formatDate(values.startsAt)}
            </span>
            {values.featured && (
              <span className="rounded-full bg-site-navy px-2 py-0.5 font-poppins text-[10px] font-semibold text-white">
                Destacado
              </span>
            )}
          </div>
          <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="mt-1.5 font-poppins text-lg leading-tight font-bold break-words">
            {values.title || "Título del evento"}
          </Paragraph>
          <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="mt-2 line-clamp-4 font-poppins text-xs leading-relaxed whitespace-pre-line text-neutral-600">
            {values.description || "Aquí aparecerá la descripción del evento."}
          </Paragraph>
          <Paragraph variant="inherit" size="inherit" align="inherit" weight="inherit" className="mt-3 flex items-center gap-1.5 font-poppins text-xs text-neutral-700">
            <FiMapPin aria-hidden="true" className="shrink-0 text-site-orange" />
            {values.location || "Lugar"}
          </Paragraph>
          {values.highlights.length > 0 && (
            <ul className={`mt-3 grid gap-1.5 ${desktop ? "grid-cols-2" : ""}`}>
              {values.highlights.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-1.5 font-poppins text-xs font-medium text-neutral-800"
                >
                  <FiCheckCircle
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-site-navy"
                  />
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {photo}
      </div>
    </div>
  );
}
