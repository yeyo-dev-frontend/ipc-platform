import { surfaceClass } from "../../helpers/surface";
import { Badge } from "../atoms/badge";
import { Paragraph } from "../atoms/paragraph";
import { Title } from "../atoms/titles";
import { TabsBar } from "./tabsBar";

// Cabecera común de los editores (Contenido y Carreras): etiquetas de estado, título,
// ayuda breve, un espacio lateral opcional y las pestañas Editar / Vista previa / Historial.
export function EditorHeader({
  badges = [],
  dirty,
  title,
  description,
  aside,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel,
  busy,
}) {
  return (
    <div className={surfaceClass({ padding: "md" })}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {badges.map((badge) => (
              <Badge
                key={badge.text}
                variant={badge.variant}
                text={badge.text}
              />
            ))}
            {dirty && (
              <Badge variant="warning" text="Tienes cambios sin guardar" />
            )}
          </div>
          <Title level="h3" text={title} />
          {description && (
            <Paragraph size="sm" className="max-w-3xl" text={description} />
          )}
        </div>
        {aside}
      </div>
      <TabsBar
        className="mt-5"
        ariaLabel={tabsLabel}
        active={activeTab}
        disabled={busy}
        onChange={onTabChange}
        tabs={tabs}
      />
    </div>
  );
}
