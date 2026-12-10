import { useState } from "react";
import { useDraftGuard } from "../../../context/unsavedChangesContext";
import {
  buildCampaignPayload,
  initialCampaignFormState,
  validateCampaignForm,
} from "../../../helpers/campaignFormState";
import {
  createCampaign,
  editCampaign,
} from "../../../services/admissionCampaigns";
import { uploadImage } from "../../../services/images";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { Field } from "../../molecules/field";
import { StatusBanner } from "../../molecules/statusBanner";
import { TextareaField } from "../../molecules/textareaField";
import { CampaignBannerField } from "./campaignBannerField";

export function CampaignForm({
  campaign = null,
  template = null,
  inline = false,
  onCancel,
  onSaved,
}) {
  const [initial] = useState(() => initialCampaignFormState(campaign, template));
  const [form, setForm] = useState(initial);
  const [file, setFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isEditing = Boolean(campaign?.id);
  const isPublished = campaign?.status === "published";
  const dirty =
    Boolean(file) ||
    Object.keys(initial).some((key) => form[key] !== initial[key]);
  const confirmExit = useDraftGuard(dirty, busy);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  }

  async function handleCancel() {
    if (busy || !(await confirmExit())) return;
    onCancel();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const localErrors = validateCampaignForm(form);
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError("Revisa los campos marcados antes de guardar.");
      return;
    }

    setBusy(true);
    setError("");
    setFieldErrors({});
    try {
      let bannerUrl = null;
      if (form.imageMode === "upload") {
        bannerUrl = file
          ? (await uploadImage(file)).imageUrl
          : form.savedLocalUrl || null;
      } else if (form.imageMode === "library") {
        bannerUrl = form.savedLocalUrl || null;
      } else {
        bannerUrl = form.externalUrl.trim() || null;
      }

      const payload = buildCampaignPayload(form, initial, campaign, bannerUrl);
      if (isEditing) await editCampaign(campaign, payload);
      else await createCampaign(payload);
      onSaved(isPublished);
    } catch (failure) {
      setError(failure.message);
      if (failure.fields) {
        const mapped = {};
        for (const [key, messages] of Object.entries(failure.fields)) {
          const first = Array.isArray(messages) ? messages[0] : messages;
          if (first) mapped[key] = first;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={
        inline
          ? "space-y-5"
          : "mt-4 space-y-5 rounded-xl border border-line bg-card p-5 shadow-card sm:p-6"
      }
    >
      <div>
        <Title
          level="h4"
          text={
            isPublished
              ? "Editar convocatoria publicada"
              : isEditing
                ? "Editar borrador de convocatoria"
                : template
                  ? `Nueva convocatoria (basada en «${template.eyebrow}»)`
                  : "Preparar nueva convocatoria de admisión"
          }
        />
        <Paragraph
          size="sm"
          text={
            isPublished
              ? "Los cambios se guardan como pendientes: la página de Admisión sigue mostrando la versión actual hasta que pulses «Publicar cambios»."
              : "Completa la información de la izquierda, la fecha del examen y el afiche completo. Se guardará como borrador único hasta que decidas publicarla."
          }
          className="mt-1"
        />
      </div>

      {error && <StatusBanner role="alert" variant="danger" text={error} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Etiqueta de campaña"
          value={form.eyebrow}
          maxLength={80}
          disabled={busy}
          errorMessage={fieldErrors.eyebrow}
          placeholder="Ej. Admisión 2027-I"
          onChange={(event) => setField("eyebrow", event.target.value)}
        />
        <Field
          label="Fecha y hora del examen (Lima)"
          type="datetime-local"
          value={form.examDateInput}
          disabled={busy}
          errorMessage={fieldErrors.examDate}
          onChange={(event) => setField("examDateInput", event.target.value)}
        />
      </div>

      <Paragraph
        size="sm"
        className="-mt-2 text-xs"
        text="Al terminar el día del examen en hora de Lima, la convocatoria se cerrará automáticamente y pasará al Historial."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Título principal"
          value={form.title}
          maxLength={140}
          disabled={busy}
          errorMessage={fieldErrors.title}
          placeholder="Examen de admisión"
          onChange={(event) => setField("title", event.target.value)}
        />
        <Field
          label="Etiqueta de fecha personalizada (opcional)"
          value={form.examDateLabel}
          maxLength={80}
          disabled={busy}
          errorMessage={fieldErrors.examDateLabel}
          placeholder="Si la dejas vacía, se genera sola desde la fecha"
          onChange={(event) => setField("examDateLabel", event.target.value)}
        />
      </div>

      <TextareaField
        label="Introducción destacada"
        value={form.introduction}
        rows={2}
        maxLength={400}
        disabled={busy}
        errorMessage={fieldErrors.introduction}
        onChange={(event) => setField("introduction", event.target.value)}
      />

      <TextareaField
        label="Descripción de la convocatoria"
        value={form.description}
        rows={3}
        maxLength={1000}
        disabled={busy}
        errorMessage={fieldErrors.description}
        onChange={(event) => setField("description", event.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field
          label="Título de orientación"
          value={form.guidanceTitle}
          maxLength={120}
          disabled={busy}
          errorMessage={fieldErrors.guidanceTitle}
          onChange={(event) => setField("guidanceTitle", event.target.value)}
        />
        <Field
          label="Texto del botón principal"
          value={form.ctaLabel}
          maxLength={60}
          disabled={busy}
          errorMessage={fieldErrors.ctaLabel}
          placeholder="Quiero orientación"
          onChange={(event) => setField("ctaLabel", event.target.value)}
        />
        <div className="sm:col-span-3">
          <TextareaField
            label="Mensaje de orientación"
            value={form.guidance}
            rows={2}
            maxLength={400}
            disabled={busy}
            errorMessage={fieldErrors.guidance}
            onChange={(event) => setField("guidance", event.target.value)}
          />
        </div>
      </div>

      <CampaignBannerField
        mode={form.imageMode}
        file={file}
        url={form.externalUrl}
        savedUrl={form.savedLocalUrl}
        alt={form.bannerAlt}
        disabled={busy}
        errorMessage={fieldErrors.bannerUrl}
        onModeChange={(nextMode) => {
          setField("imageMode", nextMode);
          setFieldErrors((prev) => ({ ...prev, bannerUrl: "" }));
        }}
        onFileSelect={(chosen) => {
          setFile(chosen);
          setFieldErrors((prev) => ({ ...prev, bannerUrl: "" }));
        }}
        onLibrarySelect={(selectedUrl) => {
          setFile(null);
          setField("savedLocalUrl", selectedUrl);
          setFieldErrors((prev) => ({ ...prev, bannerUrl: "" }));
        }}
        onUrlChange={(nextUrl) => setField("externalUrl", nextUrl)}
        onAltChange={(nextAlt) => setField("bannerAlt", nextAlt)}
        onClear={() => {
          setFile(null);
          setForm((prev) => ({
            ...prev,
            externalUrl: "",
            savedLocalUrl: "",
          }));
        }}
        onError={(message) =>
          setFieldErrors((prev) => ({ ...prev, bannerUrl: message }))
        }
      />

      <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          text="Cancelar"
          disabled={busy}
          onClick={handleCancel}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          text={
            busy
              ? "Guardando…"
              : isPublished
                ? "Guardar cambios pendientes"
                : "Guardar borrador"
          }
          disabled={busy}
        />
      </div>
    </form>
  );
}
