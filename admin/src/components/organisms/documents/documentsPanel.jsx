import { LoadingList } from "../../molecules/loadingList";
import { useCallback, useEffect, useState } from "react";
import {
  deleteDocumentDraft,
  discardPendingDocument,
  fetchDocumentBlob,
  listDocuments,
  publishDocument,
  unpublishDocument,
  updateDocumentMetadata,
  uploadDocumentPdf,
} from "../../../services/documents";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { DocumentPreviewDialog } from "../../molecules/documents/documentPreviewDialog";
import { DocumentSlotCard } from "../../molecules/documents/documentSlotCard";
import { StatusBanner } from "../../molecules/statusBanner";
import { TabsBar } from "../../molecules/tabsBar";

const CATEGORY_TABS = [
  { id: "all", label: "Todos" },
  { id: "careers", label: "Carreras" },
  { id: "alumni", label: "Titulación y egresados" },
];

export function DocumentsPanel() {
  const [category, setCategory] = useState("all");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listDocuments(category)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "No se pudo cargar la lista de documentos.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, reloadTick]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((value) => value + 1);
  }, []);

  const runAction = useCallback(async (slotKey, fn, successMessage) => {
    setBusyKey(slotKey);
    setError("");
    setNotice("");
    try {
      await fn();
      setNotice(successMessage);
      setReloadTick((value) => value + 1);
      return true;
    } catch (err) {
      setError(err.message || "No se pudo completar la operación.");
      return false;
    } finally {
      setBusyKey("");
    }
  }, []);

  const handlePreview = useCallback(async (doc, { pending = false } = {}) => {
    setBusyKey(doc.slotKey);
    setError("");
    try {
      const blob = await fetchDocumentBlob(
        pending ? doc.pendingFileUrl : doc.fileUrl,
      );
      const pdf =
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], { type: "application/pdf" });
      setPreview({
        title: pending ? `${doc.title} (nueva versión)` : doc.title,
        url: URL.createObjectURL(pdf),
      });
    } catch (err) {
      setError(err.message || "No se pudo abrir la vista previa del PDF.");
    } finally {
      setBusyKey("");
    }
  }, []);

  const closePreview = useCallback(() => setPreview(null), []);

  // Libera la URL del PDF al cerrar la vista previa o salir del panel.
  useEffect(() => {
    if (!preview) return undefined;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Title level="h3" text="Documentos PDF oficiales" />
          <Paragraph
            size="sm"
            className="mt-0.5 max-w-3xl"
            text="PDFs oficiales de planes de estudio, mallas y titulación. Cada archivo aparece en la web cuando pulsas «Publicar»."
          />
        </div>

        {data?.counts && (
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={data.counts.all > 0 && data.counts.published === data.counts.all ? "success" : "neutral"}
              text={`${data.counts.published} de ${data.counts.all} publicados`}
            />
            {data.counts.drafts > 0 && (
              <Badge
                variant="warning"
                text={`${data.counts.drafts} en borrador`}
              />
            )}
          </div>
        )}
      </div>

      <TabsBar
        className="mt-4"
        ariaLabel="Filtrar documentos por categoría"
        active={category}
        counts={data?.counts}
        disabled={Boolean(busyKey)}
        onChange={(next) => {
          setLoading(true);
          setCategory(next);
          setNotice("");
        }}
        tabs={CATEGORY_TABS}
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
        <div role="alert" className="mt-4 space-y-2">
          <StatusBanner variant="danger" text={error} />
          <Button
            type="button"
            variant="link"
            text="Actualizar lista"
            onClick={refresh}
          />
        </div>
      )}

      {loading && !data && (
        <LoadingList label="Cargando documentos…" count={3} />
      )}

      {data && (
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.items.map((doc) => (
            <DocumentSlotCard
              key={doc.slotKey}
              doc={doc}
              busy={busyKey === doc.slotKey}
              onUpload={(slotKey, file) =>
                runAction(
                  slotKey,
                  () => uploadDocumentPdf(slotKey, file),
                  doc.published
                    ? `Nueva versión subida para «${doc.title}». La web sigue mostrando la actual hasta que la publiques.`
                    : `PDF subido correctamente en «${doc.pageLabel} · ${doc.title}».`,
                )
              }
              onSaveMeta={(item, meta) =>
                runAction(
                  item.slotKey,
                  () => updateDocumentMetadata(item.slotKey, item.version, meta),
                  "Título y descripción actualizados.",
                )
              }
              onPublish={(item) =>
                runAction(
                  item.slotKey,
                  () => publishDocument(item.slotKey, item.version),
                  item.hasPendingFile
                    ? `Nueva versión de «${item.title}» publicada en la web.`
                    : `Documento «${item.title}» publicado en el sitio web.`,
                )
              }
              onUnpublish={(item) =>
                runAction(
                  item.slotKey,
                  () => unpublishDocument(item.slotKey, item.version),
                  `Documento «${item.title}» retirado a borrador privado.`,
                )
              }
              onDelete={(item) =>
                runAction(
                  item.slotKey,
                  () => deleteDocumentDraft(item.slotKey, item.version),
                  `Borrador de «${item.title}» eliminado del servidor.`,
                )
              }
              onDiscardPending={(item) =>
                runAction(
                  item.slotKey,
                  () => discardPendingDocument(item.slotKey, item.version),
                  `Se descartó la nueva versión de «${item.title}».`,
                )
              }
              onPreview={handlePreview}
            />
          ))}
        </ul>
      )}

      <DocumentPreviewDialog preview={preview} onClose={closePreview} />
    </section>
  );
}
