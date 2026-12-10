import { LoadingList } from "../../molecules/loadingList";
import { surfaceClass } from "../../../helpers/surface";
import { FiPlus } from "react-icons/fi";
import { useEventsManager } from "../../../hooks/useEventsManager";
import { useSubRoute } from "../../../hooks/useSubRoute";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { EventCard } from "./eventCard";
import { Pagination } from "../../molecules/pagination";
import { StatusBanner } from "../../molecules/statusBanner";
import { TabsBar } from "../../molecules/tabsBar";
import { EventEditor } from "./eventEditor";

const EVENT_TABS = [
  { id: "published", label: "Publicados" },
  { id: "drafts", label: "Borradores" },
  { id: "past", label: "Finalizados" },
  { id: "all", label: "Todos" },
];

const EMPTY_MESSAGES = {
  published: "No hay eventos publicados vigentes en este momento.",
  drafts: "No hay borradores guardados.",
  past: "Todavía no hay eventos finalizados.",
  all: "Todavía no hay eventos en esta página.",
};

export function EventsPanel() {
  const {
    scope,
    page,
    list,
    counts,
    operation,
    historyEvent,
    busy,
    error,
    notice,
    setNotice,
    setOperation,
    setHistoryEvent,
    refresh,
    selectTab,
    goToPage,
    openScheduleAction,
    openHistory,
    openDeleteConfirm,
    togglePublication,
    publishChanges,
    discardChanges,
  } = useEventsManager();

  // /eventos/nuevo y /eventos/<id>/editar abren el editor con vista previa.
  const { segments, go } = useSubRoute("/eventos");
  const [first, second] = segments;
  const editorId = first === "nuevo" ? null : second === "editar" ? first : undefined;

  if (editorId !== undefined) {
    return (
      <EventEditor
        eventId={editorId}
        onCancel={() => go([])}
        onSaved={(saved) => {
          if (!editorId) {
            setNotice("Borrador guardado en la pestaña Borradores.");
            refresh("drafts");
          } else {
            setNotice(
              saved?.published
                ? "Cambios guardados sin publicar. Revisa y pulsa «Publicar cambios» cuando estén listos."
                : "Borrador guardado.",
            );
            refresh();
          }
          go([]);
        }}
      />
    );
  }

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Title level="h3" text="Agenda institucional" />
          <Paragraph
            size="sm"
            text="Organiza publicaciones vigentes, borradores y eventos finalizados."
            className="mt-0.5"
          />
        </div>
        <Button disabled={busy} onClick={() => go(["nuevo"])}>
          <FiPlus aria-hidden="true" />
          Crear evento
        </Button>
      </div>

      <TabsBar
        tabs={EVENT_TABS}
        active={scope}
        counts={counts}
        disabled={busy}
        ariaLabel="Organización de eventos"
        onChange={selectTab}
      />

      {notice && (
        <StatusBanner
          role="status"
          variant="success"
          text={notice}
          className="mt-5"
        />
      )}
      {error && (
        <div role="alert" className="mt-5">
          <StatusBanner variant="danger" text={error} />
          <Button
            variant="link"
            text="Actualizar lista"
            onClick={() => refresh()}
          />
        </div>
      )}
      {!list && !error && (
        <LoadingList label="Cargando eventos…" className="mt-5" />
      )}
      {list && !list.events.length && (
        <div className={surfaceClass({ className: "mt-5" })}>
          <Paragraph text={EMPTY_MESSAGES[scope] ?? EMPTY_MESSAGES.all} />
        </div>
      )}
      {list && list.events.length > 0 && (
        <ul className="mt-5 grid grid-cols-1 gap-4">
          {list.events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              busy={busy}
              activeAction={
                operation?.event.id === event.id ? operation.action : null
              }
              isShowingHistory={historyEvent?.id === event.id}
              onEdit={(item) => go([item.id, "editar"])}
              onScheduleAction={openScheduleAction}
              onCancelSchedule={() => setOperation(null)}
              onSavedSchedule={() => {
                setNotice("Situación del evento actualizada.");
                refresh();
              }}
              onToggleHistory={openHistory}
              onCloseHistory={() => setHistoryEvent(null)}
              onDelete={openDeleteConfirm}
              onTogglePublication={togglePublication}
              onPublishChanges={publishChanges}
              onDiscardChanges={discardChanges}
            />
          ))}
        </ul>
      )}
      {list && (
        <Pagination
          page={page}
          totalPages={list.totalPages}
          totalItems={list.total}
          pageSize={list.pageSize}
          disabled={busy}
          onPageChange={goToPage}
          itemLabel="eventos"
          ariaLabel="Paginación de eventos"
        />
      )}
    </section>
  );
}
