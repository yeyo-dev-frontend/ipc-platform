import { LoadingList } from "../../molecules/loadingList";
import { useCallback, useEffect, useState } from "react";
import { FiCheck, FiRefreshCw } from "react-icons/fi";
import { Image } from "@ipc/image";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { mediaPreviewUrl, usageLabel as formatUsage } from "../../../helpers/mediaUsage";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { listImages } from "../../../services/images";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Pagination } from "../../molecules/pagination";
import { StatusBanner } from "../../molecules/statusBanner";

function LibraryThumb({ item, selected, disabled, onSelect }) {
  const preview = useImagePreview({ file: null, url: mediaPreviewUrl(item) });
  const firstUsage = item.usages?.[0];
  const usageLabel = firstUsage ? formatUsage(firstUsage) : "Sin usos activos";

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={() => onSelect(item.imageUrl)}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left transition-all focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-55 ${
        selected
          ? "border-blue-light bg-blue/10 ring-2 ring-blue-light/50"
          : "border-line bg-card hover:border-blue-light/55 hover:bg-soft/60"
      }`}
    >
      <div className="relative aspect-4/3 w-full overflow-hidden bg-blue-dark">
        {preview.src ? (
          <Image
            src={preview.src}
            alt={usageLabel}
            className="h-full w-full"
            imageClassName="object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center px-2 text-center font-poppins text-[11px] text-white/75">
            {preview.error ? "Sin vista previa" : "Cargando…"}
          </div>
        )}
        {selected && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-blue text-white shadow"
          >
            <FiCheck className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-1 p-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <Badge
            variant={
              item.isPublished
                ? "success"
                : item.usageCount > 0
                  ? "institutional"
                  : "neutral"
            }
            text={
              item.isPublished
                ? "Pública"
                : item.usageCount > 0
                  ? `En uso (${item.usageCount})`
                  : "Disponible"
            }
            className="px-1.5 py-0 text-[10px]"
          />
        </div>
        <Paragraph variant="inherit" size="inherit" weight="inherit" align="inherit" 
          title={usageLabel}
          className="truncate font-poppins text-[11px] font-medium text-ink"
        >
          {usageLabel}
        </Paragraph>
        <Paragraph variant="inherit" size="inherit" weight="inherit" align="inherit" className="font-poppins text-[10px] text-muted">
          {formatLimaDateTime(item.createdAt)}
        </Paragraph>
      </div>
    </button>
  );
}

export function MediaLibraryBrowser({ selectedUrl, disabled, onSelect }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listImages(page)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "No se pudo cargar la biblioteca de imágenes.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, reloadTick]);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    setReloadTick((value) => value + 1);
  }, []);

  const handlePageChange = useCallback((nextPage) => {
    setLoading(true);
    setPage(nextPage);
  }, []);

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Paragraph
          size="small"
          text="Selecciona una imagen ya subida al servidor para reutilizarla sin duplicar archivos."
          className="text-muted"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || loading}
          onClick={handleRefresh}
        >
          <FiRefreshCw aria-hidden="true" />
          Actualizar
        </Button>
      </div>

      {error && <StatusBanner role="alert" variant="danger" text={error} />}

      {loading && !data && (
        <LoadingList label="Cargando imágenes…" layout="tiles" count={6} />
      )}

      {data && !data.items.length && (
        <Paragraph
          size="small"
          text="Todavía no hay imágenes guardadas en el servidor. Sube la primera desde la pestaña «Desde el equipo»."
          className="py-4 text-center text-muted"
        />
      )}

      {data && data.items.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {data.items.map((item) => (
            <LibraryThumb
              key={item.id}
              item={item}
              selected={selectedUrl === item.imageUrl}
              disabled={disabled}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}

      {data && data.total > 0 && (
        <Pagination
          page={page}
          totalPages={data.totalPages}
          totalItems={data.total}
          pageSize={data.pageSize}
          disabled={disabled || loading}
          onPageChange={handlePageChange}
          itemLabel="imágenes"
          ariaLabel="Paginación de biblioteca de imágenes"
        />
      )}
    </div>
  );
}
