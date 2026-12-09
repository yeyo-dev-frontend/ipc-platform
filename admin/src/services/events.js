import { createAdminClient } from "./adminClient";

const request = createAdminClient("admin/events");

export const listEvents = (page, scope = "all") =>
  request("?page=" + page + "&scope=" + encodeURIComponent(scope));

export const createEvent = (input) => request("", "POST", input, 201);

export const editEvent = (event, input) =>
  request("/" + event.id, "PATCH", { ...input, version: event.version });

export const setPublication = (event) =>
  request(
    "/" + event.id + (event.published ? "/unpublish" : "/publish"),
    "POST",
    { version: event.version },
  );

export const deleteEvent = (event) =>
  request("/" + event.id, "DELETE", { version: event.version }, 204);

export const changeEventSchedule = (event, action, input) =>
  request("/" + event.id + "/" + action, "POST", {
    ...input,
    version: event.version,
  });

export const getEventHistory = (id, page = 1) =>
  request("/" + id + "/history?page=" + page);

export const publishEventChanges = (event) =>
  request("/" + event.id + "/publish-changes", "POST", { version: event.version });

export const discardEventChanges = (event) =>
  request("/" + event.id + "/pending", "DELETE", { version: event.version });

export const getEvent = (id) => request("/" + encodeURIComponent(id));
