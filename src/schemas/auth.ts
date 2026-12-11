import { z } from "zod"

import { dasherize } from "@/lib/utils"

const BACKUP_CODE_LENGTH = 16

export const LoginSchema = z.object({
  email: z.string().email("Please enter a valid email."),
})
export type LoginValues = z.output<typeof LoginSchema>

export const PasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters."),
  remember: z.boolean(),
})
export type PasswordValues = z.output<typeof PasswordSchema>

export const ReauthenticateSchema = PasswordSchema.pick({
  password: true,
}).extend({
  otp: z.string(),
})
export type ReauthenticateValues = z.output<typeof ReauthenticateSchema>

export const AccountSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Please enter your account.")
    .transform((value) => dasherize(value.split("@")[1] || value))
    .pipe(z.string().regex(/^[-A-Za-z0-9]+$/, "Please enter a valid account.")),
})
export type AccountValues = z.output<typeof AccountSchema>

export const VerifySchema = z.object({
  otp: z.string().length(6, "Enter the 6-digit code."),
})
export type VerifyValues = z.output<typeof VerifySchema>

export const BackupCodeSchema = z.object({
  otp: z
    .string()
    .refine(
      (value) =>
        value.toLowerCase().replace(/[^a-z0-9]/g, "").length ===
        BACKUP_CODE_LENGTH,
      "Enter a valid backup code.",
    ),
})
export type BackupCodeValues = z.output<typeof BackupCodeSchema>

export const EnvironmentSchema = z.object({
  environment: z.string().trim(),
})
export type EnvironmentValues = z.output<typeof EnvironmentSchema>

export const RegisterSchema = z.object({
  email: z.string().email("Please enter a valid email."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .refine(
      (value) => value.trim().length > 0,
      "Password cannot be only whitespace.",
    ),
  slug: z
    .string()
    .trim()
    .transform(dasherize)
    .pipe(
      z
        .string()
        .regex(/^[a-z0-9][-a-z0-9]+$/, "Please enter a valid account slug.")
        .or(z.literal("")),
    ),
})
export type RegisterValues = z.output<typeof RegisterSchema>

export const ForgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email."),
})
export type ForgotPasswordValues = z.output<typeof ForgotPasswordSchema>

export const ResetSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
export type ResetValues = z.output<typeof ResetSchema>

export type FieldNames =
  | "email"
  | "password"
  | "newPassword"
  | "confirmPassword"
  | "remember"
  | "slug"
  | "newSlug"
  | "otp"
  | "backupCode"
  | "environment"
