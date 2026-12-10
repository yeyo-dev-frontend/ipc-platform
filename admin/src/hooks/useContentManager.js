import { useCallback, useEffect, useState } from "react";
import { useDraftGuard } from "../context/unsavedChangesContext";
import {
  areContentValuesEqual,
  cloneContentData,
} from "../helpers/contentMeta";
import { formatLimaTime } from "../helpers/eventDates";
import { ensureItemKeys } from "../helpers/itemKeys";
import {
  discardContentDraft,
  getContentBlock,
  publishContentBlock,
  restoreContentRevision,
  saveContentDraft,
} from "../services/content";
import { useActionStatus } from "./useActionStatus";
import { useContentCatalog } from "./useContentCatalog";
import { useContentRevisions } from "./useContentRevisions";
import { segmentFromTab, tabFromSegment, useSubRoute } from "./useSubRoute";

// Contenido institucional: catálogo, bloque abierto (según la URL), borrador local
// y acciones guardar / publicar / descartar / restaurar.
export function useContentManager() {
  const [section, setSection] = useState("all");
  const [selectedKey, setSelectedKey] = useState(null);
  const [activeBlock, setActiveBlock] = useState(null);
  const [draft, setDraft] = useState(null);
  const [summary, setSummary] = useState("");
  const status = useActionStatus({ conflictCode: "CONTENT_CONFLICT" });
  const { setError, setNotice, setFieldErrors, clear, run } = status;
  const content = useContentCatalog(section, setError);

  // La URL manda: /contenido/<bloque>/<pestaña>.
  const { segments, go, pathFor } = useSubRoute("/contenido");
  const [urlKey = null, tabSegment = ""] = segments;
  const workspaceTab = tabFromSegment(tabSegment);
  const isOpen = Boolean(urlKey && urlKey === selectedKey && activeBlock);
  const history = useContentRevisions(
    selectedKey,
    isOpen && workspaceTab === "history",
    setError,
  );

  const [previousKey, setPreviousKey] = useState(urlKey);
  if (previousKey !== urlKey) {
    setPreviousKey(urlKey);
    if (!urlKey) {
      // Al volver a la lista: lo no guardado se descarta, se limpian los avisos y
      // se refrescan los contadores del catálogo.
      setSelectedKey(null);
      setActiveBlock(null);
      setDraft(null);
      setSummary("");
      history.reset();
      clear();
      content.refresh();
    }
  }

  const dirty = Boolean(
    isOpen && draft && !areContentValuesEqual(draft, activeBlock.draftData),
  );
  // Cambiar de pestaña dentro del mismo bloque no pide confirmación.
  useDraftGuard(dirty, status.busy, isOpen ? pathFor([urlKey]) : null);

  const resetHistory = history.reset;
  useEffect(() => {
    if (!urlKey || urlKey === selectedKey) return;
    let cancelled = false;
    getContentBlock(urlKey)
      .then((block) => {
        if (cancelled) return;
        setSelectedKey(urlKey);
        setActiveBlock(block);
        setDraft(cloneContentData(block.draftData));
        setSummary("");
        resetHistory();
        clear();
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "No se pudo abrir el bloque seleccionado.");
        go([], { replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [urlKey, selectedKey, go, resetHistory, clear, setError]);

  const openBlock = useCallback((key) => go([key]), [go]);

  const changeWorkspaceTab = useCallback(
    (nextTab) => {
      if (urlKey) go([urlKey, segmentFromTab(nextTab)], { replace: true });
    },
    [urlKey, go],
  );

  const selectSection = useCallback(
    (nextSection) => {
      setSection(nextSection);
      setNotice("");
    },
    [setNotice],
  );

  const updateDraft = useCallback(
    (updater) => {
      setFieldErrors({});
      setNotice("");
      setDraft((current) =>
        ensureItemKeys(
          typeof updater === "function" ? updater(current) : updater,
        ),
      );
    },
    [setFieldErrors, setNotice],
  );

  const replaceInCatalog = content.replaceBlock;
  const applyServerBlock = useCallback(
    (block) => {
      setActiveBlock(block);
      setDraft(cloneContentData(block.draftData));
      setFieldErrors({});
      replaceInCatalog(block);
    },
    [replaceInCatalog, setFieldErrors],
  );

  const saveDraft = () =>
    activeBlock &&
    draft &&
    run(async () => {
      const updated = await saveContentDraft(
        activeBlock.key,
        activeBlock.version,
        draft,
      );
      applyServerBlock(updated);
      const at = formatLimaTime(updated.updatedAt || Date.now()).replace(
        /\.$/,
        "",
      );
      return `Borrador guardado a las ${at}. La web no cambia hasta que pulses «Publicar en la web».`;
    }, "No se pudo guardar el borrador.");

  const publish = () =>
    activeBlock &&
    draft &&
    run(async () => {
      const { block, revision } = await publishContentBlock(
        activeBlock.key,
        activeBlock.version,
        draft,
        summary.trim(),
      );
      applyServerBlock(block);
      setSummary("");
      history.reset();
      return `Cambios publicados en la web (versión ${revision.revisionNumber}).`;
    }, "No se pudo publicar el bloque.");

  const discardDraft = () =>
    activeBlock &&
    run(async () => {
      applyServerBlock(
        await discardContentDraft(activeBlock.key, activeBlock.version),
      );
      return "Se descartó el borrador pendiente.";
    }, "No se pudo descartar el borrador.");

  const restoreRevision = (revisionNumber) =>
    activeBlock &&
    run(async () => {
      const { block, revision } = await restoreContentRevision(
        activeBlock.key,
        revisionNumber,
        activeBlock.version,
      );
      applyServerBlock(block);
      await history.load(activeBlock.key, 1);
      return `Se recuperó la versión ${revisionNumber} como nueva versión ${revision.revisionNumber}.`;
    }, "No se pudo restaurar la revisión.");

  const reloadActiveBlock = () => {
    if (!selectedKey) return content.refresh();
    return run(async () => {
      applyServerBlock(await getContentBlock(selectedKey));
      if (workspaceTab === "history")
        await history.load(selectedKey, history.page);
    }, "No se pudo recargar el bloque.");
  };

  const resetLocalEdits = () => {
    if (!activeBlock) return;
    setDraft(cloneContentData(activeBlock.draftData));
    setFieldErrors({});
    setError("");
  };

  const loadDefaultsIntoDraft = () => {
    if (!activeBlock) return;
    setDraft(cloneContentData(activeBlock.defaultData));
    setFieldErrors({});
    setNotice(
      "Se cargó el texto original del sitio en el editor. Guarda el borrador o publica para aplicarlo.",
    );
  };

  return {
    section,
    catalog: content.catalog,
    selectedKey,
    activeBlock: isOpen ? activeBlock : null,
    conflict: status.conflict,
    blockLoading: Boolean(urlKey && !isOpen),
    draft,
    dirty,
    workspaceTab,
    summary,
    revisions: history.revisions,
    revisionsPage: history.page,
    loading: content.loading,
    busy: status.busy,
    error: status.error,
    fieldErrors: status.fieldErrors,
    notice: status.notice,
    setSummary,
    selectSection,
    openBlock,
    changeWorkspaceTab,
    updateDraft,
    saveDraft,
    publish,
    discardDraft,
    restoreRevision,
    goToRevisionsPage: (page) => selectedKey && history.load(selectedKey, page),
    reloadActiveBlock,
    resetLocalEdits,
    loadDefaultsIntoDraft,
  };
}
