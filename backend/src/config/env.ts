import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

// Local: load backend/.env when present.
// Render/production: env vars are injected into process.env (no .env file needed).
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else if (process.env.NODE_ENV !== "production") {
  console.warn(
    `[env] No .env file at ${envPath}. Using process environment variables. ` +
      `For local dev, copy env.example to .env.`
  );
}

const required = (name: string) =>
  z
    .string({ required_error: `${name} is required (set in .env or Render Environment)` })
    .min(1, `${name} is required (set in .env or Render Environment)`);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  CORS_ORIGINS: z.string().default("http://localhost:5173,http://localhost:5174"),

  MONGODB_URI: required("MONGODB_URI"),

  JWT_SECRET: required("JWT_SECRET").min(20, "JWT_SECRET must be at least 20 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),

  SMTP_ENCRYPTION_KEY_BASE64: required("SMTP_ENCRYPTION_KEY_BASE64").min(
    10,
    "SMTP_ENCRYPTION_KEY_BASE64 is required (set in .env or Render Environment)"
  ),

  ADMIN_EMAIL: z
    .string({ required_error: "ADMIN_EMAIL is required (set in .env or Render Environment)" })
    .email("ADMIN_EMAIL must be a valid email"),
  ADMIN_PASSWORD: required("ADMIN_PASSWORD").min(8, "ADMIN_PASSWORD must be at least 8 characters"),

  SYSTEM_SMTP_HOST: z.string().default("smtp.gmail.com"),
  SYSTEM_SMTP_PORT: z.coerce.number().default(587),
  SYSTEM_SMTP_USER: z.string().default(""),
  SYSTEM_SMTP_PASSWORD: z.string().default(""),
  SYSTEM_SMTP_FROM_NAME: z.string().default("MailFlow"),
  SYSTEM_SMTP_FROM_EMAIL: z.string().default(""),
  CUSTOMER_APP_URL: z.string().default("http://localhost:5173"),

  // AI Jobs — Serper Google Search (https://serper.dev). Leave empty to boot without search.
  SERPER_API_KEY: z.string().default(""),
  AI_JOBS_CACHE_HOURS: z.coerce.number().default(6),
  AI_JOBS_REFRESH_COOLDOWN_SEC: z.coerce.number().default(120),

  // Hackathons — Devpost public API (no key). Cache minutes for list responses.
  HACKATHONS_CACHE_MINUTES: z.coerce.number().default(30),

  // Optional Gemini key for AI Cold Email / Apply drafts (template fallback if empty)
  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export const corsOrigins = env.CORS_ORIGINS.split(",")
  .map((s) => s.trim())
  .filter(Boolean);
