import assert from "node:assert/strict";
import { test } from "node:test";
import { parseConfig } from "../src/config/env.js";
import { createMailer } from "../src/infrastructure/mail/mailer.js";
import {
  invitationEmail,
  panelLink,
  passwordChangedEmail,
  recoveryEmail,
} from "../src/modules/auth/accountEmails.js";

const base = {
  DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/ipc",
  JWT_SECRET: "a".repeat(64),
  MFA_ENCRYPTION_KEY: "b".repeat(64),
};
const token = "A".repeat(43);
const admin = { name: "Ana <b>Pérez</b>", email: "ana@example.test", role: "admissions" };

test("sin MAIL_SMTP_HOST el correo queda apagado y no se exige nada más", () => {
  assert.equal(parseConfig(base).mail, null);
});

test("la configuración SMTP deduce el cifrado por el puerto y valida remitente y credenciales", () => {
  const mail = parseConfig({
    ...base,
    MAIL_SMTP_HOST: "smtp-relay.brevo.com",
    MAIL_SMTP_USER: "usuario",
    MAIL_SMTP_PASSWORD: "clave",
    MAIL_FROM: "IPC <no-responder@ipc.edu.pe>",
  }).mail;
  assert.deepEqual(mail, {
    host: "smtp-relay.brevo.com",
    port: 465,
    secure: true,
    user: "usuario",
    password: "clave",
    from: "IPC <no-responder@ipc.edu.pe>",
  });
  const mailpit = parseConfig({
    ...base,
    MAIL_SMTP_HOST: "127.0.0.1",
    MAIL_SMTP_PORT: "1025",
    MAIL_FROM: "IPC <prueba@localhost>",
  }).mail;
  assert.equal(mailpit.secure, false);
  assert.equal(mailpit.user, null);
  assert.throws(() => parseConfig({ ...base, MAIL_SMTP_HOST: "smtp.example" }), /MAIL_FROM/);
  assert.throws(
    () =>
      parseConfig({
        ...base,
        MAIL_SMTP_HOST: "smtp.example",
        MAIL_FROM: "a@b.c",
        MAIL_SMTP_USER: "u",
      }),
    /van juntos/,
  );
});

test("el envío SMTP usa el remitente configurado y un fallo devuelve false sin lanzar", async () => {
  const sent = [];
  const config = { mail: { from: "IPC <no-responder@ipc.edu.pe>" } };
  const ok = createMailer(config, { transport: { sendMail: async (m) => sent.push(m) } });
  assert.equal(ok.mode, "smtp");
  assert.equal(await ok.send({ to: "x@example.test", subject: "Hola", text: "t" }), true);
  assert.equal(sent[0].from, "IPC <no-responder@ipc.edu.pe>");
  const errors = [];
  const original = console.error;
  console.error = (line) => errors.push(line);
  try {
    const broken = createMailer(config, {
      transport: {
        sendMail: async () => {
          throw Object.assign(new Error("secreto"), { code: "EAUTH" });
        },
      },
    });
    assert.equal(
      await broken.send({ to: "x@example.test", template: "account.invitation" }),
      false,
    );
  } finally {
    console.error = original;
  }
  const logged = JSON.parse(errors[0]);
  assert.equal(logged.event, "mail.failed");
  assert.equal(logged.errorCode, "EAUTH");
  assert.equal(logged.template, "account.invitation");
  assert.equal(errors[0].includes("secreto"), false);
});

test("en desarrollo sin SMTP el correo se muestra en la consola; en otros modos no sale nada", async () => {
  const lines = [];
  const original = console.info;
  console.info = (line) => lines.push(line);
  try {
    const dev = createMailer({ mail: null, nodeEnv: "development" });
    assert.equal(dev.mode, "log");
    assert.equal(await dev.send({ to: "x@example.test", subject: "S", text: "T" }), true);
  } finally {
    console.info = original;
  }
  assert.equal(JSON.parse(lines[0]).event, "mail.logged");
  for (const nodeEnv of ["production", "test", undefined]) {
    const mailer = createMailer({ mail: null, nodeEnv });
    assert.equal(mailer.mode, "disabled");
    assert.equal(await mailer.send({ to: "x@example.test" }), false);
  }
});

test("las plantillas llevan el enlace en el fragmento y escapan los datos en HTML", () => {
  assert.equal(
    panelLink("https://ipc.edu.pe", "activar", token),
    `https://ipc.edu.pe/admin/#activar=${token}`,
  );
  const expiresAt = new Date("2026-12-11T15:00:00Z");
  const invitation = invitationEmail({ admin, token, expiresAt, origin: "https://ipc.edu.pe" });
  assert.equal(invitation.to, admin.email);
  assert.match(invitation.text, /rol Admisión/);
  assert.match(invitation.text, /10:00/);
  assert.ok(invitation.html.includes("Ana &lt;b&gt;Pérez&lt;/b&gt;"));
  assert.equal(invitation.html.includes("<b>Pérez"), false);
  assert.equal(
    invitationEmail({ admin, token, expiresAt, origin: "x", kind: "reactivation" }).template,
    "account.reactivation",
  );
  const recovery = recoveryEmail({
    admin,
    token,
    expiresAt,
    origin: "https://ipc.edu.pe",
    resetMfa: true,
  });
  assert.ok(recovery.text.includes(`/admin/#recuperar=${token}`));
  assert.match(recovery.text, /volverás a configurar el autenticador/);
  const notice = passwordChangedEmail({ admin, at: expiresAt });
  assert.equal(notice.text.includes(token), false);
  assert.match(notice.text, /Si no fuiste tú/);
});
