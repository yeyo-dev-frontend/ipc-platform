import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { createJwtContext } from "./helpers/jwtContext.js";
import { finishTestLogin } from "./helpers/mfaLogin.js";

async function createActiveStaff(ctx, adminSession, adminIds, name, email, role) {
  const regRes = await ctx.request(
    "/register",
    { name, email, role, ...(await ctx.proof(adminSession)) },
    adminSession,
  );
  assert.equal(regRes.status, 201);
  const invited = (await regRes.json()).data;
  adminIds.push(invited.admin.id);
  const password = randomBytes(24).toString("hex");
  assert.equal(
    (await ctx.request("/activate", { token: invited.activationToken, password })).status,
    200,
  );
  const begin = await ctx.request("/login", { email, password });
  return ctx.read(await finishTestLogin(begin, ctx.request, ctx.db, ctx.config, email));
}

const SITE_KEYS = ["contentDrafts", "careerDrafts", "documentsPending", "mediaUnused"];
const ADMISSION_KEYS = ["inquiriesNew", "inquiriesOverdue", "campaignDraft", "campaignPending"];
const EVENT_KEYS = ["eventsDraft", "eventsPending", "eventsThisWeek"];

test("Escritorio: pendientes por rol con contadores de cada área", async () => {
  const ctx = await createJwtContext();
  const adminIds = [];
  const inquiryIds = [];
  const eventIds = [];
  const getPending = async (session) => {
    const res = await ctx.app.request("/api/v1/admin/dashboard/pending", {
      headers: { Authorization: "Bearer " + session.accessToken, "X-IPC-Client": "admin" },
    });
    assert.equal(res.status, 200);
    return (await res.json()).data;
  };

  try {
    assert.equal((await ctx.app.request("/api/v1/admin/dashboard/pending")).status, 401);

    const adminSession = await ctx.login();
    const eventsSession = await createActiveStaff(
      ctx,
      adminSession,
      adminIds,
      "Eventos Escritorio",
      "dash-events@example.test",
      "events",
    );
    const admissionsSession = await createActiveStaff(
      ctx,
      adminSession,
      adminIds,
      "Admisión Escritorio",
      "dash-admissions@example.test",
      "admissions",
    );

    const before = await getPending(adminSession);
    assert.deepEqual(
      Object.keys(before).sort(),
      [...SITE_KEYS, ...ADMISSION_KEYS, ...EVENT_KEYS].sort(),
    );
    assert.deepEqual(Object.keys(await getPending(eventsSession)).sort(), [...EVENT_KEYS].sort());
    assert.deepEqual(
      Object.keys(await getPending(admissionsSession)).sort(),
      [...ADMISSION_KEYS].sort(),
    );

    const base = {
      email: "dash@example.test",
      phone: "999888777",
      district: "Lima",
      career: "accounting",
      shift: "morning",
      message: "Consulta del escritorio",
    };
    const fresh = await ctx.db.inquiry.create({ data: { ...base, name: "Reciente" } });
    const old = await ctx.db.inquiry.create({
      data: { ...base, name: "Antigua", createdAt: new Date(Date.now() - 2 * 86400000) },
    });
    inquiryIds.push(fresh.id, old.id);

    const soon = new Date(Date.now() + 2 * 86400000);
    const draft = await ctx.db.event.create({
      data: { title: "Borrador", description: "x", location: "IPC", startsAt: soon },
    });
    const live = await ctx.db.event.create({
      data: {
        title: "Publicado",
        description: "x",
        location: "IPC",
        startsAt: soon,
        published: true,
        pendingChanges: { title: "Publicado (nuevo)" },
      },
    });
    eventIds.push(draft.id, live.id);

    const after = await getPending(adminSession);
    assert.equal(after.inquiriesNew - before.inquiriesNew, 2);
    assert.equal(after.inquiriesOverdue - before.inquiriesOverdue, 1);
    assert.equal(after.eventsDraft - before.eventsDraft, 1);
    assert.equal(after.eventsPending - before.eventsPending, 1);
    assert.equal(after.eventsThisWeek - before.eventsThisWeek, 1);

    const forEvents = await getPending(eventsSession);
    assert.equal(forEvents.eventsPending, after.eventsPending);
    const forAdmissions = await getPending(admissionsSession);
    assert.equal(forAdmissions.inquiriesNew, after.inquiriesNew);
  } finally {
    if (inquiryIds.length) await ctx.db.inquiry.deleteMany({ where: { id: { in: inquiryIds } } });
    if (eventIds.length) await ctx.db.event.deleteMany({ where: { id: { in: eventIds } } });
    if (adminIds.length) await ctx.db.admin.deleteMany({ where: { id: { in: adminIds } } });
    await ctx.db.$disconnect();
  }
});
