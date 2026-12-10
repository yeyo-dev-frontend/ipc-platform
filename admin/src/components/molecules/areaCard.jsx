import { surfaceClass } from "../../helpers/surface";
import { FiArrowUpRight, FiPlus } from "react-icons/fi";
import { Badge } from "../atoms/badge";
import { Link } from "../atoms/links";
import { Paragraph } from "../atoms/paragraph";
import { Title } from "../atoms/titles";

export function AreaCard({
  path,
  Icon,
  title,
  description,
  pending,
  scopeLabel,
  scopeVariant = "neutral",
  shortcut,
}) {
  return (
    <article className={surfaceClass({ padding: "none", className: "group relative flex flex-col transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-blue-light/45 hover:bg-soft/60" })}>
      {/* Toda la tarjeta abre el área; el acceso rápido queda por encima. */}
      <Link
        to={path}
        variant="card"
        className="flex flex-1 flex-col justify-between gap-4 p-5 after:absolute after:inset-0 after:rounded-xl sm:p-6"
      >
        <div>
          <div className="flex items-center justify-between gap-3">
            <Icon aria-hidden="true" className="text-xl text-blue-light" />
            <div className="flex items-center gap-2">
              {pending ? (
                <Badge variant="neutral" text="En preparación" />
              ) : (
                <>
                  {scopeLabel && (
                    <Badge variant={scopeVariant} text={scopeLabel} />
                  )}
                  <FiArrowUpRight
                    aria-hidden="true"
                    className="text-lg text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-light"
                  />
                </>
              )}
            </div>
          </div>
          <Title level="h3" text={title} className="mt-4 mb-1.5" />
          <Paragraph size="sm" text={description} />
        </div>
      </Link>
      {shortcut && (
        <div className="relative z-10 border-t border-line/60 px-5 py-3 sm:px-6">
          <Link to={shortcut.to} className="min-h-10">
            <FiPlus aria-hidden="true" />
            {shortcut.label}
          </Link>
        </div>
      )}
    </article>
  );
}
