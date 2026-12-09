import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().max(254).email();
export const passwordSchema = z.string().min(15).max(128);
export const roleSchema = z.enum(["admin", "admissions", "events"]);
export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    role: roleSchema,
  })
  .strict();
export const reissueSchema = z.object({ email: emailSchema }).strict();
export const reauthSchema = z
  .object({
    password: z.string().min(1).max(128),
    code: z.string().regex(/^\d{6}$/),
  })
  .strict();
// Operaciones sobre cuentas: exigen contraseña actual + TOTP nuevo (A-04).
// Solo existe un administrador (el del bootstrap): desde el panel no se crean ni se
// ascienden cuentas a "admin"; solo se usan los roles operativos.
export const staffRoleSchema = z.enum(["admissions", "events"]);
export const registerWithReauthSchema = registerSchema
  .extend({ role: staffRoleSchema })
  .extend(reauthSchema.shape)
  .strict();
export const deactivateAccountSchema = z
  .object({ id: z.string().uuid() })
  .extend(reauthSchema.shape)
  .strict();
export const reactivateAccountSchema = deactivateAccountSchema;
export const changeRoleSchema = deactivateAccountSchema.extend({ role: staffRoleSchema }).strict();
export const changePasswordSchema = reauthSchema.extend({ newPassword: passwordSchema });
export const issueRecoverySchema = reauthSchema.extend({
  email: emailSchema,
  resetMfa: z.boolean(),
  identityVerified: z.literal(true),
});
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(128),
  })
  .strict();
export const activateSchema = z
  .object({
    token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    password: passwordSchema,
  })
  .strict();

export const verifyMfaSchema = z
  .object({
    challengeToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    code: z.string().regex(/^(?:[0-9]{6}|[A-Za-z0-9_-]{43})$/),
  })
  .strict();

export const unlockSchema = z.object({ code: z.string().regex(/^\d{6}$/) }).strict();
