import { LoadingList } from "../../molecules/loadingList";
import { surfaceClass } from "../../../helpers/surface";
import { FiArchive, FiImage, FiPlus } from "react-icons/fi";
import { useAdmissionCampaigns } from "../../../hooks/useAdmissionCampaigns";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { CampaignHistoryCard } from "../../molecules/admissions/campaignHistoryCard";
import { CurrentCampaignCard } from "./currentCampaignCard";
import { Pagination } from "../../molecules/pagination";
import { StatusBanner } from "../../molecules/statusBanner";
import { TabsBar } from "../../molecules/tabsBar";
import { CampaignForm } from "./campaignForm";

export function AdmissionCampaignsPanel() {
  const {
    tab,
    campaign,
    currentLoaded,
    historyCount,
    historyPage,
    historyData,
    editor,
    busy,
    error,
    notice,
    setNotice,
    selectTab,
    openCreate,
    openEdit,
    closeEditor,
    requestConfirm,
    goToHistoryPage,
    publish,
    unpublish,
    publishChanges,
    discardChanges,
    refresh,
  } = useAdmissionCampaigns();

  const creating = editor?.mode === "create";
  const editing = editor?.mode === "edit";

  return (
    <section className="mt-6">
      <div>
        <Title level="h3" text="Convocatoria única de admisión" />
        <Paragraph
          size="sm"
          text="Hay una convocatoria vigente a la vez. Al terminar el examen pasa al Historial."
          className="mt-0.5 max-w-3xl"
        />
      </div>

      <TabsBar
        className="mt-4"
        ariaLabel="Vistas de convocatoria"
        active={tab}
        disabled={busy}
        onChange={selectTab}
        tabs={[
          {
            id: "current",
            label: "Convocatoria vigente",
            Icon: FiImage,
            count: currentLoaded ? (campaign ? 1 : 0) : null,
          },
          {
            id: "history",
            label: "Historial",
            Icon: FiArchive,
            count: historyCount,
          },
        ]}
      />

      {notice && (
        <StatusBanner
          role="status"
          variant="success"
          text={notice}
          className="mt-4"
        />
      )}

      {error && (
        <div role="alert" className="mt-4">
          <StatusBanner variant="danger" text={error} />
          <Button
            variant="link"
            text="Actualizar vista"
            onClick={refresh}
          />
        </div>
      )}

      {tab === "current" && (
        <>
          {!currentLoaded && !error && (
            <LoadingList label="Cargando convocatoria vigente…" count={1} />
          )}

          {currentLoaded && !campaign && !creating && (
            <div className={surfaceClass({ className: "mt-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center" })}>
              <div className="space-y-1">
                <Title level="h4" text="Sin convocatoria activa en este momento" />
                <Paragraph
                  size="sm"
                  className="max-w-xl"
                  text="Mientras no publiques una convocatoria, la página de Admisión muestra el aviso institucional «Próxima convocatoria por confirmar»."
                />
                {Boolean(historyCount) && (
                  <Paragraph
                    size="sm"
                    className="text-xs"
                    text="También puedes reutilizar textos de una convocatoria anterior desde la pestaña Historial."
                  />
                )}
              </div>
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={() => openCreate(null)}
              >
                <FiPlus aria-hidden="true" />
                Preparar nueva convocatoria
              </Button>
            </div>
          )}

          {creating && (
            <CampaignForm
              key={editor.template?.id ?? "new"}
              campaign={null}
              template={editor.template}
              onCancel={closeEditor}
              onSaved={() => {
                setNotice(
                  "Borrador guardado. Revísalo abajo y pulsa «Publicar en la web» cuando esté listo.",
                );
                refresh();
              }}
            />
          )}

          {currentLoaded && campaign && (
            <CurrentCampaignCard
              campaign={campaign}
              busy={busy}
              isEditing={editing}
              onEdit={openEdit}
              onCancelEdit={closeEditor}
              onSavedEdit={(wasPublished) => {
                setNotice(
                  wasPublished
                    ? "Cambios guardados sin publicar. Revísalos y pulsa «Publicar cambios» cuando estén listos."
                    : "Borrador de convocatoria actualizado.",
                );
                refresh();
              }}
              onPublish={publish}
              onUnpublish={unpublish}
              onPublishChanges={publishChanges}
              onDiscardChanges={discardChanges}
              onRequestConfirm={requestConfirm}
            />
          )}
        </>
      )}

      {tab === "history" && (
        <>
          {!historyData && !error && (
            <LoadingList label="Cargando convocatorias anteriores…" count={2} />
          )}

          {historyData && !historyData.campaigns.length && (
            <div className={surfaceClass({ className: "mt-4" })}>
              <Paragraph text="Todavía no hay convocatorias finalizadas en el historial." />
            </div>
          )}

          {historyData && historyData.campaigns.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 gap-3">
              {historyData.campaigns.map((item) => (
                <CampaignHistoryCard
                  key={item.id}
                  campaign={item}
                  canUseAsBase={currentLoaded && !campaign}
                  busy={busy}
                  onUseAsBase={(selected) => openCreate(selected)}
                />
              ))}
            </ul>
          )}

          {historyData && (
            <Pagination
              page={historyPage}
              totalPages={historyData.totalPages}
              totalItems={historyData.total}
              pageSize={historyData.pageSize}
              disabled={busy}
              onPageChange={goToHistoryPage}
              itemLabel="convocatorias"
              ariaLabel="Paginación de historial de convocatorias"
            />
          )}
        </>
      )}
    </section>
  );
}
