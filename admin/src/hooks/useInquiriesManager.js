import { useEffect, useState } from "react";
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
import { useInquiryFilters } from "./useInquiryFilters";
import { useListQuery } from "./useListQuery";
import { useInquiryDetail } from "./useInquiryDetail";

// Bandeja de consultas: filtros (useInquiryFilters), lista paginada (useListQuery),
// detalle desplegado y acciones (tomar, asignar, cambiar estado, notas, CSV).
export function useInquiriesManager(admin) {
  const { confirmExit } = useUnsavedChanges();
  const [expandedId, setExpandedId] = useState(null);
  const [detailRevision, setDetailRevision] = useState(0);
  const [assignees, setAssignees] = useState([]);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const filters = useInquiryFilters({
    canChange: async () => !busy && (await confirmExit()),
    onChange: () => {
      setExpandedId(null);
      setActionError("");
      setNotice("");
    },
  });
  const { status, career, shift, assigned, query, page } = filters;
  const listQuery = useListQuery(listInquiries, filters.params);
  const { list, counts } = listQuery;
  const refreshList = listQuery.refresh;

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

  useAutoRefresh(refreshList, {
    intervalMs: 30_000,
    paused: busy || exporting || Boolean(expandedId),
  });

  const refreshing = listQuery.refreshing;
  const error = actionError || listQuery.error;

  function refresh() {
    setActionError("");
    refreshList();
    if (expandedId) setDetailRevision((value) => value + 1);
  }

  function retryDetail() {
    if (expandedId) setDetailRevision((value) => value + 1);
  }

  async function toggleDetail(id) {
    if (busy || !(await confirmExit())) return;
    setActionError("");
    setExpandedId((current) => (current === id ? null : id));
  }

  function openInProgressFocus(inquiryId) {
    filters.focusInProgress();
    setExpandedId(inquiryId);
    setDetailRevision((value) => value + 1);
    refreshList();
  }

  function syncAfterMutation(original, updated) {
    if (!matchesInquiryView(updated, { status, assigned }, admin?.id)) {
      if (expandedId === original.id) setExpandedId(null);
      if (list?.inquiries.length === 1 && page > 1) {
        filters.setPage((current) => current - 1);
        return;
      }
      refreshList();
      return;
    }
    refreshList();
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
        refreshList();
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
          filters.setPage((current) => current - 1);
          return note;
        }
        refreshList();
        return note;
      }
    } else {
      setNotice("Nota interna guardada.");
    }
    setDetailRevision((value) => value + 1);
    refreshList();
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
    searchInput: filters.searchInput,
    query,
    page,
    list,
    counts,
    assignees,
    expandedId,
    detail,
    detailLoading,
    detailError,
    hasActiveFilters: filters.hasActiveFilters,
    busy,
    refreshing,
    exporting,
    error,
    notice,
    setSearchInput: filters.setSearchInput,
    selectStatusTab: filters.selectStatusTab,
    updateFilter: filters.updateFilter,
    submitSearch: filters.submitSearch,
    resetFilters: filters.resetFilters,
    goToPage: filters.goToPage,
    toggleDetail,
    retryDetail,
    refresh,
    assign,
    runAction,
    createNote,
    exportCsv,
  };
}
