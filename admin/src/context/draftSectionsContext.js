import { createContext, useContext } from "react";

// Borrador abierto, lo que muestra hoy la web y cómo cambiar el borrador.
// Cada sección del editor lo usa para saber si tiene cambios y deshacerlos.
export const DraftSectionsContext = createContext(null);

export const useDraftSections = () => useContext(DraftSectionsContext);
