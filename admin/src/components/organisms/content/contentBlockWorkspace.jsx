import { useEffect, useRef, useState } from "react";
import {
  FiClock,
  FiEdit3,
  FiEye,
  FiRotateCcw,
} from "react-icons/fi";
import { ContentLiveContext } from "../../../context/contentLiveContext";
import { DraftSectionsContext } from "../../../context/draftSectionsContext";
import {
  countChanges,
  describeChanges,
  liveContentData,
  summarizeChanges,
} from "../../../helpers/contentChanges";
import { contentStatusMeta } from "../../../helpers/contentMeta";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { ActivitiesBlockEditor } from "../../molecules/content/editors/activitiesBlockEditor";
import { AgreementsBlockEditor } from "../../molecules/content/editors/agreementsBlockEditor";
import { AlumniStatsBlockEditor } from "../../molecules/content/editors/alumniStatsBlockEditor";
import { ContactBlockEditor } from "../../molecules/content/editors/contactBlockEditor";
import { FeesBlockEditor } from "../../molecules/content/editors/feesBlockEditor";
import { GraduatesBlockEditor } from "../../molecules/content/editors/graduatesBlockEditor";
import { HeroBlockEditor } from "../../molecules/content/editors/heroBlockEditor";
import { IdentityBlockEditor } from "../../molecules/content/editors/identityBlockEditor";
import { InfrastructureBlockEditor } from "../../molecules/content/editors/infrastructureBlockEditor";
import { PrivacyBlockEditor } from "../../molecules/content/editors/privacyBlockEditor";
import { ProcessBlockEditor } from "../../molecules/content/editors/processBlockEditor";
import { StatsBlockEditor } from "../../molecules/content/editors/statsBlockEditor";
import { TeamBlockEditor } from "../../molecules/content/editors/teamBlockEditor";
import { TimelineBlockEditor } from "../../molecules/content/editors/timelineBlockEditor";
import { WellbeingBlockEditor } from "../../molecules/content/editors/wellbeingBlockEditor";
import { BlockLocations } from "../../molecules/content/blockLocations";
import { ContentChangesSummary } from "../../molecules/content/contentChangesSummary";
import { ContentPreview } from "../../molecules/content/contentPreview";
import { ContentSaveStatus } from "../../molecules/content/contentSaveStatus";
import { ContentRevisionHistory } from "../../molecules/content/contentRevisionHistory";
import { Field } from "../../molecules/field";
import { ErrorBanner } from "../../molecules/errorBanner";
import { StickyActionBar } from "../../molecules/stickyActionBar";
import { TabsBar } from "../../molecules/tabsBar";
import { useFeedback } from "../../../context/feedbackContext";

const EDITORS = {
  "site.contact": ContactBlockEditor,
  "admissions.fees": FeesBlockEditor,
  "home.stats": StatsBlockEditor,
  "admissions.process": ProcessBlockEditor,
  "about.identity": IdentityBlockEditor,
  "home.agreements": AgreementsBlockEditor,
  "about.timeline": TimelineBlockEditor,
  "about.team": TeamBlockEditor,
  "alumni.stats": AlumniStatsBlockEditor,
  "alumni.graduates": GraduatesBlockEditor,
  "studentLife.wellbeing": WellbeingBlockEditor,
  "privacy.policy": PrivacyBlockEditor,
  "home.hero": HeroBlockEditor,
  "studentLife.activities": ActivitiesBlockEditor,
  "studentLife.infrastructure": InfrastructureBlockEditor,
};

