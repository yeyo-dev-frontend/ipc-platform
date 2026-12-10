import { LoadingList } from "../../molecules/loadingList";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAreaCrumb } from "../../../context/areaCrumbContext";
import { FiFileText } from "react-icons/fi";
import { CONTENT_SECTION_TABS } from "../../../helpers/contentMeta";
import { useContentManager } from "../../../hooks/useContentManager";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { ContentBlockCard } from "../../molecules/content/contentBlockCard";
import { StatusBanner } from "../../molecules/statusBanner";
import { TabsBar } from "../../molecules/tabsBar";
import { ContentBlockWorkspace } from "./contentBlockWorkspace";

export function ContentPanel() {
  const manager = useContentManager();
  const [params] = useSearchParams();
  // El escritorio enlaza a /contenido?borradores=1 para ver solo lo pendiente.
  const [onlyDrafts, setOnlyDrafts] = useState(params.get("borradores") === "1");
  useAreaCrumb(manager.activeBlock?.title);

  if (manager.blockLoading) {
    return (
      <Paragraph
        role="status"
        text="Abriendo el bloque…"
        className="mt-6"
      />
    );
  }

  if (manager.activeBlock && manager.draft) {
    return (
      <ContentBlockWorkspace
        block={manager.activeBlock}
        draft={manager.draft}
        dirty={manager.dirty}
        workspaceTab={manager.workspaceTab}
        summary={manager.summary}
        revisions={manager.revisions}
        revisionsPage={manager.revisionsPage}
        busy={manager.busy}
        error={manager.error}
        conflict={manager.conflict}
        fieldErrors={manager.fieldErrors}
        notice={manager.notice}
        onSummaryChange={manager.setSummary}
        onTabChange={manager.changeWorkspaceTab}
        onDraftChange={manager.updateDraft}
        onSaveDraft={manager.saveDraft}
        onPublish={manager.publish}
        onDiscardDraft={manager.discardDraft}
        onRestoreRevision={manager.restoreRevision}
        onRevisionsPageChange={manager.goToRevisionsPage}
        onReload={manager.reloadActiveBlock}
        onResetLocal={manager.resetLocalEdits}
        onLoadDefaults={manager.loadDefaultsIntoDraft}
      />
    );
  }

  const items = manager.catalog?.items ?? [];
  const draftsInSection = items.filter((item) => item.hasDraftChanges).length;
  const visibleItems = onlyDrafts
    ? items.filter((item) => item.hasDraftChanges)
    : items;

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Title level="h3" text="Bloques institucionales editables" />
          <Paragraph
            size="sm"
            className="mt-0.5 max-w-3xl"
            text="Edita los textos e imágenes del sitio. Nada cambia en la web hasta que pulses «Publicar en la web»."
          />
        </div>

        {manager.catalog?.counts && (
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={manager.catalog.counts.all > 0 && manager.catalog.counts.published === manager.catalog.counts.all ? "success" : "neutral"}
              text={`${manager.catalog.counts.published} de ${manager.catalog.counts.all} publicados`}
            />
            {manager.catalog.counts.withDrafts > 0 && (
              <Badge
                variant="warning"
                text={`${manager.catalog.counts.withDrafts} con borrador sin publicar`}
              />
            )}
          </div>
        )}
      </div>

      <TabsBar
        className="mt-4"
        ariaLabel="Filtrar bloques por sección"
        active={manager.section}
        counts={manager.catalog?.counts}
        disabled={manager.loading || manager.busy}
        onChange={manager.selectSection}
        tabs={CONTENT_SECTION_TABS}
      />

      {manager.notice && (
        <StatusBanner
          role="status"
          variant="success"
          text={manager.notice}
          className="mt-4"
        />
      )}

      {manager.error && (
        <div role="alert" className="mt-4 space-y-2">
          <StatusBanner variant="danger" text={manager.error} />
          <Button
            type="button"
            variant="link"
            text="Reintentar"
            onClick={manager.reloadActiveBlock}
          />
        </div>
      )}

      {manager.loading && !manager.catalog && (
        <LoadingList label="Cargando bloques de contenido…" layout="grid" count={6} />
      )}

      {manager.catalog && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Paragraph
            size="sm"
            text={
              onlyDrafts
                ? `Mostrando ${visibleItems.length} bloque(s) con borrador sin publicar.`
                : `Mostrando ${visibleItems.length} bloque(s).`
            }
          />
          <Button
            type="button"
            variant={onlyDrafts ? "primary" : "secondary"}
            size="sm"
            aria-pressed={onlyDrafts}
            disabled={manager.loading}
            onClick={() => setOnlyDrafts((value) => !value)}
          >
            <FiFileText aria-hidden="true" />
            Solo borradores sin publicar ({draftsInSection})
          </Button>
        </div>
      )}

      {manager.catalog && onlyDrafts && visibleItems.length === 0 && (
        <StatusBanner
          className="mt-4"
          text="No hay borradores pendientes en esta sección: todo lo guardado ya está publicado."
        />
      )}

      {manager.catalog && (
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleItems.map((block) => (
            <ContentBlockCard
              key={block.key}
              block={block}
              disabled={manager.busy}
              onOpen={manager.openBlock}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
