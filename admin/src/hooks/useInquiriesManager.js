import { useCallback, useEffect, useState } from "react";
import { useUnsavedChanges } from "../context/unsavedChangesContext";
import { triggerFileDownload } from "../helpers/fileDownload";
import {
  inquiryStatusNotice,
  matchesInquiryView,
} from "../helpers/inquiryMeta";
import {
  addInquiryNote,
  assignInquiry,
  claimInquiry,
  exportInquiriesCsv,
  listInquiries,
  listInquiryAssignees,
  updateInquiryStatus,
} from "../services/inquiries";
import { useAutoRefresh } from "./useAutoRefresh";
import { useInquiryDetail } from "./useInquiryDetail";

export function useInquiriesManager(admin) {
  const { confirmExit } = useUnsavedChanges();
  const [status, setStatus] = useState("new");
  const [career, setCareer] = useState("all");
  const [shift, setShift] = useState("all");
  const [assigned, setAssigned] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  const queryKey = JSON.stringify({
    page,
    status,
    career,
    shift,
    assigned,
    q: query,
  });
  const [fetched, setFetched] = useState({
    queryKey: "",
    refreshTick: -1,
    list: null,
    error: "",
  });
  const [counts, setCounts] = useState(null);
  const [assignees, setAssignees] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [detailRevision, setDetailRevision] = useState(0);

  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    listInquiries({ page, status, career, shift, assigned, q: query })
      .then((data) => {
        if (!current) return;
        setFetched({ queryKey, refreshTick, list: data, error: "" });
        if (data.counts) setCounts(data.counts);
      })
      .catch((failure) => {
        if (!current) return;
        setFetched((prev) => ({
          queryKey,
          refreshTick,
          list: prev.queryKey === queryKey ? prev.list : null,
          error: failure.message,
        }));
      });
    return () => {
      current = false;
    };
  }, [page, status, career, shift, assigned, query, queryKey, refreshTick]);

  useEffect(() => {
    let current = true;
    listInquiryAssignees()
      .then((data) => {
        if (current && Array.isArray(data?.assignees))
          setAssignees(data.assignees);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  const { detail, detailLoading, detailError } = useInquiryDetail(
    expandedId,
    detailRevision,
  );

  const silentRefresh = useCallback(() => {
    setRefreshTick((value) => value + 1);
  }, []);

  useAutoRefresh(silentRefresh, {
    intervalMs: 30_000,
    paused: busy || exporting || Boolean(expandedId),
  });

  const isSameQuery = fetched.queryKey === queryKey;
  const list = isSameQuery ? fetched.list : null;
  const refreshing = Boolean(
    isSameQuery && list && fetched.refreshTick !== refreshTick,
  );
  const error = actionError || (isSameQuery ? fetched.error : "");
  const hasActiveFilters = Boolean(
    career !== "all" || shift !== "all" || assigned !== "all" || query,
  );

  function resetViewFeedback() {
    setExpandedId(null);
    setActionError("");
    setNotice("");
    setPage(1);
  }

  function refresh() {
    setActionError("");
    setRefreshTick((value) => value + 1);
    if (expandedId) setDetailRevision((value) => value + 1);
  }

  function retryDetail() {
    if (expandedId) setDetailRevision((value) => value + 1);
  }

  async function selectStatusTab(nextStatus) {
    if (busy || nextStatus === status || !(await confirmExit())) return;
    resetViewFeedback();
    setStatus(nextStatus);
  }

  async function updateFilter(field, value) {
    if (busy || !(await confirmExit())) return;
    resetViewFeedback();
    if (field === "career") setCareer(value);
    else if (field === "shift") setShift(value);
    else if (field === "assigned") setAssigned(value);
  }

  async function applySearch(text) {
    const trimmed = text.trim();
    if (busy || trimmed === query || !(await confirmExit())) return;
    resetViewFeedback();
    setQuery(trimmed);
  }

  // Búsqueda al escribir: espera a que se deje de teclear un momento.
  const pendingSearch = searchInput.trim() !== query;
  useEffect(() => {
    if (!pendingSearch) return undefined;
    const timer = setTimeout(() => applySearch(searchInput), 400);
    return () => clearTimeout(timer);
    // applySearch cambia en cada render; basta con reaccionar al texto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, pendingSearch]);

  function submitSearch(event) {
    event.preventDefault();
    applySearch(searchInput);
  }

  async function resetFilters() {
    if (busy || !(await confirmExit())) return;
    resetViewFeedback();
    setCareer("all");
    setShift("all");
    setAssigned("all");
    setSearchInput("");
    setQuery("");
  }

  async function goToPage(nextPage) {
    if (busy || nextPage < 1 || !(await confirmExit())) return;
    setExpandedId(null);
    setActionError("");
    setPage(nextPage);
  }

  async function toggleDetail(id) {
    if (busy || !(await confirmExit())) return;
    setActionError("");
    setExpandedId((current) => (current === id ? null : id));
  }

  function openInProgressFocus(inquiryId) {
    if (status !== "all" && status !== "in_progress") {
      setStatus("in_progress");
      setPage(1);
    }
    if (assigned === "unassigned") {
      setAssigned("all");
      setPage(1);
    }
    setExpandedId(inquiryId);
    setDetailRevision((value) => value + 1);
    setRefreshTick((value) => value + 1);
  }

  function syncAfterMutation(original, updated) {
    if (!matchesInquiryView(updated, { status, assigned }, admin?.id)) {
      if (expandedId === original.id) setExpandedId(null);
      if (list?.inquiries.length === 1 && page > 1) {
        setPage((current) => current - 1);
        return;
      }
      setRefreshTick((value) => value + 1);
      return;
    }
    setRefreshTick((value) => value + 1);
    if (expandedId === original.id) setDetailRevision((value) => value + 1);
  }

  async function mutateInquiry(inquiry, task) {
    if (busy || !(await confirmExit())) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await task();
    } catch (failure) {
      setActionError(failure.message);
      if (failure.status === 409) {
        setRefreshTick((value) => value + 1);
        if (expandedId === inquiry.id) setDetailRevision((value) => value + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  function claim(inquiry) {
    return mutateInquiry(inquiry, async () => {
      const updated = await claimInquiry(inquiry);
      if (inquiry.status === "new") {
        setNotice(
          "Consulta tomada y abierta en En seguimiento. Ya puedes responder por WhatsApp o Gmail.",
        );
        openInProgressFocus(updated.id);
      } else {
        setNotice("Consulta asignada a tu cuenta.");
        syncAfterMutation(inquiry, updated);
      }
    });
  }

  function assign(inquiry, nextAssigneeId) {
    const assigneeId = nextAssigneeId || null;
    if (assigneeId === (inquiry.assignedToId ?? null)) return;
    return mutateInquiry(inquiry, async () => {
      const updated = await assignInquiry(inquiry, assigneeId);
      if (!assigneeId) setNotice("Responsable retirado de la consulta.");
      else if (inquiry.status === "new" && updated.status === "in_progress")
        setNotice("Responsable asignado. La consulta pasó a En seguimiento.");
      else setNotice("Responsable actualizado.");
      syncAfterMutation(inquiry, updated);
    });
  }

  function changeStatus(inquiry, nextStatus) {
    if (nextStatus === inquiry.status) return;
    return mutateInquiry(inquiry, async () => {
      const updated = await updateInquiryStatus(inquiry, nextStatus);
      setNotice(inquiryStatusNotice(inquiry.status, updated.status));
      if (
        updated.status === "in_progress" &&
        (inquiry.status === "resolved" || inquiry.status === "archived")
      ) {
        openInProgressFocus(updated.id);
      } else {
        syncAfterMutation(inquiry, updated);
      }
    });
  }

  function runAction(inquiry, action) {
    if (action.type === "claim") return claim(inquiry);
    if (action.type === "status") return changeStatus(inquiry, action.nextStatus);
  }

  async function createNote(inquiryId, body) {
    const trimmed = body.trim();
    if (!trimmed) return;
    setActionError("");
    setNotice("");
    const note = await addInquiryNote(inquiryId, trimmed);
    if (note.autoAdvanced) {
      setNotice(
        note.autoAssigned
          ? "Nota guardada. La consulta pasó automáticamente a En seguimiento y quedó asignada a tu cuenta."
          : "Nota guardada. La consulta pasó automáticamente a En seguimiento.",
      );
      if (status === "new" || (assigned === "unassigned" && note.autoAssigned)) {
        setExpandedId(null);
        if (list?.inquiries.length === 1 && page > 1) {
          setPage((current) => current - 1);
          return note;
        }
        setRefreshTick((value) => value + 1);
        return note;
      }
    } else {
      setNotice("Nota interna guardada.");
    }
    setDetailRevision((value) => value + 1);
    setRefreshTick((value) => value + 1);
    return note;
  }

  async function exportCsv() {
    if (busy || exporting) return;
    setExporting(true);
    setActionError("");
    setNotice("");
    try {
      const { blob, filename } = await exportInquiriesCsv({
        status,
        career,
        shift,
        assigned,
        q: query,
      });
      triggerFileDownload(blob, filename);
      setNotice("Archivo CSV descargado con los filtros actuales.");
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setExporting(false);
    }
  }

  return {
    status,
    career,
    shift,
    assigned,
    searchInput,
    query,
    page,
    list,
    counts,
    assignees,
    expandedId,
    detail,
    detailLoading,
    detailError,
    hasActiveFilters,
    busy,
    refreshing,
    exporting,
    error,
    notice,
    setSearchInput,
    selectStatusTab,
    updateFilter,
    submitSearch,
    resetFilters,
    goToPage,
    toggleDetail,
    retryDetail,
    refresh,
    assign,
    runAction,
    createNote,
    exportCsv,
  };
}
