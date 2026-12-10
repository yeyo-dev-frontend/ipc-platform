import { useEffect, useState } from "react";
import { useUnsavedChanges } from "../context/unsavedChangesContext";
import {
  deleteCampaign,
  discardCampaignChanges,
  finishCampaign,
  getCurrentCampaign,
  listCampaignHistory,
  publishCampaign,
  publishCampaignChanges,
  unpublishCampaign,
} from "../services/admissionCampaigns";
import { useFeedback } from "../context/feedbackContext";

export function useAdmissionCampaigns() {
  const { confirmExit } = useUnsavedChanges();
  const { confirm } = useFeedback();
  const [tab, setTab] = useState("current");
  const [historyPage, setHistoryPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const currentKey = `current:${revision}`;
  const historyKey = `history:${historyPage}:${revision}`;

  const [currentFetched, setCurrentFetched] = useState({
    key: "",
    data: null,
    error: "",
  });
  const [historyFetched, setHistoryFetched] = useState({
    key: "",
    data: null,
    error: "",
  });

  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentCampaign()
      .then((data) => {
        if (active) setCurrentFetched({ key: currentKey, data, error: "" });
      })
      .catch((failure) => {
        if (active)
          setCurrentFetched({
            key: currentKey,
            data: null,
            error: failure.message,
          });
      });
    return () => {
      active = false;
    };
  }, [currentKey]);

  useEffect(() => {
    if (tab !== "history") return;
    let active = true;
    listCampaignHistory(historyPage)
      .then((data) => {
        if (active) setHistoryFetched({ key: historyKey, data, error: "" });
      })
      .catch((failure) => {
        if (active)
          setHistoryFetched({
            key: historyKey,
            data: null,
            error: failure.message,
          });
      });
    return () => {
      active = false;
    };
  }, [tab, historyPage, historyKey]);

  const currentLoaded = currentFetched.key === currentKey;
  const currentData = currentLoaded ? currentFetched.data : null;
  const campaign = currentData?.campaign ?? null;
  const historyCount = currentData?.historyCount ?? null;

  const historyData =
    historyFetched.key === historyKey ? historyFetched.data : null;

  const error =
    actionError ||
    (tab === "current"
      ? currentLoaded
        ? currentFetched.error
        : ""
      : historyFetched.key === historyKey
        ? historyFetched.error
        : "");

  function refresh() {
    setEditor(null);
    setActionError("");
    setRevision((value) => value + 1);
  }

  async function selectTab(nextTab) {
    if (busy || nextTab === tab || !(await confirmExit())) return;
    setEditor(null);
    setActionError("");
    setNotice("");
    setTab(nextTab);
  }

  async function openCreate(template = null) {
    if (busy || campaign || !(await confirmExit())) return;
    setActionError("");
    setNotice("");
    setTab("current");
    setEditor({ mode: "create", template });
  }

  async function openEdit() {
    if (busy || !campaign || !(await confirmExit())) return;
    setActionError("");
    setNotice("");
    setEditor((current) =>
      current?.mode === "edit" ? null : { mode: "edit", campaign },
    );
  }

  function closeEditor() {
    setEditor(null);
  }

  async function requestConfirm(kind) {
    if (busy || !(await confirmExit())) return;
    setEditor(null);
    setActionError("");
    setNotice("");
    const finishing = kind === "finish";
    const accepted = await confirm({
      tone: "danger",
      title: finishing
        ? `¿Finalizar «${campaign.title}»?`
        : `¿Descartar el borrador «${campaign.title}»?`,
      message: finishing
        ? "Dejará de mostrarse en la página de Admisión y pasará al Historial, de solo lectura. Así queda libre el espacio para preparar la siguiente convocatoria."
        : "El borrador se borrará para siempre. No afecta a la web porque no está publicado.",
      confirmText: finishing ? "Finalizar y archivar" : "Descartar borrador",
    });
    if (!accepted) return;
    if (finishing) await confirmFinish();
    else await confirmDelete();
  }

  function goToHistoryPage(nextPage) {
    if (busy || nextPage < 1) return;
    setActionError("");
    setHistoryPage(nextPage);
  }

  async function publish() {
    if (busy || !campaign || campaign.status !== "draft" || !(await confirmExit()))
      return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await publishCampaign(campaign);
      setNotice(
        "Convocatoria publicada. Ya es visible para los postulantes en la página de Admisión.",
      );
      refresh();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function unpublish() {
    if (busy || !campaign || campaign.status !== "published" || !(await confirmExit()))
      return;
    const accepted = await confirm({
      tone: "danger",
      title: "¿Retirar la convocatoria de la web?",
      message:
        "Dejará de mostrarse en la página de Admisión y volverá a borrador hasta que la publiques de nuevo.",
      note: campaign.pendingChanges
        ? "Los cambios sin publicar pasarán al borrador."
        : undefined,
      confirmText: "Pasar a borrador",
    });
    if (!accepted) return;
    setEditor(null);
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await unpublishCampaign(campaign);
      setNotice(
        "Convocatoria pasada a borrador. Dejó de mostrarse en la web hasta que vuelvas a publicarla.",
      );
      refresh();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function runPendingAction(publishing) {
    if (busy || !campaign?.pendingChanges || !(await confirmExit())) return;
    const accepted = await confirm({
      tone: publishing ? undefined : "danger",
      title: publishing
        ? "¿Publicar los cambios de la convocatoria?"
        : "¿Descartar los cambios sin publicar?",
      message: publishing
        ? "La página de Admisión mostrará la nueva versión en cuanto confirmes."
        : "Se perderán los cambios guardados sin publicar. La web sigue igual.",
      confirmText: publishing ? "Publicar cambios" : "Descartar cambios",
    });
    if (!accepted) return;
    setEditor(null);
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await (publishing ? publishCampaignChanges : discardCampaignChanges)(
        campaign,
      );
      setNotice(
        publishing
          ? "Cambios publicados en la página de Admisión."
          : "Cambios descartados. La convocatoria queda como está publicada.",
      );
      refresh();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmFinish() {
    if (busy || !campaign) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await finishCampaign(campaign);
      setNotice(
        `Convocatoria «${campaign.title}» finalizada y movida al Historial. Ya puedes preparar la siguiente convocatoria cuando corresponda.`,
      );
      setHistoryPage(1);
      refresh();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (busy || !campaign || campaign.status !== "draft") return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await deleteCampaign(campaign);
      setNotice(`Borrador «${campaign.title}» descartado.`);
      refresh();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return {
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
    confirmFinish,
    confirmDelete,
    publishChanges: () => runPendingAction(true),
    discardChanges: () => runPendingAction(false),
    refresh,
  };
}
