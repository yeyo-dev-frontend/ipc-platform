import { surfaceClass } from "../../../helpers/surface";
import { FiSearch, FiX } from "react-icons/fi";
import { ROLE_LABELS } from "../../../data/workspaceAreas";
import {
  INQUIRY_CAREER_OPTIONS,
  INQUIRY_SHIFT_OPTIONS,
} from "../../../helpers/inquiryMeta";
import { Button } from "../../atoms/button";
import { Input } from "../../atoms/input";
import { Select } from "../../atoms/select";

export function InquiryFiltersBar({
  career,
  shift,
  assigned,
  searchInput,
  assignees,
  hasActiveFilters,
  disabled,
  onSearchInputChange,
  onSubmitSearch,
  onFilterChange,
  onResetFilters,
}) {
  const assigneeOptions = [
    { value: "all", text: "Todos los responsables" },
    { value: "unassigned", text: "Sin asignar" },
    { value: "mine", text: "Mis consultas" },
    ...assignees.map((person) => ({
      value: person.id,
      text: `${person.name} (${ROLE_LABELS[person.role] || person.role})`,
    })),
  ];

  return (
    <div className={surfaceClass({ padding: "sm", className: "mt-3.5" })}>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <form
          onSubmit={onSubmitSearch}
          className="flex min-w-0 gap-2 sm:col-span-2 md:col-span-3 xl:col-span-1"
        >
          <div className="relative min-w-0 flex-1" role="search">
            <FiSearch
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder="Buscar por nombre, correo, teléfono o mensaje…"
              aria-label="Buscar consultas"
              maxLength={100}
              disabled={disabled}
              className="min-h-11 py-1.5 pl-9 text-base sm:min-h-10 sm:text-sm"
            />
          </div>
        </form>

        <Select
          aria-label="Filtrar por carrera"
          value={career}
          options={INQUIRY_CAREER_OPTIONS}
          disabled={disabled}
          onChange={(event) => onFilterChange("career", event.target.value)}
          className="min-h-11 py-1.5 text-base sm:min-h-10 sm:text-sm"
        />

        <Select
          aria-label="Filtrar por turno"
          value={shift}
          options={INQUIRY_SHIFT_OPTIONS}
          disabled={disabled}
          onChange={(event) => onFilterChange("shift", event.target.value)}
          className="min-h-11 py-1.5 text-base sm:min-h-10 sm:text-sm"
        />

        <Select
          aria-label="Filtrar por responsable"
          wrapperClassName="sm:col-span-2 md:col-span-1"
          value={assigned}
          options={assigneeOptions}
          disabled={disabled}
          onChange={(event) => onFilterChange("assigned", event.target.value)}
          className="min-h-11 py-1.5 text-base sm:min-h-10 sm:text-sm"
        />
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
