import { surfaceClass } from "../../../helpers/surface";
import { Image } from "@ipc/image";
import { FiCalendar, FiCopy } from "react-icons/fi";
import { formatLimaDateTime } from "../../../helpers/eventDates";
import { useImagePreview } from "../../../hooks/useImagePreview";
import { Badge } from "../../atoms/badge";
import { Button } from "../../atoms/button";
import { Paragraph } from "../../atoms/paragraph";
import { Title } from "../../atoms/titles";

export function CampaignHistoryCard({
  campaign,
  canUseAsBase,
  busy,
  onUseAsBase,
}) {
  const preview = useImagePreview({ file: null, url: campaign.bannerUrl });

  return (
    <li className={surfaceClass({ padding: "none", className: "overflow-hidden border-l-4 border-l-muted/50" })}>
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-[96px_minmax(0,1fr)] sm:items-center">
        <div className="overflow-hidden rounded-lg border border-line bg-blue-dark p-1">
          <Image
            src={preview.src}
            alt={campaign.bannerAlt || campaign.title}
            className="aspect-[4/5] w-full rounded-sm"
            imageClassName="object-contain"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-poppins text-xs font-bold tracking-wider text-orange uppercase">
                {campaign.eyebrow}
              </span>
              <Badge variant="neutral" text="Finalizada" />
            </div>
            {canUseAsBase && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => onUseAsBase(campaign)}
                className="min-h-8 px-2.5 py-1 text-xs"
              >
                <FiCopy aria-hidden="true" />
                Usar textos como base
              </Button>
            )}
          </div>

          <Title level="h4" text={campaign.title} />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-poppins text-xs text-muted tabular-nums">
            <span className="inline-flex items-center gap-1 text-ink">
              <FiCalendar aria-hidden="true" className="text-blue-light" />
              Examen: {campaign.examDateLabel}
            </span>
            {campaign.finishedAt && (
              <span>Finalizada el {formatLimaDateTime(campaign.finishedAt)}</span>
            )}
          </div>

          <Paragraph
            size="sm"
            className="line-clamp-1 text-xs"
            text={campaign.introduction}
          />
        </div>
      </div>
    </li>
  );
}
