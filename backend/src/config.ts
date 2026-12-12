/**
 * All runtime configuration comes from environment variables.
 * Bun loads `.env` automatically in development; in production set them
 * in your host's secret manager. Nothing secret is ever hard-coded here.
 */

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy backend/.env.example to backend/.env and fill it in.`,
    );
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

function bool(name: string, fallback: boolean): boolean {
  const value = process.env[name]?.trim().toLowerCase();
  if (!value) return fallback;
  return value === "true" || value === "1" || value === "yes";
}

const smtpPort = Number(optional("SMTP_PORT", "465"));

export const config = {
  port: Number(optional("PORT", "4000")),
  /** Comma-separated list of origins allowed to call the API. */
  corsOrigins: optional("CORS_ORIGIN", "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  /** True when running as a Vercel Function (Vercel sets VERCEL=1). */
  onVercel: Boolean(process.env.VERCEL),
  /** Only trust X-Forwarded-For behind a known proxy. Vercel's edge sets it reliably. */
  trustProxy: bool("TRUST_PROXY", Boolean(process.env.VERCEL)),

  smtp: {
    host: optional("SMTP_HOST", "smtp.gmail.com"),
    port: smtpPort,
    secure: bool("SMTP_SECURE", smtpPort === 465),
    user: required("SMTP_USER"),
    /** For Gmail this is a 16-character App Password, never your account password. */
    pass: required("SMTP_PASS"),
  },

  mail: {
    fromName: optional("MAIL_FROM_NAME", "Solenne Residences"),
    /** Inbox that receives viewing requests. Defaults to the SMTP account itself. */
    salesInbox: optional("SALES_INBOX", process.env.SMTP_USER?.trim() ?? ""),
    sendConfirmation: bool("SEND_CONFIRMATION", true),
  },

  rateLimit: {
    windowMs: Number(optional("RATE_LIMIT_WINDOW_MS", String(15 * 60 * 1000))),
    max: Number(optional("RATE_LIMIT_MAX", "5")),
  },
} as const;
