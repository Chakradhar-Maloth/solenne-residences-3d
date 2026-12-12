export interface ViewingRequest {
  name: string;
  email: string;
  phone: string;
  preferredDate: string; // YYYY-MM-DD
  preferredTime?: string;
  message?: string;
  apartment?: {
    tower?: string;
    level?: string;
    unit?: string;
    type?: string;
  };
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export function formatDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function describeApartment(apt: ViewingRequest["apartment"]): string | null {
  if (!apt) return null;
  const parts = [
    apt.tower,
    apt.level ? `Level ${apt.level}` : undefined,
    apt.unit ? `Residence ${apt.unit}` : undefined,
    apt.type,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

const shell = (title: string, body: string) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f3efe8;font-family:Georgia,'Times New Roman',serif;color:#1d1b18">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3efe8;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:4px;overflow:hidden">
        <tr><td style="background:#14181f;padding:28px 36px;color:#e9dcc3;letter-spacing:6px;font-size:13px;text-transform:uppercase">
          Solenne&nbsp;Residences
        </td></tr>
        <tr><td style="padding:36px;font-size:16px;line-height:1.6">${body}</td></tr>
        <tr><td style="padding:20px 36px;background:#faf7f2;font-family:Arial,sans-serif;font-size:12px;color:#7a7368">
          Solenne Residences · Marina Promenade, Halden Bay · This is a fictional development created for a demo website.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 16px 6px 0;color:#7a7368;font-family:Arial,sans-serif;font-size:13px;white-space:nowrap;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 0;font-size:15px">${value}</td></tr>`;

/** Email to the sales team. */
export function salesEmail(req: ViewingRequest) {
  const apartment = describeApartment(req.apartment);
  const date = formatDate(req.preferredDate);
  const subject = `Viewing request: ${req.name} · ${date}${apartment ? ` · ${apartment}` : ""}`;

  const html = shell(
    subject,
    `<h1 style="font-weight:normal;font-size:24px;margin:0 0 20px">New viewing request</h1>
     <table role="presentation" cellpadding="0" cellspacing="0">
       ${row("Name", escapeHtml(req.name))}
       ${row("Email", `<a href="mailto:${escapeHtml(req.email)}" style="color:#9a7b4f">${escapeHtml(req.email)}</a>`)}
       ${row("Phone", escapeHtml(req.phone))}
       ${row("Preferred date", escapeHtml(date))}
       ${req.preferredTime ? row("Preferred time", escapeHtml(req.preferredTime)) : ""}
       ${apartment ? row("Residence", escapeHtml(apartment)) : ""}
     </table>
     ${
       req.message
         ? `<p style="margin:24px 0 6px;color:#7a7368;font-family:Arial,sans-serif;font-size:13px">Message</p>
            <p style="margin:0;white-space:pre-wrap">${escapeHtml(req.message)}</p>`
         : ""
     }
     <p style="margin-top:28px;font-family:Arial,sans-serif;font-size:13px;color:#7a7368">Reply to this email to answer the visitor directly.</p>`,
  );

  const text = [
    "New viewing request",
    "",
    `Name: ${req.name}`,
    `Email: ${req.email}`,
    `Phone: ${req.phone}`,
    `Preferred date: ${date}`,
    req.preferredTime ? `Preferred time: ${req.preferredTime}` : null,
    apartment ? `Residence: ${apartment}` : null,
    req.message ? `\nMessage:\n${req.message}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");

  return { subject, html, text };
}

/** Automatic confirmation sent to the visitor. */
export function confirmationEmail(req: ViewingRequest) {
  const apartment = describeApartment(req.apartment);
  const date = formatDate(req.preferredDate);
  const firstName = req.name.split(/\s+/)[0] ?? req.name;
  const subject = "Your Solenne Residences viewing request";

  const html = shell(
    subject,
    `<h1 style="font-weight:normal;font-size:26px;margin:0 0 18px">Thank you, ${escapeHtml(firstName)}.</h1>
     <p style="margin:0 0 16px">We have received your request to visit the Solenne Residences sales gallery. A member of our private client team will call you within one business day to confirm the time.</p>
     <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0;border-top:1px solid #e8e1d5;border-bottom:1px solid #e8e1d5;width:100%">
       <tr><td style="padding:14px 0">
         <table role="presentation" cellpadding="0" cellspacing="0">
           ${row("Requested date", escapeHtml(date))}
           ${req.preferredTime ? row("Time", escapeHtml(req.preferredTime)) : ""}
           ${apartment ? row("Residence", escapeHtml(apartment)) : ""}
           ${row("Gallery", "Marina Promenade, Halden Bay")}
         </table>
       </td></tr>
     </table>
     <p style="margin:0 0 16px">If anything changes, simply reply to this email.</p>
     <p style="margin:28px 0 0">Warm regards,<br/>The Solenne Residences team</p>`,
  );

  const text = [
    `Thank you, ${firstName}.`,
    "",
    "We have received your request to visit the Solenne Residences sales gallery.",
    "A member of our private client team will call you within one business day to confirm the time.",
    "",
    `Requested date: ${date}`,
    req.preferredTime ? `Time: ${req.preferredTime}` : null,
    apartment ? `Residence: ${apartment}` : null,
    "Gallery: Marina Promenade, Halden Bay",
    "",
    "If anything changes, simply reply to this email.",
    "",
    "The Solenne Residences team",
  ]
    .filter((l) => l !== null)
    .join("\n");

  return { subject, html, text };
}
