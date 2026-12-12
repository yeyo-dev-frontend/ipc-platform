// Enlaces de los correos: /admin/#activar=CÓDIGO o /admin/#recuperar=CÓDIGO.
// El código va en el fragmento (#) para que no llegue a los registros del servidor.
const MODES = { activar: "activate", recuperar: "recover" };

export function parseAccessLink(hash) {
  const match = /^#(activar|recuperar)=([A-Za-z0-9_-]{43})$/.exec(hash ?? "");
  return match ? { mode: MODES[match[1]], token: match[2] } : null;
}

// Borra el código de la barra de direcciones y del historial, conservando la ruta.
export function clearAccessLink(location = window.location, history = window.history) {
  history.replaceState(history.state, "", location.pathname + location.search);
}
