import { LoadingList } from "../../molecules/loadingList";
import { useEffect } from "react";
import { useAreaCrumb } from "../../../context/areaCrumbContext";
import { useCareersManager } from "../../../hooks/useCareersManager";
import { Badge } from "../../atoms/badge";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";
import { CareerCard } from "../../molecules/careers/careerCard";
import { CareerWorkspace } from "./careerWorkspace";
import { StatusBanner } from "../../molecules/statusBanner";
import { useFeedback } from "../../../context/feedbackContext";

export function CareersPanel() {
  const manager = useCareersManager();
  const { notify } = useFeedback();
  const activeSlug = manager.activeCareer?.slug ?? null;
  useAreaCrumb(manager.activeCareer ? manager.activeCareer.draftData?.title || activeSlug : null);

  useEffect(() => {
    if (manager.notice) notify({ text: manager.notice });
  }, [manager.notice, notify]);
  useEffect(() => {
    if (manager.error) notify({ text: manager.error, tone: "danger" });
  }, [manager.error, notify]);

  if (manager.careerLoading) {
    return (
      <Paragraph role="status" text="Abriendo la carrera…" className="mt-6" />
    );
  }

  if (manager.activeCareer && manager.draft) {
    return <CareerWorkspace manager={manager} />;
  }

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Title level="h3" text="Oferta académica — 4 carreras oficiales" />
          <Paragraph
            size="sm"
            className="mt-0.5 max-w-3xl"
            text="Edita la presentación, áreas de aprendizaje, campo laboral, beneficios y ciclos de cada carrera."
          />
        </div>
        {manager.catalog?.counts && (
          <Badge
            variant={manager.catalog.counts.all > 0 && manager.catalog.counts.published === manager.catalog.counts.all ? "success" : "neutral"}
            text={`${manager.catalog.counts.published} de ${manager.catalog.counts.all} publicadas`}
          />
        )}
      </div>

      {manager.error && (
        <StatusBanner
          role="alert"
          variant="danger"
          text={manager.error}
          className="mt-4"
        />
      )}

      {manager.loading && !manager.catalog && (
        <LoadingList label="Cargando carreras…" layout="grid" count={4} />
      )}

      {manager.catalog && (
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {manager.catalog.items.map((career) => (
              <CareerCard
                key={career.slug}
                career={career}
                busy={manager.busy}
                onOpen={manager.openCareer}
              />
          ))}
        </ul>
      )}
    </section>
  );
}
