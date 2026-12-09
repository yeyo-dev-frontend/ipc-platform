import { useEffect, useState } from "react";
import { useFeedback } from "../context/feedbackContext";
import {
  deleteEvent,
  discardEventChanges,
  listEvents,
  publishEventChanges,
  setPublication,
} from "../services/events";
import { useUnsavedChanges } from "../context/unsavedChangesContext";

export function useEventsManager() {
  const { confirmExit } = useUnsavedChanges();
  const { confirm } = useFeedback();
  const [scope, setScope] = useState("published");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const requestKey = `${page}:${scope}:${revision}`;
  const [fetched, setFetched] = useState({ key: "", list: null, error: "" });
  const [counts, setCounts] = useState(null);
  const [operation, setOperation] = useState(null);
  const [historyEvent, setHistoryEvent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    listEvents(page, scope)
      .then((data) => {
        if (current) {
          setFetched({ key: requestKey, list: data, error: "" });
          if (data.counts) setCounts(data.counts);
        }
      })
      .catch((failure) => {
        if (current)
          setFetched({ key: requestKey, list: null, error: failure.message });
      });
    return () => {
      current = false;
    };
  }, [page, scope, requestKey]);

  const list = fetched.key === requestKey ? fetched.list : null;
  const error =
    actionError || (fetched.key === requestKey ? fetched.error : "");

  function closePanels() {
    setOperation(null);
    setHistoryEvent(null);
  }

  function refresh(nextScope) {
    closePanels();
    setActionError("");
    if (nextScope && nextScope !== scope) {
      setScope(nextScope);
      setPage(1);
      return;
    }
    setRevision((value) => value + 1);
  }

  async function selectTab(nextScope) {
    if (busy || nextScope === scope || !(await confirmExit())) return;
    closePanels();
    setActionError("");
    setNotice("");
    setPage(1);
    setScope(nextScope);
  }

  async function goToPage(nextPage) {
    if (busy || !(await confirmExit())) return;
    closePanels();
    setActionError("");
    setPage(nextPage);
  }

  async function openScheduleAction(event, action) {
    if (busy || !(await confirmExit())) return;
    setHistoryEvent(null);
    setNotice("");
    setOperation((current) =>
      current?.event.id === event.id && current?.action === action
        ? null
        : { event, action },
    );
  }

  async function openHistory(event) {
    if (busy || !(await confirmExit())) return;
    setOperation(null);
    setHistoryEvent((current) => (current?.id === event.id ? null : event));
  }

  async function openDeleteConfirm(event) {
    if (busy || !(await confirmExit())) return;
    setOperation(null);
    setHistoryEvent(null);
    setNotice("");
    const accepted = await confirm({
      tone: "danger",
      title: `¿Eliminar «${event.title}»?`,
      message:
        "Se borrarán el borrador y su historial de cambios. No afecta a la web porque no está publicado.",
      confirmText: "Eliminar definitivamente",
    });
    if (accepted) await confirmDelete(event);
  }

  async function togglePublication(event) {
    if (busy || !(await confirmExit())) return;
    if (
      event.published &&
      !(await confirm({
        tone: "danger",
        title: `¿Retirar «${event.title}» de la web?`,
        message:
          "Dejará de verse en la agenda pública y pasará a la pestaña Borradores, donde podrás volver a publicarlo o eliminarlo.",
        note: event.pendingChanges
          ? "Los cambios sin publicar pasarán al borrador."
          : undefined,
        confirmText: "Retirar de la web",
      }))
    )
      return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await setPublication(event);
      setNotice(
        event.published
          ? "Evento retirado a Borradores. Desde ahí puedes editarlo, volver a publicarlo o eliminarlo."
          : "Evento publicado en la web.",
      );
      if (scope !== "all" && list?.events.length === 1 && page > 1) {
        closePanels();
        setPage((current) => current - 1);
      } else {
        refresh();
      }
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function runPendingAction(event, publish) {
    if (busy || !(await confirmExit())) return;
    const accepted = await confirm({
      tone: publish ? undefined : "danger",
      title: publish
        ? `¿Publicar los cambios de «${event.title}»?`
        : `¿Descartar los cambios de «${event.title}»?`,
      message: publish
        ? "La web mostrará la nueva versión del evento en cuanto confirmes."
        : "Se perderán los cambios guardados sin publicar. La web sigue igual.",
      confirmText: publish ? "Publicar cambios" : "Descartar cambios",
    });
    if (!accepted) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await (publish ? publishEventChanges : discardEventChanges)(event);
      setNotice(
        publish
          ? "Cambios publicados en la web."
          : "Cambios descartados. El evento queda como está publicado.",
      );
      refresh();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete(event) {
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await deleteEvent(event);
      setNotice(`Borrador «${event.title}» eliminado definitivamente.`);
      if (list?.events.length === 1 && page > 1) {
        closePanels();
        setPage((current) => current - 1);
      } else {
        refresh();
      }
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return {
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
    publishChanges: (event) => runPendingAction(event, true),
    discardChanges: (event) => runPendingAction(event, false),
  };
}
