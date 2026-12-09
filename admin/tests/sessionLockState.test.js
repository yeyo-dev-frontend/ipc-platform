import assert from "node:assert/strict";
import test from "node:test";
import {
  getLockedCsrf,
  isLocked,
  isLockedError,
  observeLock,
  setLocked,
} from "../src/services/session/sessionLockState.js";

test("el estado de bloqueo avisa solo cuando cambia y guarda el CSRF de la recarga", () => {
  const seen = [];
  const stop = observeLock((value) => seen.push(value));
  setLocked(true, "csrf-recarga");
  setLocked(true);
  assert.equal(isLocked(), true);
  assert.equal(getLockedCsrf(), "csrf-recarga");
  setLocked(false);
  assert.equal(getLockedCsrf(), "");
  stop();
  setLocked(true);
  setLocked(false);
  assert.deepEqual(seen, [true, false]);
});

test("isLockedError reconoce el 423 del servidor", () => {
  assert.equal(isLockedError({ status: 423 }), true);
  assert.equal(isLockedError({ code: "SESSION_LOCKED" }), true);
  assert.equal(isLockedError({ status: 401 }), false);
  assert.equal(isLockedError(undefined), false);
});
