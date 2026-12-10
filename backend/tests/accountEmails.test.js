import assert from "node:assert/strict";
import { test } from "node:test";
import { createJwtContext } from "./helpers/jwtContext.js";
import { finishTestLogin } from "./helpers/mfaLogin.js";

// Bandeja falsa: guarda los correos y permite simular que el servicio de envío falla.
function createInbox() {
  const messages = [];
  let failing = false;
  return {
    messages,
    fail: (value) => (failing = value),
    last: () => messages.at(-1),
    mailer: {
      async send(message) {
        if (failing) return false;
        messages.push(message);
        return true;
      },
    },
  };
}

const tokenFrom = (message, action) => {
  const match = message.text.match(new RegExp(`/admin/#${action}=([A-Za-z0-9_-]{43})`));
  assert.ok(match, "el correo incluye el enlace " + action);
  return match[1];
};

test("Correos de cuentas con PostgreSQL", async (t) => {
  const inbox = createInbox();
  const ctx = await createJwtContext({ mailer: inbox.mailer });
  try {
    const session = await ctx.login();
    const email = "correo.real@example.test";
    const password = "contraseña-de-prueba-larga-1";

    await t.test("la invitación llega al correo con un enlace que activa la cuenta", async () => {
      const response = await ctx.request(
        "/register",
        { name: "Persona Real", email, role: "events", ...(await ctx.proof(session)) },
        session,
      );
      assert.equal(response.status, 201);
      const { data } = await response.json();
      assert.equal(data.emailSent, true);
      const message = inbox.last();
      assert.equal(message.to, email);
      assert.equal(message.template, "account.invitation");
      assert.match(message.subject, /Activa tu cuenta/);
      assert.ok(message.text.startsWith("Hola, Persona Real:"));
      assert.match(message.text, /Eventos/);
      assert.ok(message.text.includes("http://localhost:3000/admin/#activar="));
      assert.equal(tokenFrom(message, "activar"), data.activationToken);
      assert.ok(message.html.includes("Activar mi cuenta"));
    });

    await t.test("si el envío falla, el panel recibe el código como respaldo", async () => {
      inbox.fail(true);
      try {
        const response = await ctx.request("/activation/reissue", { email }, session);
        assert.equal(response.status, 200);
        const { data } = await response.json();
        assert.equal(data.emailSent, false);
        assert.match(data.activationToken, /^[A-Za-z0-9_-]{43}$/);
      } finally {
        inbox.fail(false);
      }
    });

    await t.test("el reenvío manda un enlace nuevo y solo el último sirve", async () => {
      const before = inbox.messages.length;
      const response = await ctx.request("/activation/reissue", { email }, session);
      const { data } = await response.json();
      assert.equal(data.emailSent, true);
      assert.equal(inbox.messages.length, before + 1);
      const message = inbox.last();
      assert.equal(message.template, "account.reissue");
      const token = tokenFrom(message, "activar");
      const old = tokenFrom(inbox.messages[before - 1], "activar");
      assert.equal((await ctx.request("/activate", { token: old, password })).status, 400);
      assert.equal((await ctx.request("/activate", { token, password })).status, 200);
    });

    await t.test("la recuperación llega por correo y al terminar avisa del cambio", async () => {
      const response = await ctx.request(
        "/recovery/issue",
        { email, resetMfa: false, identityVerified: true, ...(await ctx.proof(session)) },
        session,
      );
      assert.equal(response.status, 200);
      const { data } = await response.json();
      assert.equal(data.emailSent, true);
      const message = inbox.last();
      assert.equal(message.to, email);
      assert.equal(message.template, "account.recovery");
      const token = tokenFrom(message, "recuperar");
      assert.equal(token, data.token);
      const newPassword = "otra-contraseña-larga-2";
      assert.equal(
        (await ctx.request("/recovery/complete", { token, password: newPassword })).status,
        200,
      );
      const notice = inbox.last();
      assert.equal(notice.template, "account.password_changed");
      assert.equal(notice.to, email);
      assert.equal(notice.text.includes("#"), false, "el aviso no lleva enlaces");
    });

    await t.test("cambiar la propia contraseña envía un aviso a esa cuenta", async () => {
      const before = inbox.messages.length;
      const response = await ctx.request(
        "/password/change",
        { ...(await ctx.proof(session)), newPassword: "contraseña-nueva-del-admin" },
        session,
      );
      assert.equal(response.status, 200);
      assert.equal(inbox.messages.length, before + 1);
      assert.equal(inbox.last().template, "account.password_changed");
      assert.equal(inbox.last().to, session.admin.email);
    });

    await t.test("un correo que nunca se abre deja la cuenta sin activar", async () => {
      const newPassword = "contraseña-nueva-del-admin";
      const renewed = await ctx.read(
        await finishTestLogin(
          await ctx.request("/login", { email: session.admin.email, password: newPassword }),
          ctx.request,
          ctx.db,
          ctx.config,
          session.admin.email,
        ),
      );
      const response = await ctx.request(
        "/register",
        {
          name: "Correo Falso",
          email: "no.existe@example.test",
          role: "admissions",
          ...(await ctx.proof(renewed, newPassword)),
        },
        renewed,
      );
      assert.equal(response.status, 201);
      const stored = await ctx.db.admin.findUnique({ where: { email: "no.existe@example.test" } });
      assert.equal(stored.isActive, false);
    });
  } finally {
    await ctx.db.$disconnect();
  }
});
