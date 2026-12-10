import { surfaceClass } from "../../../helpers/surface";
import { FiSearch, FiX } from "react-icons/fi";
import { ROLE_LABELS } from "../../../data/workspaceAreas";
import { Button } from "../../atoms/button";
import { Input } from "../../atoms/input";
import { Select } from "../../atoms/select";
import { Label } from "../../atoms/label";

export function AuditFiltersBar({
  actor,
  from,
  to,
  searchInput,
  actors,
  hasActiveFilters,
  disabled,
  onSearchInputChange,
  onSubmitSearch,
  onFilterChange,
  onResetFilters,
}) {
  const actorOptions = [
    { value: "all", text: "Todos los actores" },
    { value: "system", text: "Sistema / Público" },
    ...actors.map((person) => ({
      value: person.id,
      text:
        `${person.name} (${ROLE_LABELS[person.role] || person.role})` +
        (person.isActive ? "" : " · inactiva"),
    })),
  ];

  return (
    <div className={surfaceClass({ padding: "sm", className: "mt-3.5" })}>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_repeat(2,minmax(0,0.75fr))]">
        <form
          onSubmit={onSubmitSearch}
          className="col-span-2 flex min-w-0 gap-2 md:col-span-4 xl:col-span-1"
        >
          <div className="relative min-w-0 flex-1">
            <FiSearch
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder="Buscar por acción o código de solicitud…"
              aria-label="Buscar en auditoría"
              maxLength={100}
              disabled={disabled}
              className="min-h-11 py-1.5 pl-9 text-base sm:min-h-10 sm:text-sm"
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            text="Buscar"
            disabled={disabled}
          />
        </form>

        <Select
          aria-label="Filtrar por actor"
          wrapperClassName="col-span-2 xl:col-span-1"
          value={actor}
          options={actorOptions}
          disabled={disabled}
          onChange={(event) => onFilterChange("actor", event.target.value)}
          className="min-h-11 py-1.5 text-base sm:min-h-10 sm:text-sm"
        />

        {[
          ["from", from, "Desde", "Fecha inicial"],
          ["to", to, "Hasta", "Fecha final"],
        ].map(([key, value, caption, label]) => (
          <Label key={key} className="relative block min-w-0">
            <span className="pointer-events-none absolute top-1 left-3 font-poppins text-[10px] font-semibold tracking-wider text-muted uppercase">
              {caption}
            </span>
            <Input
              type="date"
              value={value}
              aria-label={label}
              title={`${caption} (hora de Lima)`}
              disabled={disabled}
              onChange={(event) => onFilterChange(key, event.target.value)}
              className="min-h-11 pt-4 pr-2 pb-1 pl-3 text-base tabular-nums sm:min-h-10 sm:text-sm"
            />
          </Label>
        ))}
      </div>

      {hasActiveFilters && (
        <div className="mt-2 flex justify-end">
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={disabled}
            onClick={onResetFilters}
            className="min-h-8 py-0.5 text-xs"
          >
            <FiX aria-hidden="true" />
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  );
}
