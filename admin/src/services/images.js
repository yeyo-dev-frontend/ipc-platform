import { createAdminClient } from "./adminClient";
import { authenticated } from "./postAuthenticatedAuth";
import { sendApiRequest } from "./authRequest";

const mediaRequest = createAdminClient("admin/images");

export function listImages(page = 1, { usage = "all", q = "" } = {}) {
  const params = new URLSearchParams({ page: String(page) });
  if (usage !== "all") params.set("usage", usage);
  if (q) params.set("q", q);
  return mediaRequest(`?${params}`);
}

export function uploadImage(file) {
  return authenticated((session) => {
    const body = new FormData();
    body.append("image", file);
    return sendApiRequest(
      "admin/images",
      {
        method: "POST",
        body,
        headers: {
          Authorization: "Bearer " + session.accessToken,
          "X-IPC-Client": "admin",
          "X-CSRF-Token": session.csrfToken,
        },
      },
      201,
    );
  });
}

export function loadPrivateImage(url, signal) {
  return authenticated(async (session) => {
    const response = await fetch(url, {
      signal,
      headers: { Authorization: "Bearer " + session.accessToken },
    });
    if (!response.ok) {
      const error = new Error("No se pudo cargar la imagen guardada.");
      error.status = response.status;
      throw error;
    }
    return response.blob();
  });
}

function sendImageCommand(id, method, body, status) {
  return authenticated((session) =>
    sendApiRequest(
      "admin/images/" + encodeURIComponent(id),
      {
        method,
        ...(body && { body }),
        headers: {
          Authorization: "Bearer " + session.accessToken,
          "X-IPC-Client": "admin",
          "X-CSRF-Token": session.csrfToken,
        },
      },
      status,
    ),
  );
}

// Cambia el archivo conservando la URL: se actualiza en todos sus usos.
export function replaceImage(id, file) {
  const body = new FormData();
  body.append("image", file);
  return sendImageCommand(id, "PUT", body, 200);
}

// 409 IMAGE_IN_USE trae error.details.usages con los lugares donde aparece.
export function deleteImage(id) {
  return sendImageCommand(id, "DELETE", null, 204);
}
