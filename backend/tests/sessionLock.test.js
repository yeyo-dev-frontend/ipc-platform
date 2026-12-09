import assert from "node:assert/strict";
import { test } from "node:test";
import { createJwtContext } from "./helpers/jwtContext.js";

test("Bloqueo por inactividad: el servidor lo exige y solo el código lo abre", async (t) => {
  const ctx = await createJwtContext();
  const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000);
  const lockAll = () => ctx.db.session.updateMany({ data: { activeAt: minutesAgo(11) } });
  const code = async (session) => (await ctx.proof(session)).code;
  const errorCode = async (response) => (await response.json()).error?.code;

  try {
    await t.test("la actividad real mantiene la sesión abierta", async () => {
      await ctx.fresh();
      const session = await ctx.login();
      await ctx.db.session.updateMany({ data: { activeAt: minutesAgo(9) } });
      const ping = await ctx.request("/activity", {}, session);
      assert.equal(ping.status, 204);
      const [row] = await ctx.db.session.findMany();
      assert.ok(row.activeAt > minutesAgo(1));
      assert.equal((await ctx.request("/me", undefined, session)).status, 200);
      // Renovar el token (tarea automática) no cuenta como actividad.
      await ctx.db.session.updateMany({ data: { activeAt: minutesAgo(5) } });
      const renewed = await ctx.request("/refresh", {}, session);
      assert.equal(renewed.status, 200);
      const [after] = await ctx.db.session.findMany();
      assert.ok(after.activeAt < minutesAgo(4));
    });

    await t.test("tras 10 minutos sin uso todo responde 423, también recargar", async () => {
      await ctx.fresh();
      const session = await ctx.login();
      await lockAll();
      const me = await ctx.request("/me", undefined, session);
      assert.equal(me.status, 423);
      assert.equal(await errorCode(me), "SESSION_LOCKED");
      assert.equal((await ctx.request("/activity", {}, session)).status, 423);
      const events = await ctx.app.request("/api/v1/admin/events", {
        headers: { Authorization: "Bearer " + session.accessToken, "X-IPC-Client": "admin" },
      });
      assert.equal(events.status, 423);
      // Recargar: csrf sigue disponible para mostrar la pantalla de bloqueo, refresh no.
      assert.equal((await ctx.request("/csrf", undefined, { cookie: session.cookie })).status, 200);
      const refresh = await ctx.request("/refresh", {}, { ...session, accessToken: undefined });
      assert.equal(refresh.status, 423);
      const [row] = await ctx.db.session.findMany();
      assert.equal(row.revokedAt, null);
    });

    await t.test("desbloquear con código nuevo rota el refresh y cierra Auditoría", async () => {
      await ctx.fresh();
      const session = await ctx.login();
      await ctx.db.session.updateMany({
        data: { auditUnlockedUntil: new Date(Date.now() + 10 * 60_000) },
      });
      await lockAll();
      const unlockAs = (body, current = session) =>
        ctx.request("/unlock", body, { cookie: current.cookie, csrf: current.csrf });
      const wrong = await unlockAs({ code: "000000" });
      assert.equal(wrong.status, 422);
      assert.equal(
        (await unlockAs({ code: await code(session) }, { ...session, csrf: "x" })).status,
        403,
      );
      const valid = await code(session);
      const unlocked = await ctx.read(await unlockAs({ code: valid }));
      assert.equal((await ctx.request("/me", undefined, unlocked)).status, 200);
      // El mismo código no sirve dos veces y el refresh anterior quedó consumido.
      assert.equal((await unlockAs({ code: valid }, unlocked)).status, 422);
      const [row] = await ctx.db.session.findMany({ where: { revokedAt: null } });
      assert.equal(row.auditUnlockedUntil, null);
      // Reusar el refresh anterior se trata como robo: se revoca la sesión.
      assert.equal((await ctx.request("/refresh", {}, session)).status, 401);
      const logs = await ctx.db.auditLog.findMany({ where: { action: "auth.unlock" } });
      assert.equal(logs.length, 1);
    });

    await t.test("cinco códigos erróneos cierran la sesión", async () => {
      await ctx.fresh();
      const session = await ctx.login();
      await lockAll();
      for (let attempt = 0; attempt < 5; attempt++) {
        const response = await ctx.request("/unlock", { code: "000000" }, session);
        assert.equal(response.status, 422);
      }
      const blocked = await ctx.request("/unlock", { code: await code(session) }, session);
      assert.equal(blocked.status, 401);
      assert.equal(await errorCode(blocked), "UNLOCK_BLOCKED");
      const [row] = await ctx.db.session.findMany();
      assert.ok(row.revokedAt);
    });

    await t.test("pasados 30 minutos ya no se desbloquea: hay que iniciar sesión", async () => {
      await ctx.fresh();
      const session = await ctx.login();
      await ctx.db.session.updateMany({
        data: { activeAt: minutesAgo(31), lastSeenAt: minutesAgo(31) },
      });
      assert.equal(
        (await ctx.request("/unlock", { code: await code(session) }, session)).status,
        401,
      );
      assert.equal((await ctx.request("/me", undefined, session)).status, 401);
    });
  } finally {
    await ctx.db.$disconnect();
  }
});
