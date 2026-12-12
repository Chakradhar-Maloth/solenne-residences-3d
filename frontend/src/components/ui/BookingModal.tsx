"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { PROJECT } from "@/lib/data";
import { useStore } from "@/lib/store";
import { CloseButton, Modal } from "./Modal";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

type Status = "idle" | "sending" | "success" | "error";

interface Fields {
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  preferredTime: "" | "Morning" | "Afternoon" | "Evening";
  message: string;
  website: string; // honeypot
}

const EMPTY: Fields = {
  name: "",
  email: "",
  phone: "",
  preferredDate: "",
  preferredTime: "",
  message: "",
  website: "",
};

function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const tz = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

function validate(f: Fields): Partial<Record<keyof Fields, string>> {
  const errors: Partial<Record<keyof Fields, string>> = {};
  if (f.name.trim().length < 2) errors.name = "Please enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) errors.email = "Please enter a valid email address.";
  if (!/^[+0-9 ()\-.]{6,25}$/.test(f.phone.trim()) || f.phone.replace(/\D/g, "").length < 6)
    errors.phone = "Please enter a valid phone number.";
  if (!f.preferredDate) errors.preferredDate = "Please choose a date.";
  else if (f.preferredDate < localDate(0)) errors.preferredDate = "Please choose a date in the future.";
  if (f.message.length > 2000) errors.message = "Please keep your message under 2000 characters.";
  return errors;
}

export function BookingModal() {
  const booking = useStore((s) => s.booking);
  const closeBooking = useStore((s) => s.closeBooking);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [context, setContext] = useState(booking.context);
  const uid = useId();

  useEffect(() => {
    if (booking.open) {
      setContext(booking.context);
      setStatus((s) => (s === "success" ? "idle" : s));
      setServerMessage("");
      setErrors({});
    }
  }, [booking.open, booking.context]);

  const set = <K extends keyof Fields>(key: K, value: Fields[K]) => {
    setFields((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const v = validate(fields);
    setErrors(v);
    if (Object.keys(v).length) {
      const first = Object.keys(v)[0];
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }

    setStatus("sending");
    setServerMessage("");
    try {
      const res = await fetch(`${API_URL}/api/viewings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fields.name.trim(),
          email: fields.email.trim(),
          phone: fields.phone.trim(),
          preferredDate: fields.preferredDate,
          preferredTime: fields.preferredTime,
          message:
            (booking.mode === "contact" && !context ? "[General enquiry] " : "") + fields.message.trim() || undefined,
          apartment: context,
          website: fields.website,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; field?: string; confirmationSent?: boolean };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setServerMessage(data.error ?? "Something went wrong. Please try again.");
        if (data.field && data.field in EMPTY) setErrors({ [data.field]: data.error });
        return;
      }
      setConfirmationSent(Boolean(data.confirmationSent));
      setStatus("success");
      setFields(EMPTY);
    } catch {
      setStatus("error");
      setServerMessage("We couldn't reach our server. Please check your connection and try again.");
    }
  }

  const title = booking.mode === "contact" ? "Contact our sales team" : "Book a private viewing";
  const fieldProps = (key: keyof Fields) => ({
    id: `${uid}-${key}`,
    name: key,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${uid}-${key}-err` : undefined,
  });
  const Err = ({ k }: { k: keyof Fields }) =>
    errors[k] ? (
      <span className="field__error" id={`${uid}-${k}-err`} role="alert">
        {errors[k]}
      </span>
    ) : null;

  return (
    <Modal open={booking.open} onClose={closeBooking} label={title} variant="center" className="booking">
      <CloseButton onClick={closeBooking} />
      {status === "success" ? (
        <div className="booking__success" role="status">
          <div className="booking__check" aria-hidden>
            <svg viewBox="0 0 52 52" width="56" height="56">
              <circle cx="26" cy="26" r="24" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M15 27l7 7 15-16" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <h2>Thank you.</h2>
          <p>
            Your request has reached the {PROJECT.fullName} private client team. We&rsquo;ll call you within one
            business day to confirm your visit.
          </p>
          {confirmationSent && <p className="muted">A confirmation has been sent to your inbox.</p>}
          <button className="btn btn--gold" onClick={closeBooking} data-autofocus>
            Continue exploring
          </button>
        </div>
      ) : (
        <form className="booking__form" onSubmit={onSubmit} noValidate>
          <span className="eyebrow">{PROJECT.location}</span>
          <h2>{title}</h2>
          <p className="muted">
            {booking.mode === "contact"
              ? "Questions about pricing, availability or the sales gallery? Leave your details and we will be in touch."
              : "Visit the sales gallery and our full-scale show residence. Choose a date and we will confirm the time by phone."}
          </p>

          {context && (
            <div className="booking__context">
              <span>
                <small>Residence of interest</small>
                {[context.tower, context.level && `Level ${context.level}`, context.unit, context.type].filter(Boolean).join(" · ")}
              </span>
              <button type="button" className="link-btn" onClick={() => setContext(undefined)}>
                Remove
              </button>
            </div>
          )}

          <div className="form-grid">
            <label className="field field--full">
              <span>Full name</span>
              <input
                {...fieldProps("name")}
                autoComplete="name"
                maxLength={80}
                value={fields.name}
                onChange={(e) => set("name", e.target.value)}
                data-autofocus
              />
              <Err k="name" />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                {...fieldProps("email")}
                type="email"
                autoComplete="email"
                maxLength={254}
                value={fields.email}
                onChange={(e) => set("email", e.target.value)}
              />
              <Err k="email" />
            </label>
            <label className="field">
              <span>Phone</span>
              <input
                {...fieldProps("phone")}
                type="tel"
                autoComplete="tel"
                maxLength={25}
                value={fields.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
              <Err k="phone" />
            </label>
            <label className="field">
              <span>Preferred date</span>
              <input
                {...fieldProps("preferredDate")}
                type="date"
                min={localDate(0)}
                max={localDate(365)}
                value={fields.preferredDate}
                onChange={(e) => set("preferredDate", e.target.value)}
              />
              <Err k="preferredDate" />
            </label>
            <label className="field">
              <span>Preferred time</span>
              <select
                {...fieldProps("preferredTime")}
                value={fields.preferredTime}
                onChange={(e) => set("preferredTime", e.target.value as Fields["preferredTime"])}
              >
                <option value="">Any time</option>
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </label>
            <label className="field field--full">
              <span>Message <em>(optional)</em></span>
              <textarea
                {...fieldProps("message")}
                rows={3}
                maxLength={2000}
                value={fields.message}
                onChange={(e) => set("message", e.target.value)}
                placeholder="Anything we should know: budget, move-in timing, questions…"
              />
              <Err k="message" />
            </label>
            {/* Honeypot: hidden from people, tempting for bots */}
            <label className="hp" aria-hidden>
              Website
              <input
                tabIndex={-1}
                autoComplete="off"
                name="website"
                value={fields.website}
                onChange={(e) => set("website", e.target.value)}
              />
            </label>
          </div>

          {status === "error" && serverMessage && (
            <p className="form-error" role="alert">
              {serverMessage}
            </p>
          )}

          <div className="booking__submit">
            <button className="btn btn--gold btn--lg" type="submit" disabled={status === "sending"}>
              {status === "sending" ? (
                <>
                  <span className="spinner spinner--sm" aria-hidden /> Sending…
                </>
              ) : booking.mode === "contact" ? (
                "Send message"
              ) : (
                "Request viewing"
              )}
            </button>
            <p className="fineprint">
              We use your details only to arrange your visit. No spam, ever.
            </p>
          </div>
        </form>
      )}
    </Modal>
  );
}
