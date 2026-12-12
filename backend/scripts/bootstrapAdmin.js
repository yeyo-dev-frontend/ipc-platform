import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { loadConfig } from "../src/config/env.js";
import { createDatabase } from "../src/infrastructure/database/prisma.js";
import { createAuthRepository } from "../src/modules/auth/authRepository.js";
import { createInvitationService } from "../src/modules/auth/invitationService.js";
import { registerSchema, reissueSchema } from "../src/modules/auth/authSchema.js";
import { createMailer } from "../src/infrastructure/mail/mailer.js";

const config = loadConfig();
const db = createDatabase(config.databaseUrl);
const terminal = createInterface({ input: stdin, output: stdout });
try {
  const reissue = process.argv[2] === "--reissue";
  if (process.argv.slice(2).some((arg) => arg !== "--reissue"))
    throw new Error("Argumento no permitido");
  const name = reissue ? null : await terminal.question("Nombre del primer administrador: ");
  const email = await terminal.question("Correo de la cuenta: ");
  const data = reissue
    ? reissueSchema.parse({ email })
    : registerSchema.parse({ name, email, role: "admin" });
  const service = createInvitationService(createAuthRepository(db), {
    mailer: createMailer(config),
    origin: config.origin,
  });
  const result = reissue ? await service.reissue(data.email) : await service.bootstrap(data);
  console.log(
    reissue
      ? "Nuevo código de activación emitido; los anteriores dejan de servir."
      : `Cuenta de administración creada para ${data.email}.`,
  );
  if (result.emailSent) console.log(`Se envió el enlace de activación a ${data.email}.`);
  console.log(
    "Actívala en el panel (/admin → «Activar cuenta» o el enlace del correo) dentro de 24 horas: ahí se elige la contraseña y se configura el autenticador.",
  );
  console.log(
    result.emailSent
      ? "Código de respaldo por si el correo no llega (no guardarlo en Git ni compartir capturas):"
      : "Código privado de un solo uso (no guardarlo en Git ni compartir capturas):",
  );
  console.log(result.activationToken);
} catch (error) {
  console.error(
    ["BOOTSTRAP_CLOSED", "ACCOUNT_ACTIVE", "ACCOUNT_NOT_FOUND"].includes(error.code)
      ? error.message
      : "No se pudo crear la cuenta. Revisa los datos y la conexión; las cuentas existentes no se modifican.",
  );
  process.exitCode = 1;
} finally {
  terminal.close();
  await db.$disconnect();
}
