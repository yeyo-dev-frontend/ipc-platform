import { EditorHeader } from "../../molecules/editorHeader";
import { PreviewSourceToggle } from "../../molecules/previewSourceToggle";
import { publicationStatus } from "../../../helpers/contentMeta";
import { useState } from "react";
import { FiEdit3, FiEye, FiRotateCcw } from "react-icons/fi";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { CareerEditor } from "./careerEditor";
import { CareerPreview } from "../../molecules/careers/careerPreview";
import { ErrorBanner } from "../../molecules/errorBanner";
import { StickyActionBar } from "../../molecules/stickyActionBar";
import { useFeedback } from "../../../context/feedbackContext";
import { ContentLiveContext } from "../../../context/contentLiveContext";
import { DraftSectionsContext } from "../../../context/draftSectionsContext";
import { describeChanges, liveContentData } from "../../../helpers/contentChanges";

const careerBadge = (career) =>
  publicationStatus({ published: career.published, hasDraftChanges: career.hasDraftChanges });

// Edición de una carrera abierta: pestañas Editar, Vista previa e Historial,
// marcas por sección y barra fija para guardar o publicar.
export function CareerWorkspace({ manager }) {
  const { confirm } = useFeedback();
  const [view, setView] = useState({ slug: null, source: "draft" });
  const activeSlug = manager.activeCareer?.slug ?? null;
  const { tab, setTab } = manager;
  // Cada carrera muestra primero el borrador en la vista previa.
  const previewSource = view.slug === activeSlug ? view.source : "draft";
  const setPreviewSource = (next) => setView({ slug: activeSlug, source: next });
  const badge = careerBadge(manager.activeCareer);
  const live = liveContentData(manager.activeCareer);
  const canCompareLive = manager.activeCareer.published && Boolean(live);
  async function requestPublish() {
    const details = describeChanges(live, manager.draft);
    const answer = await confirm({
      title: `¿Publicar «${manager.draft.title || manager.activeCareer.slug}» en la web?`,
      message: details.length
        ? "Esto es lo que cambiará en la página de la carrera:"
        : "El editor coincide con lo que ya muestra la web: publicar no cambiará nada visible.",
      details,
      confirmText: "Publicar ahora",
      cancelText: "Seguir editando",
      secondaryText: tab === "edit" ? "Ver vista previa" : undefined,
    });
    if (answer === true) manager.publish();
    else if (answer === "secondary") setTab("preview");
  }
  return (
    <div className="mt-6 space-y-5">
      <EditorHeader
        badges={[
          { variant: badge.variant, text: badge.label },
          { variant: "neutral", text: "Página " + manager.activeCareer.routePath },
        ]}
        dirty={manager.dirty}
        title={manager.draft.title || manager.activeCareer.slug}
        description="Los PDFs oficiales de esta carrera se gestionan en Documentos PDF."
        tabsLabel="Modos de la carrera"
        activeTab={tab}
        busy={manager.busy}
        onTabChange={setTab}
        tabs={[
          { id: "edit", label: "Editar", Icon: FiEdit3 },
          { id: "preview", label: "Vista previa", Icon: FiEye },
        ]}
      />

      <ErrorBanner
        error={manager.error}
        conflict={manager.conflict}
        busy={manager.busy}
        onReload={manager.reload}
      />

      {tab === "preview" && (
        <div className="space-y-4 rounded-xl border border-line bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Title level="h4" text="Vista previa antes de publicar" />
              <Paragraph
                size="sm"
                text={
                  previewSource === "published" && canCompareLive
                    ? "Esto es lo que muestra la web ahora."
                    : manager.dirty
                      ? "Incluye los cambios que aún no has guardado."
                      : "Comprueba cómo se verá la página de la carrera."
                }
              />
            </div>
            {canCompareLive && (
              <PreviewSourceToggle value={previewSource} onChange={setPreviewSource} />
            )}
          </div>

          <CareerPreview
            data={
              previewSource === "published" && canCompareLive ? live : manager.draft
            }
          />

          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={manager.busy}
              onClick={() => setTab("edit")}
            >
              <FiEdit3 aria-hidden="true" />
              Volver a editar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={manager.busy}
              onClick={requestPublish}
            >
              Publicar en la web
            </Button>
          </div>
        </div>
      )}

      {tab === "edit" && (
        <div className="space-y-5 rounded-xl border border-line bg-card p-4 sm:p-5">
          <ContentLiveContext.Provider value={live}>
            <DraftSectionsContext.Provider
              value={{
                live,
                data: manager.draft,
                onChange: manager.updateDraft,
                disabled: manager.busy,
              }}
            >
              <CareerEditor
                data={manager.draft}
                onChange={manager.updateDraft}
                fieldErrors={manager.fieldErrors}
                disabled={manager.busy}
              />
            </DraftSectionsContext.Provider>
          </ContentLiveContext.Provider>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="link"
                size="sm"
                disabled={manager.busy}
                onClick={manager.loadDefaults}
              >
                Volver al texto original del sitio
              </Button>
              {manager.activeCareer.hasDraftChanges && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={manager.busy}
                  onClick={async () => {
                      const accepted = await confirm({
                        tone: "danger",
                        title: "¿Descartar el borrador?",
                        message:
                          "Se borrarán los cambios guardados que aún no están en la web y el editor volverá a la versión publicada (o al texto original del sitio).",
                        confirmText: "Descartar borrador",
                      });
                      if (accepted) await manager.discardDraft();
                    }}
                >
                  <FiRotateCcw aria-hidden="true" />
                  Descartar borrador
                </Button>
              )}
            </div>
          </div>

          <StickyActionBar
            dirty={manager.dirty}
            busy={manager.busy}
            statusText={
              manager.dirty
                ? "Cambios sin guardar"
                : manager.activeCareer.hasDraftChanges
                  ? "Borrador guardado, aún no está en la web"
                  : "Sin cambios: el editor coincide con la web"
            }
            canSave={manager.dirty || manager.activeCareer.version === 0}
            onUndo={manager.resetLocal}
            onSave={manager.saveDraft}
            onPublish={requestPublish}
          />
        </div>
      )}
    </div>
  );
}
