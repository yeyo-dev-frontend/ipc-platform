import assert from "node:assert/strict";
import { test } from "node:test";
import { createJwtContext } from "./helpers/jwtContext.js";

const payload = {
  name: "María José Quispe",
  email: "maria.quispe@example.test",
  phone: "+51 987-654-321",
  district: "Celendín",
  career: "informatica",
  shift: "noche",
  message: "Quisiera información sobre vacantes y horarios de matrícula.",
  privacyAccepted: true,
};

function createInbox() {
  const messages = [];
  return {
    messages,
    mailer: {
      async send(message) {
        messages.push(message);
        return true;
      },
    },
    byTemplate: (name) => messages.filter((message) => message.template === name),
    // El formulario público envía en segundo plano: espera a que lleguen los correos.
    async waitFor(count) {
      for (let i = 0; i < 100 && messages.length < count; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      assert.equal(messages.length, count);
    },
  };
}

test("Correos de consultas: aviso al equipo y seguimiento a la persona", async () => {
  const inbox = createInbox();
  const ctx = await createJwtContext({ mailer: inbox.mailer });
  const ids = [];
  try {
    const session = await ctx.login();
    await ctx.db.admin.create({
      data: {
        name: "Admisión Activa",
        email: "admision@example.test",
        role: "admissions",
        isActive: true,
        passwordHash: "x",
      },
    });
    await ctx.db.admin.create({
      data: {
        name: "Eventos",
        email: "eventos@example.test",
        role: "events",
        isActive: true,
        passwordHash: "x",
      },
    });
    const submit = async (body) => {
      const response = await ctx.app.request("/api/v1/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      assert.equal(response.status, 201);
      const { data } = await response.json();
      ids.push(data.id);
      return data;
    };
    const api = (path, method, input) =>
      ctx.app.request("/api/v1/admin/inquiries" + path, {
        method,
        headers: {
          Authorization: "Bearer " + session.accessToken,
          "Content-Type": "application/json",
          "X-IPC-Client": "admin",
          "X-CSRF-Token": session.csrf,
        },
        body: JSON.stringify(input),
      });

    // Consulta nueva: acuse a la persona y un aviso a Administración y Admisión (no a Eventos).
    const created = await submit(payload);
    await inbox.waitFor(2);
    const [received] = inbox.byTemplate("inquiry.received");
    assert.equal(received.to, payload.email);
    assert.ok(received.text.startsWith("Hola, María José Quispe:"));
    assert.match(received.text, /Computación e Informática/);
    const [team] = inbox.byTemplate("inquiry.team_new");
    assert.deepEqual(team.to, ["admision@example.test", session.admin.email].sort());
    assert.ok(team.text.includes("/admin/admision/consultas"));
    for (const secret of [payload.phone, payload.email, payload.message])
      assert.equal(
        team.text.includes(secret),
        false,
        "el aviso al equipo no lleva datos personales",
      );

    // Tomarla la pasa a «en seguimiento» y avisa a la persona; la respuesta no expone previousStatus.
    const claim = await api(`/${created.id}/claim`, "POST", { version: 1 });
    assert.equal(claim.status, 200);
    const claimed = (await claim.json()).data;
    assert.equal(claimed.status, "in_progress");
    assert.equal("previousStatus" in claimed, false);
    assert.equal(inbox.byTemplate("inquiry.in_progress").length, 1);
    assert.equal(inbox.byTemplate("inquiry.in_progress")[0].to, payload.email);

    // Resolver envía el agradecimiento; reabrir no escribe; archivar tampoco.
    const resolve = await api(`/${created.id}/status`, "PATCH", {
      version: claimed.version,
      status: "resolved",
    });
    assert.equal(resolve.status, 200);
    const resolved = (await resolve.json()).data;
    assert.equal(inbox.byTemplate("inquiry.resolved").length, 1);
    assert.match(inbox.byTemplate("inquiry.resolved")[0].subject, /Gracias por contactarnos/);
    const reopened = await api(`/${created.id}/status`, "PATCH", {
      version: resolved.version,
      status: "in_progress",
    });
    const reopenedData = (await reopened.json()).data;
    const archive = await api(`/${created.id}/status`, "PATCH", {
      version: reopenedData.version,
      status: "archived",
    });
    assert.equal(archive.status, 200);
    assert.equal(inbox.byTemplate("inquiry.in_progress").length, 1);
    assert.equal(inbox.messages.length, 4);

    // La primera nota en una consulta nueva también la pasa a seguimiento y avisa.
    const second = await submit({ ...payload, email: "otra.persona@example.test" });
    await inbox.waitFor(6);
    const note = await api(`/${second.id}/notes`, "POST", { body: "Llamar mañana." });
    assert.equal(note.status, 201);
    const followUps = inbox.byTemplate("inquiry.in_progress");
    assert.equal(followUps.length, 2);
    assert.equal(followUps[1].to, "otra.persona@example.test");
  } finally {
    await ctx.db.inquiryNote.deleteMany({ where: { inquiryId: { in: ids } } });
    await ctx.db.inquiry.deleteMany({ where: { id: { in: ids } } });
    await ctx.db.$disconnect();
  }
});
