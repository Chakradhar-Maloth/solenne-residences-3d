import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { config } from "./config";
import { createRateLimiter } from "./rateLimit";
import { sendSalesNotification, sendVisitorConfirmation, verifySmtp } from "./mailer";
import type { ViewingRequest } from "./templates";

const limiter = createRateLimiter(config.rateLimit.windowMs, config.rateLimit.max);

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS_AHEAD = 365;

/** Collapse whitespace and strip control characters (blocks header injection). */
const clean = (value: string) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
/** Same, but keep line breaks for free-text messages. */
const cleanMultiline = (value: string) =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const ViewingBody = t.Object({
  name: t.String({ minLength: 2, maxLength: 80 }),
  email: t.String({ minLength: 5, maxLength: 254 }),
  phone: t.String({ minLength: 6, maxLength: 25, pattern: "^[+0-9 ()\\-.]+$" }),
  preferredDate: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  preferredTime: t.Optional(
    t.Union([t.Literal("Morning"), t.Literal("Afternoon"), t.Literal("Evening"), t.Literal("")]),
  ),
  message: t.Optional(t.String({ maxLength: 2000 })),
  apartment: t.Optional(
    t.Object({
      tower: t.Optional(t.String({ maxLength: 40 })),
      level: t.Optional(t.String({ maxLength: 10 })),
      unit: t.Optional(t.String({ maxLength: 20 })),
      type: t.Optional(t.String({ maxLength: 60 })),
    }),
  ),
  /** Honeypot: real visitors never see or fill this field. */
  website: t.Optional(t.String({ maxLength: 200 })),
});

function validateDate(iso: string): string | null {
  if (!DATE_RE.test(iso)) return "Please choose a valid date.";
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
    return "Please choose a valid date.";
  }
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  // Allow "today" in any timezone by tolerating one day behind UTC.
  if (date.getTime() < todayUtc - 86_400_000) return "The preferred date must be in the future.";
  if (date.getTime() > todayUtc + MAX_DAYS_AHEAD * 86_400_000) {
    return "Please choose a date within the next 12 months.";
  }
  return null;
}

const app = new Elysia({ serve: { maxRequestBodySize: 32 * 1024 } })
  .use(
    cors({
      origin: config.corsOrigins,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
      maxAge: 600,
    }),
  )
  .onAfterHandle(({ set }) => {
    set.headers["x-content-type-options"] = "nosniff";
    set.headers["referrer-policy"] = "no-referrer";
    set.headers["cache-control"] = "no-store";
  })
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      set.status = 400;
      const field = (error as { valueError?: { path?: string } }).valueError?.path?.replace(/^\//, "");
      return {
        ok: false,
        error: field ? `Please check the "${field}" field.` : "Some fields are invalid.",
        field: field || undefined,
      };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { ok: false, error: "Not found" };
    }
    if (code === "PARSE") {
      set.status = 400;
      return { ok: false, error: "Invalid request body." };
    }
    console.error("[api] unhandled error:", error);
    set.status = 500;
    return { ok: false, error: "Something went wrong. Please try again." };
  })
  .get("/", () => ({
    ok: true,
    service: "Solenne Residences API",
    endpoints: { health: "GET /api/health", bookViewing: "POST /api/viewings" },
  }))
  .get("/api/health", () => ({ ok: true, service: "solenne-api", time: new Date().toISOString() }))
  .post(
    "/api/viewings",
    async ({ body, set, request, server }) => {
      const forwarded = config.trustProxy
        ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
        : undefined;
      const ip = forwarded || server?.requestIP(request)?.address || "unknown";

      const wait = limiter.check(ip);
      if (wait > 0) {
        set.status = 429;
        set.headers["retry-after"] = String(wait);
        return { ok: false, error: "Too many requests. Please try again a little later." };
      }

      // Silently accept bot submissions without sending anything.
      if (body.website && body.website.trim() !== "") {
        return { ok: true, confirmationSent: false };
      }

      const req: ViewingRequest = {
        name: clean(body.name),
        email: clean(body.email).toLowerCase(),
        phone: clean(body.phone),
        preferredDate: body.preferredDate,
        preferredTime: body.preferredTime || undefined,
        message: body.message ? cleanMultiline(body.message) : undefined,
        apartment: body.apartment
          ? {
              tower: body.apartment.tower ? clean(body.apartment.tower) : undefined,
              level: body.apartment.level ? clean(body.apartment.level) : undefined,
              unit: body.apartment.unit ? clean(body.apartment.unit) : undefined,
              type: body.apartment.type ? clean(body.apartment.type) : undefined,
            }
          : undefined,
      };

      if (req.name.length < 2) {
        set.status = 400;
        return { ok: false, error: "Please enter your full name.", field: "name" };
      }
      if (!EMAIL_RE.test(req.email)) {
        set.status = 400;
        return { ok: false, error: "Please enter a valid email address.", field: "email" };
      }
      if (req.phone.replace(/\D/g, "").length < 6) {
        set.status = 400;
        return { ok: false, error: "Please enter a valid phone number.", field: "phone" };
      }
      const dateError = validateDate(req.preferredDate);
      if (dateError) {
        set.status = 400;
        return { ok: false, error: dateError, field: "preferredDate" };
      }

      try {
        await sendSalesNotification(req);
      } catch (err) {
        console.error("[mail] sales notification failed:", (err as Error).message);
        set.status = 502;
        return {
          ok: false,
          error: "We couldn't send your request right now. Please try again in a few minutes.",
        };
      }

      const confirmationSent = await sendVisitorConfirmation(req);
      console.info(`[api] viewing request sent (confirmation: ${confirmationSent})`);
      return { ok: true, confirmationSent };
    },
    { body: ViewingBody },
  );

// Locally (bun run dev / start) we run our own server. On Vercel the platform
// serves the exported app as a function, and port listeners are not supported.
if (!config.onVercel) {
  app.listen(config.port);
  console.info(`[api] Solenne API listening on http://localhost:${app.server?.port}`);
  console.info(`[api] CORS origins: ${config.corsOrigins.join(", ")}`);
  verifySmtp().then((ok) => console.info(`[mail] SMTP ${ok ? "ready" : "NOT ready, check SMTP_* variables"}`));
}

export default app;
export type App = typeof app;
