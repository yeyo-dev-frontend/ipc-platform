import { useEffect, useState } from "react";
import { FiArrowUpRight, FiCheckCircle } from "react-icons/fi";
import { twMerge } from "tailwind-merge";
import { buildPendingItems, hasActionablePending } from "../../helpers/dashboardPending";
import { getDashboardPending } from "../../services/dashboard";
import { Link } from "../atoms/links";
import { Paragraph } from "../atoms/paragraph";
import { Title } from "../atoms/titles";

const TONES = {
  danger: { bar: "bg-danger-light", count: "text-danger-soft" },
  warning: { bar: "bg-warning", count: "text-warning-light" },
  info: { bar: "bg-blue-light/70", count: "text-blue-light" },
};

export function PendingStrip() {
  const [state, setState] = useState({ counts: null, failed: false });

  useEffect(() => {
    let cancelled = false;
    getDashboardPending()
      .then((counts) => !cancelled && setState({ counts, failed: false }))
      .catch(() => !cancelled && setState({ counts: null, failed: true }));
    return () => {
      cancelled = true;
    };
  }, []);

  const items = buildPendingItems(state.counts);
  const upToDate = state.counts && !hasActionablePending(items);

  return (
    <section aria-labelledby="pending-heading" className="pt-2 md:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <Title level="h2" id="pending-heading" text="Pendientes" />
        {upToDate && (
          <span className="inline-flex items-center gap-1.5 font-poppins text-sm font-semibold text-success-soft">
            <FiCheckCircle aria-hidden="true" />
            Todo al día
          </span>
        )}
      </div>

      {!state.counts && !state.failed && (
        <Paragraph role="status" size="sm" text="Revisando pendientes…" className="mt-2" />
      )}
      {state.failed && (
        <Paragraph
          size="sm"
          text="No se pudieron cargar los pendientes. Las áreas siguen disponibles abajo."
          className="mt-2"
        />
      )}
      {state.counts && items.length === 0 && (
        <Paragraph
          size="sm"
          text="No hay consultas esperando ni borradores sin publicar en tus áreas."
          className="mt-2"
        />
      )}

      {items.length > 0 && (
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-3">
          {items.map((item) => {
            const tone = TONES[item.tone] || TONES.info;
            return (
              <li key={item.key}>
                <Link
                  to={item.to}
                  variant="card"
                  className="group relative flex h-full items-start gap-3 overflow-hidden rounded-lg border border-line bg-card py-3 pr-3 pl-4 transition-colors hover:border-blue-light/45 hover:bg-soft/60"
                >
                  <span
                    aria-hidden="true"
                    className={twMerge("absolute inset-y-0 left-0 w-1", tone.bar)}
                  />
                  <span
                    className={twMerge(
                      "min-w-[2ch] font-poppins text-2xl leading-none font-bold tabular-nums",
                      tone.count,
                    )}
                  >
                    {item.count}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-poppins text-sm leading-snug font-semibold text-ink">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block font-poppins text-xs text-muted">
                      {item.area}
                    </span>
                  </span>
                  <FiArrowUpRight
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-muted transition-colors group-hover:text-blue-light"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
