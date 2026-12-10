import { useEffect, useState } from "react";

// Filtros de la bandeja de consultas: pestaña de estado, carrera, turno, responsable,
// búsqueda al escribir y página. `canChange` decide si se puede cambiar (no hay una
// acción en curso y no se pierden cambios) y `onChange` limpia la vista.
export function useInquiryFilters({ canChange, onChange }) {
  const [status, setStatus] = useState("new");
  const [career, setCareer] = useState("all");
  const [shift, setShift] = useState("all");
  const [assigned, setAssigned] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  async function change(apply, { resetPage = true } = {}) {
    if (!(await canChange())) return;
    onChange();
    if (resetPage) setPage(1);
    apply();
  }

  const selectStatusTab = (next) =>
    next !== status && change(() => setStatus(next));

  const updateFilter = (field, value) =>
    change(() => {
      if (field === "career") setCareer(value);
      else if (field === "shift") setShift(value);
      else if (field === "assigned") setAssigned(value);
    });

  const applySearch = (text) => {
    const trimmed = text.trim();
    if (trimmed !== query) change(() => setQuery(trimmed));
  };

  // Búsqueda al escribir: espera a que se deje de teclear un momento.
  const pendingSearch = searchInput.trim() !== query;
  useEffect(() => {
    if (!pendingSearch) return undefined;
    const timer = setTimeout(() => applySearch(searchInput), 400);
    return () => clearTimeout(timer);
    // applySearch cambia en cada render; basta con reaccionar al texto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, pendingSearch]);

  const submitSearch = (event) => {
    event.preventDefault();
    applySearch(searchInput);
  };

  const resetFilters = () =>
    change(() => {
      setCareer("all");
      setShift("all");
      setAssigned("all");
      setSearchInput("");
      setQuery("");
    });

  const goToPage = (next) =>
    next >= 1 && change(() => setPage(next), { resetPage: false });

  // Tras tomar o reabrir una consulta: mostrarla en «En seguimiento».
  function focusInProgress() {
    if (status !== "all" && status !== "in_progress") {
      setStatus("in_progress");
      setPage(1);
    }
    if (assigned === "unassigned") {
      setAssigned("all");
      setPage(1);
    }
  }

  return {
    status,
    career,
    shift,
    assigned,
    searchInput,
    query,
    page,
    hasActiveFilters: Boolean(
      career !== "all" || shift !== "all" || assigned !== "all" || query,
    ),
    params: { page, status, career, shift, assigned, q: query },
    setSearchInput,
    setPage,
    selectStatusTab,
    updateFilter,
    submitSearch,
    resetFilters,
    goToPage,
    focusInProgress,
  };
}