export function ContentBlockWorkspace({
  block,
  draft,
  dirty,
  workspaceTab,
  summary,
  revisions,
  revisionsPage,
  busy,
  error,
  conflict,
  fieldErrors,
  notice,
  onSummaryChange,
  onTabChange,
  onDraftChange,
  onSaveDraft,
  onPublish,
  onDiscardDraft,
  onRestoreRevision,
  onRevisionsPageChange,
  onReload,
  onResetLocal,
  onLoadDefaults,
}) {
  const [previewSource, setPreviewSource] = useState("draft");
  const { confirm, notify } = useFeedback();

  // Los resultados se avisan con un aviso flotante, visible desde cualquier
  // punto del formulario.
  useEffect(() => {
    if (notice) notify({ text: notice });
  }, [notice, notify]);
  useEffect(() => {
    if (error) notify({ text: error, tone: "danger" });
  }, [error, notify]);

  const editorRef = useRef(null);

  useEffect(() => {
    if (workspaceTab !== "edit" || Object.keys(fieldErrors || {}).length === 0)
      return;
    const target = editorRef.current?.querySelector(
      '[aria-invalid="true"], [role="alert"]',
    );
    if (!target) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    target.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "center",
    });
    const focusable = target.matches("input, textarea, select")
      ? target
      : target.closest("div")?.querySelector("input, textarea, select, button");
    focusable?.focus({ preventScroll: true });
  }, [fieldErrors, workspaceTab]);

  const Editor = EDITORS[block.key];
  const status = contentStatusMeta(block);
  const canCompareLive = Boolean(block.publishedData);
  const live = liveContentData(block);
  const pending = countChanges(summarizeChanges(live, draft));
  const differences =
    pending === 1 ? "1 diferencia con la web" : `${pending} diferencias con la web`;
  const barStatus = dirty
    ? `Cambios sin guardar · ${differences}`
    : pending > 0
      ? `Borrador guardado · ${differences}`
      : "Sin cambios: el editor coincide con la web";

  // Publicar siempre pasa por un resumen de lo que cambiará en la web.
  async function requestPublish() {
    const details = describeChanges(live, draft);
    const note = summary.trim();
    const answer = await confirm({
      title: `¿Publicar «${block.title}» en la web?`,
      message: details.length
        ? "Esto es lo que cambiará en la web pública:"
        : "El editor coincide con lo que ya muestra la web: publicar no cambiará nada visible.",
      details,
      note: note
        ? `Nota para el historial: «${note}»`
        : "Sin nota para el historial. Puedes escribirla en «Resumen breve» antes de publicar.",
      confirmText: "Publicar ahora",
      cancelText: "Seguir editando",
      secondaryText: "Ver vista previa",
    });
    if (answer === true) onPublish();
    else if (answer === "secondary") onTabChange("preview");
  }
  const previewData =
    previewSource === "published" && canCompareLive
      ? block.publishedData
      : draft;

  return (
    <div className="mt-6 space-y-5">
      <div className="rounded-xl border border-line bg-card p-4 sm:p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="institutional" text={block.sectionLabel} />
              <Badge variant={status.variant} text={status.label} />
              {dirty && (
                <Badge
                  variant="warning"
                  text="Cambios sin guardar en memoria"
                />
              )}
            </div>
            <Title level="h3" text={block.title} />
            <Paragraph
              size="sm"
              className="max-w-3xl"
              text={block.description}
            />
          </div>
          <BlockLocations blockKey={block.key} pages={block.pages} />
        </div>

        <TabsBar
          className="mt-5"
          ariaLabel="Modos del bloque de contenido"
          active={workspaceTab}
          disabled={busy}
          onChange={onTabChange}
          tabs={[
            { id: "edit", label: "Editar", Icon: FiEdit3 },
            { id: "preview", label: "Vista previa", Icon: FiEye },
            {
              id: "history",
              label: "Historial",
              Icon: FiClock,
              count: block.revisionCount,
            },
          ]}
        />
      </div>

      <ErrorBanner
        error={error}
        conflict={conflict}
        busy={busy}
        onReload={onReload}
      />

      {workspaceTab === "edit" && Editor && (
        <div className="space-y-5 rounded-xl border border-line bg-card p-4 sm:p-5">
          <ContentSaveStatus block={block} dirty={dirty} />
          <ContentChangesSummary live={live} draft={draft} />

          <div ref={editorRef} className="space-y-5">
            <ContentLiveContext.Provider value={live}>
              <DraftSectionsContext.Provider
                value={{ live, data: draft, onChange: onDraftChange, disabled: busy }}
              >
                <Editor
                  data={draft}
                  onChange={onDraftChange}
                  fieldErrors={fieldErrors}
                  disabled={busy}
                />
              </DraftSectionsContext.Provider>
            </ContentLiveContext.Provider>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-line pt-5">
            <Field
              label="Resumen breve para el historial (opcional al publicar)"
              value={summary}
              onChange={(event) => onSummaryChange(event.target.value)}
              disabled={busy}
              placeholder="Ej. Actualización de tarifas y horarios 2027"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  disabled={busy}
                  onClick={onLoadDefaults}
                >
                  Cargar textos base
                </Button>

                {block.hasDraftChanges && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={busy}
                    onClick={async () => {
                      const accepted = await confirm({
                        tone: "danger",
                        title: "¿Descartar el borrador?",
                        message:
                          "Se borrarán los cambios guardados que aún no están en la web y el editor volverá a la versión publicada (o al contenido base).",
                        confirmText: "Descartar borrador",
                      });
                      if (accepted) await onDiscardDraft();
                    }}
                  >
                    <FiRotateCcw aria-hidden="true" />
                    Descartar borrador
                  </Button>
                )}
              </div>
            </div>
          </div>

          <StickyActionBar
            dirty={dirty}
            busy={busy}
            statusText={barStatus}
            canSave={dirty || block.version === 0}
            onUndo={onResetLocal}
            onSave={onSaveDraft}
            onPublish={requestPublish}
          />
        </div>
      )}

      {workspaceTab === "preview" && (
        <div className="space-y-4 rounded-xl border border-line bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Title level="h4" text="Vista previa antes de publicar" />
              <Paragraph
                size="sm"
                text="Comprueba cómo se muestran los textos con el formato del sitio público."
              />
            </div>

            {canCompareLive && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={previewSource === "draft" ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => setPreviewSource("draft")}
                >
                  Borrador actual
                </Button>
                <Button
                  type="button"
                  variant={
                    previewSource === "published" ? "primary" : "secondary"
                  }
                  size="sm"
                  onClick={() => setPreviewSource("published")}
                >
                  Publicado v{block.publishedVersion}
                </Button>
              </div>
            )}
          </div>

          <ContentPreview blockKey={block.key} data={previewData} />

          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => onTabChange("edit")}
            >
              <FiEdit3 aria-hidden="true" />
              Volver a editar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={requestPublish}
            >
              Publicar en la web
            </Button>
          </div>
        </div>
      )}

      {workspaceTab === "history" && (
        <ContentRevisionHistory
          blockKey={block.key}
          revisions={revisions}
          page={revisionsPage}
          live={live}
          busy={busy}
          onPageChange={onRevisionsPageChange}
          onRestore={onRestoreRevision}
        />
      )}
    </div>
  );
}
