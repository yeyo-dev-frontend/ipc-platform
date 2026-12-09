import { useCallback, useEffect, useState } from "react";
import { FiDownload, FiLock, FiRefreshCw } from "react-icons/fi";
import { readReauth } from "../../../helpers/accountActions";
import {
  closeAuditAccess,
  closeAuditAccessOnExit,
  openAuditAccess,
} from "../../../services/audit";
import { observeLock } from "../../../services/session";
import { ReauthFields } from "../../molecules/auth/reauthFields";
import { AUDIT_CATEGORY_TABS } from "../../../helpers/auditMeta";
import { useAuditManager } from "../../../hooks/useAuditManager";
import { useClockTick } from "../../../hooks/useClockTick";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { AuditEntryRow } from "../../molecules/audit/auditEntryRow";
import { AuditFiltersBar } from "../../molecules/audit/auditFiltersBar";
import { Pagination } from "../../molecules/pagination";
import { StatusBanner } from "../../molecules/statusBanner";
import { TabsBar } from "../../molecules/tabsBar";

// Auditoría muestra accesos y operaciones sensibles: al entrar se pide contraseña +
// código nuevo. El servidor abre una ventana de 15 minutos solo para esta sesión;
// salir del área, el bloqueo por inactividad o el vencimiento la vuelven a cerrar.
export function AuditPanel() {
  const [unlockedUntil, setUnlockedUntil] = useState(null);
  const lose = useCallback(() => setUnlockedUntil(null), []);

  useEffect(() => observeLock((locked) => locked && lose()), [lose]);

  useEffect(() => {
    if (!unlockedUntil) return;
    const timer = setTimeout(lose, Date.parse(unlockedUntil) - Date.now());
    return () => {
      clearTimeout(timer);
    };
  }, [unlockedUntil, lose]);

  const open = Boolean(unlockedUntil);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("pagehide", closeAuditAccessOnExit);
    return () => {
      window.removeEventListener("pagehide", closeAuditAccessOnExit);
      closeAuditAccess().catch(() => {});
    };
  }, [open]);

  if (!unlockedUntil) return <AuditAccessGate onOpened={setUnlockedUntil} />;
  return <AuditRegister onAccessLost={lose} unlockedUntil={unlockedUntil} />;
}

function AuditAccessGate({ onOpened }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      const data = await openAuditAccess(readReauth(new FormData(form)));
      onOpened(data.unlockedUntil);
    } catch (failure) {
      setError(failure.message);
      form.reset();
      setBusy(false);
    }
  }

  return (
    <section className="mt-6">
      <div className="max-w-md rounded-xl border border-line bg-card p-5 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
        <span className="mb-3 grid size-10 place-items-center rounded-full bg-blue-light/12 text-blue-light">
          <FiLock aria-hidden="true" className="size-5" />
        </span>
        <Title level="h3" text="Confirma que eres tú" />
        <Paragraph
          size="sm"
          className="mt-1.5"
          text="Auditoría muestra quién entró al panel y qué cambió. Para verla o exportarla, escribe tu contraseña y un código nuevo del autenticador."
        />
        <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-4">
          <ReauthFields disabled={busy} />
          {error && <StatusBanner variant="danger" role="alert" text={error} />}
          <Button
            type="submit"
            disabled={busy}
            text={busy ? "Comprobando…" : "Ver auditoría"}
          />
        </form>
      </div>
    </section>
  );
}

export function AuditRegister({ onAccessLost, unlockedUntil }) {
  const {
    category,
    actor,
    from,
    to,
    searchInput,
    page,
    list,
    counts,
    actors,
    expandedId,
    hasActiveFilters,
    refreshing,
    exporting,
    error,
    notice,
    setSearchInput,
    selectCategory,
    updateFilter,
    submitSearch,
    resetFilters,
    goToPage,
    toggleEntry,
    refresh,
    exportCsv,
  } = useAuditManager({ onAccessLost });

  const tickMs = useClockTick();
  const serverMs = list?.serverTime ? Date.parse(list.serverTime) : 0;
  const nowMs = Math.max(tickMs, Number.isFinite(serverMs) ? serverMs : 0);

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Title level="h3" text="Registro de auditoría" />
          <Paragraph
            size="sm"
            text="Historial inmutable de accesos, seguridad y operaciones administrativas sin datos sensibles."
            className="mt-0.5"
          />
          {unlockedUntil && (
            <Paragraph
              size="small"
              className="mt-1"
              text={
                "Acceso confirmado hasta las " +
                new Date(unlockedUntil).toLocaleTimeString("es-PE", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hourCycle: "h23",
                  timeZone: "America/Lima",
                }) +
                ". Al salir de Auditoría se vuelve a pedir la clave."
              }
            />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={refreshing || exporting}
            onClick={refresh}
          >
            <FiRefreshCw
              aria-hidden="true"
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Actualizando…" : "Actualizar"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={exporting}
            onClick={exportCsv}
          >
            <FiDownload aria-hidden="true" />
            {exporting ? "Exportando CSV…" : "Exportar CSV"}
          </Button>
        </div>
      </div>

      <TabsBar
        tabs={AUDIT_CATEGORY_TABS}
        active={category}
        counts={counts}
        disabled={exporting}
        ariaLabel="Módulos de auditoría"
        onChange={selectCategory}
      />

      <AuditFiltersBar
        actor={actor}
        from={from}
        to={to}
        searchInput={searchInput}
        actors={actors}
        hasActiveFilters={hasActiveFilters}
        disabled={exporting}
        onSearchInputChange={setSearchInput}
        onSubmitSearch={submitSearch}
        onFilterChange={updateFilter}
        onResetFilters={resetFilters}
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
            text="Actualizar auditoría"
            onClick={refresh}
          />
        </div>
      )}

      {!list && !error && (
        <Paragraph
          role="status"
          text="Cargando registros de auditoría…"
          className="mt-4"
        />
      )}

      {list && !list.entries.length && (
        <div className="mt-4 rounded-xl border border-line bg-card p-4 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
          <Paragraph
            text={
              hasActiveFilters
                ? "No hay eventos de auditoría que coincidan con los filtros aplicados."
                : "Todavía no hay registros en esta categoría."
            }
          />
          {hasActiveFilters && (
            <Button
              variant="link"
              size="sm"
              text="Limpiar filtros"
              className="mt-2"
              onClick={resetFilters}
            />
          )}
        </div>
      )}

      {list && list.entries.length > 0 && (
        <ul className="mt-4 grid grid-cols-1 gap-2">
          {list.entries.map((entry) => (
            <AuditEntryRow
              key={entry.id}
              entry={entry}
              nowMs={nowMs}
              isExpanded={expandedId === entry.id}
              onToggle={toggleEntry}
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
          disabled={exporting}
          onPageChange={goToPage}
          itemLabel="registros"
          ariaLabel="Paginación de auditoría"
        />
      )}
    </section>
  );
}
