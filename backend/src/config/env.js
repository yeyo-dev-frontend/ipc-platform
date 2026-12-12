import { isIP } from "node:net";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { parseTrustedProxies } from "../infrastructure/http/clientIp.js";

export function loadConfig() {
  try {
    loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return parseConfig(process.env);
}

export function parseConfig(source) {
  const result = z
    .object({
      NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
      DATABASE_URL: z.string().url(),
      JWT_SECRET: z.string().regex(/^[a-f0-9]{64}$/i),
      MFA_ENCRYPTION_KEY: z.string().regex(/^[a-f0-9]{64}$/i),
      MEDIA_DIRECTORY: z.string().min(1).optional(),
      DOCUMENT_DIRECTORY: z.string().min(1).optional(),
      MEDIA_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(7),
      INQUIRY_ARCHIVE_DAYS: z.coerce.number().int().min(1).max(365).default(30),
      DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
      PORT: z.coerce.number().int().min(1).max(65535).default(3000),
      HOST: z.string().trim().min(1).default("127.0.0.1"),
      TRUST_PROXY: z.string().default(""),
      ADMIN_ORIGIN: z.string().url().default("http://localhost:5174"),
      MAIL_SMTP_HOST: z.string().trim().optional(),
      MAIL_SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
      MAIL_SMTP_SECURE: z.enum(["true", "false"]).optional(),
      MAIL_SMTP_USER: z.string().optional(),
      MAIL_SMTP_PASSWORD: z.string().optional(),
      MAIL_FROM: z.string().trim().optional(),
    })
    .safeParse(source);
  if (!result.success)
    throw new Error(
      "Configuración inválida; revisa DATABASE_URL, JWT_SECRET, MFA_ENCRYPTION_KEY, PORT, ADMIN_ORIGIN y DB_POOL_MAX.",
    );
  const env = result.data;
  if (env.MFA_ENCRYPTION_KEY.toLowerCase() === env.JWT_SECRET.toLowerCase()) {
    throw new Error("MFA_ENCRYPTION_KEY debe ser independiente de JWT_SECRET.");
  }
  const origin = new URL(env.ADMIN_ORIGIN);
  if (!["postgres:", "postgresql:"].includes(new URL(env.DATABASE_URL).protocol)) {
    throw new Error("DATABASE_URL debe apuntar a PostgreSQL.");
  }
  if (origin.origin !== env.ADMIN_ORIGIN || !["http:", "https:"].includes(origin.protocol)) {
    throw new Error("ADMIN_ORIGIN debe ser un origen HTTP(S) sin ruta ni barra final.");
  }
  if (!isIP(env.HOST.replace(/^\[|\]$/g, "")) && env.HOST !== "localhost") {
    throw new Error(
      "HOST debe ser una dirección IP (por ejemplo 127.0.0.1 o 0.0.0.0) o localhost.",
    );
  }
  const trustedProxies = parseTrustedProxies(env.TRUST_PROXY);
  const production = env.NODE_ENV === "production";
  // En producción las cookies de sesión son Secure, por lo que el panel debe servirse por HTTPS.
  if (production && origin.protocol !== "https:") {
    throw new Error("En producción ADMIN_ORIGIN debe usar https://.");
  }
  return {
    mail: parseMail(env),
    nodeEnv: env.NODE_ENV,
    mediaDirectory: env.MEDIA_DIRECTORY,
    documentDirectory: env.DOCUMENT_DIRECTORY,
    mediaRetentionDays: env.MEDIA_RETENTION_DAYS,
    inquiryArchiveDays: env.INQUIRY_ARCHIVE_DAYS,
    databaseUrl: env.DATABASE_URL,
    dbPoolMax: env.DB_POOL_MAX,
    port: env.PORT,
    host: env.HOST.replace(/^\[|\]$/g, ""),
    trustedProxies,
    origin: env.ADMIN_ORIGIN,
    production,
    jwtSecret: env.JWT_SECRET,
    mfaEncryptionKey: env.MFA_ENCRYPTION_KEY,
  };
}

// Correo saliente opcional: sin MAIL_SMTP_HOST el sistema funciona como antes
// (el panel muestra los códigos para entregarlos a mano).
function parseMail(env) {
  if (!env.MAIL_SMTP_HOST) return null;
  if (!env.MAIL_FROM) {
    throw new Error("Con MAIL_SMTP_HOST también hay que indicar MAIL_FROM (remitente).");
  }
  if (Boolean(env.MAIL_SMTP_USER) !== Boolean(env.MAIL_SMTP_PASSWORD)) {
    throw new Error("MAIL_SMTP_USER y MAIL_SMTP_PASSWORD van juntos.");
  }
  return {
    host: env.MAIL_SMTP_HOST,
    port: env.MAIL_SMTP_PORT,
    secure: env.MAIL_SMTP_SECURE ? env.MAIL_SMTP_SECURE === "true" : env.MAIL_SMTP_PORT === 465,
    user: env.MAIL_SMTP_USER || null,
    password: env.MAIL_SMTP_PASSWORD || null,
    from: env.MAIL_FROM,
  };
}
