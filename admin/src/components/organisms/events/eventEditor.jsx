import { useEffect, useState } from "react";
import { FiArrowDown, FiArrowUp, FiMonitor, FiSmartphone } from "react-icons/fi";
import { useAreaCrumb } from "../../../context/areaCrumbContext";
import { getEvent } from "../../../services/events";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { EventPreview } from "../../molecules/events/eventPreview";
import { StatusBanner } from "../../molecules/statusBanner";
import { EventForm } from "./eventForm";

const DEVICES = [
  { id: "desktop", label: "Escritorio", Icon: FiMonitor },
  { id: "mobile", label: "Celular", Icon: FiSmartphone },
];

// Página única para crear y editar (/eventos/nuevo y /eventos/<id>/editar),
// con la vista previa de la web al lado.
export function EventEditor({ eventId, onSaved, onCancel }) {
  const [loaded, setLoaded] = useState({ id: null, event: null, error: "" });
  const [values, setValues] = useState(null);
  // En un celular se previsualiza primero cómo se verá en celular.
  const [device, setDevice] = useState(() =>
    window.matchMedia?.("(max-width: 639px)").matches ? "mobile" : "desktop",
  );

  useEffect(() => {
    if (!eventId) return undefined;
    let cancelled = false;
    getEvent(eventId)
      .then((event) => !cancelled && setLoaded({ id: eventId, event, error: "" }))
      .catch(
        (failure) =>
          !cancelled &&
          setLoaded({ id: eventId, event: null, error: failure.message }),
      );
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const ready = !eventId || loaded.id === eventId;
  const event = eventId ? loaded.event : null;
  useAreaCrumb(
    !eventId ? "Nuevo evento" : event ? `Editar: ${event.title}` : "Editar evento",
  );

  if (!ready) {
    return <Paragraph role="status" text="Abriendo el evento…" className="mt-6" />;
  }
  if (eventId && !event) {
    return (
      <div role="alert" className="mt-6 space-y-3">
        <StatusBanner variant="danger" text={loaded.error || "No se encontró el evento."} />
        <Button variant="secondary" size="sm" text="Volver a la agenda" onClick={onCancel} />
      </div>
    );
  }

  // En pantallas sin columna lateral la vista previa queda al final: un
  // atajo lleva a ella y otro devuelve al formulario.
  const jumpTo = (id) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
      <Button
        variant="secondary"
        size="sm"
        className="justify-self-start xl:hidden"
        onClick={() => jumpTo("event-preview")}
      >
        <FiArrowDown aria-hidden="true" />
        Ver cómo quedará en la web
      </Button>
      <EventForm
        key={event?.id ?? "new"}
        event={event}
        onSaved={onSaved}
        onCancel={onCancel}
        onValuesChange={setValues}
      />
      <aside
        id="event-preview"
        aria-labelledby="event-preview-heading"
        className="space-y-3 rounded-xl border border-line bg-card p-4 sm:p-5 xl:sticky xl:top-6 xl:max-h-[calc(100svh-3rem)] xl:overflow-y-auto"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Title level="h3" className="text-lg leading-snug" id="event-preview-heading" text="Así se verá en la web" />
            <Paragraph size="sm" text="Se actualiza mientras escribes." />
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Tamaño de pantalla">
            {DEVICES.map(({ id, label, Icon }) => (
              <Button
                key={id}
                size="sm"
                variant={device === id ? "primary" : "secondary"}
                aria-pressed={device === id}
                onClick={() => setDevice(id)}
                className="px-2.5"
              >
                <Icon aria-hidden="true" />
                {label}
              </Button>
            ))}
          </div>
        </div>
        <EventPreview values={values} device={device} />
        <Button
          variant="link"
          size="sm"
          className="xl:hidden"
          onClick={() => jumpTo("event-form")}
        >
          <FiArrowUp aria-hidden="true" />
          Volver al formulario
        </Button>
      </aside>
    </div>
  );
}
