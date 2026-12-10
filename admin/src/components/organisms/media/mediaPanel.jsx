import { LoadingList } from "../../molecules/loadingList";
import { FiRefreshCw, FiSearch } from "react-icons/fi";
import { Input } from "../../atoms/input";
import { TabsBar } from "../../molecules/tabsBar";
import { useMediaManager } from "../../../hooks/useMediaManager";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { LocalImageInput } from "../../molecules/media/localImageInput";
import { MediaAssetCard } from "../../molecules/media/mediaAssetCard";
import { Pagination } from "../../molecules/pagination";
import { StatusBanner } from "../../molecules/statusBanner";

export function MediaPanel() {
  const media = useMediaManager();
  const { data, loading, busyId, error, notice } = media;
  const busy = Boolean(busyId);

  return (
    <div className="mt-6 grid grid-cols-1 gap-6">
      <section
        aria-labelledby="media-upload-title"
        className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-card p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center"
      >
        <div className="space-y-1.5">
          <Title id="media-upload-title" level="h3" className="text-lg leading-snug" text="Subir una imagen" />
          <Paragraph
            size="sm"
            text="Queda en la Biblioteca para usarla en todo el panel. Si nadie la usa, se borra sola a los pocos días."
          />
        </div>
        <LocalImageInput
          file={null}
          disabled={busy}
          onSelect={media.upload}
          onError={media.setError}
        />
      </section>

      {error && <StatusBanner role="alert" variant="danger" text={error} />}
      {notice && <StatusBanner variant="success" text={notice} />}

      <section aria-labelledby="media-library-title" className="grid grid-cols-1 gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Title id="media-library-title" level="h3" className="text-lg leading-snug" text="Biblioteca" />
            <Paragraph
              size="sm"
              text={
                data
                  ? `${data.total} ${data.total === 1 ? "imagen" : "imágenes"}${
                      media.query ? ` para «${media.query}»` : ""
                    } · las más recientes primero`
                  : "Imágenes guardadas en el servidor"
              }
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || loading}
            onClick={media.reload}
          >
            <FiRefreshCw aria-hidden="true" />
            Actualizar
          </Button>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TabsBar
            className="mt-0"
            ariaLabel="Filtrar imágenes por uso"
            active={media.usage}
            disabled={busy}
            onChange={media.changeUsage}
            tabs={[
              { id: "all", label: "Todas" },
              { id: "used", label: "En uso" },
              { id: "unused", label: "Sin usar" },
            ]}
          />
          <div role="search" className="relative w-full md:max-w-sm">
            <FiSearch
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <Input
              type="search"
              value={media.searchInput}
              onChange={(event) => media.setSearchInput(event.target.value)}
              placeholder="Buscar por dónde se usa (evento, carrera, bloque…)"
              aria-label="Buscar imágenes por dónde se usan"
              maxLength={100}
              className="min-h-11 py-1.5 pl-9 text-base sm:min-h-10 sm:text-sm"
            />
          </div>
        </div>

        {loading && !data && (
          <LoadingList label="Cargando biblioteca de imágenes…" layout="tiles" count={8} />
        )}

        {data && !data.items.length && (
          <Paragraph
            size="sm"
            className="rounded-xl border border-dashed border-line px-4 py-10 text-center"
            text={
              media.query || media.usage !== "all"
                ? "Ninguna imagen coincide con el filtro o la búsqueda."
                : "Todavía no hay imágenes en el servidor. Sube la primera desde el recuadro de arriba."
            }
          />
        )}

        {data && data.items.length > 0 && (
          <div
            aria-busy={loading}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {data.items.map((item) => (
              <MediaAssetCard
                key={item.id + (item.replacedAt || "")}
                item={item}
                busy={busyId === item.id}
                disabled={busy && busyId !== item.id}
                onReplace={media.replace}
                onRemove={media.remove}
                onError={media.setError}
              />
            ))}
          </div>
        )}

        {data && data.total > 0 && (
          <Pagination
            page={media.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            pageSize={data.pageSize}
            disabled={busy || loading}
            onPageChange={media.changePage}
            itemLabel="imágenes"
            ariaLabel="Paginación de la biblioteca de medios"
          />
        )}
      </section>
    </div>
  );
}
