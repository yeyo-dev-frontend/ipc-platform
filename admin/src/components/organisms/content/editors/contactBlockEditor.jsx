import { fieldErrorFor } from "../../../../helpers/contentMeta";
import { Paragraph } from "../../../atoms/paragraph";
import { Title } from "../../../atoms/titles";
import { Field } from "../../../molecules/field";
import { SectionChanges } from "../../../molecules/content/sectionChanges";

export function ContactBlockEditor({ data, onChange, fieldErrors, disabled }) {
  const setField = (name) => (event) => {
    const value = event.target.value;
    onChange((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Sede y horarios de atención" />
            <SectionChanges fields={["address", "mapsUrl", "headerSchedule", "shiftsLabel", "scheduleDays", "scheduleHours"]} />
          </div>
          <Paragraph
            size="sm"
            text="Se muestran en la barra superior y en el pie de página."
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="Dirección institucional"
            value={data.address}
            onChange={setField("address")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "address")}
          />
          <Field
            label="Enlace de Google Maps (https://)"
            type="url"
            value={data.mapsUrl}
            onChange={setField("mapsUrl")}
            disabled={disabled}
            placeholder="https://maps.app.goo.gl/..."
            errorMessage={fieldErrorFor(fieldErrors, "mapsUrl")}
          />
          <Field
            label="Horario breve (barra superior)"
            value={data.headerSchedule}
            onChange={setField("headerSchedule")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "headerSchedule")}
          />
          <Field
            label="Turnos de estudio (pie de página)"
            value={data.shiftsLabel}
            onChange={setField("shiftsLabel")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "shiftsLabel")}
          />
          <Field
            label="Días de atención (pie de página)"
            value={data.scheduleDays}
            onChange={setField("scheduleDays")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "scheduleDays")}
          />
          <Field
            label="Rango horario (pie de página)"
            value={data.scheduleHours}
            onChange={setField("scheduleHours")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "scheduleHours")}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Canales de contacto y Q10" />
            <SectionChanges fields={["phone", "whatsappNumber", "email", "q10Url"]} />
          </div>
          <Paragraph
            size="sm"
            text="WhatsApp se usa en el botón flotante y en el pie de página."
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="Teléfono visible (opcional)"
            value={data.phone}
            onChange={setField("phone")}
            disabled={disabled}
            placeholder="946 795 283"
            errorMessage={fieldErrorFor(fieldErrors, "phone")}
          />
          <Field
            label="Número de WhatsApp con código de país"
            value={data.whatsappNumber}
            onChange={setField("whatsappNumber")}
            disabled={disabled}
            placeholder="51946795283"
            errorMessage={fieldErrorFor(fieldErrors, "whatsappNumber")}
          />
          <Field
            label="Correo institucional (opcional)"
            type="email"
            value={data.email}
            onChange={setField("email")}
            disabled={disabled}
            placeholder="informes@ipc.edu.pe"
            errorMessage={fieldErrorFor(fieldErrors, "email")}
          />
          <Field
            label="URL de acceso a Q10 (https://)"
            type="url"
            value={data.q10Url}
            onChange={setField("q10Url")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "q10Url")}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-soft/40 p-3.5 sm:p-4">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <Title level="h4" text="Redes sociales" />
            <SectionChanges fields={["facebookUrl", "instagramUrl", "tiktokUrl"]} />
          </div>
          <Paragraph
            size="sm"
            text="Deja vacío cualquier enlace que no desees mostrar en el pie de página."
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field
            label="Facebook (https://)"
            type="url"
            value={data.facebookUrl}
            onChange={setField("facebookUrl")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "facebookUrl")}
          />
          <Field
            label="Instagram (https://)"
            type="url"
            value={data.instagramUrl}
            onChange={setField("instagramUrl")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "instagramUrl")}
          />
          <Field
            label="TikTok (https://)"
            type="url"
            value={data.tiktokUrl}
            onChange={setField("tiktokUrl")}
            disabled={disabled}
            errorMessage={fieldErrorFor(fieldErrors, "tiktokUrl")}
          />
        </div>
      </section>
    </div>
  );
}
