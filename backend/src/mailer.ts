import nodemailer from "nodemailer";
import { config } from "./config";
import { confirmationEmail, salesEmail, type ViewingRequest } from "./templates";

const transporter = nodemailer.createTransport({
  host: config.smtp.host,
  port: config.smtp.port,
  secure: config.smtp.secure,
  auth: { user: config.smtp.user, pass: config.smtp.pass },
  // Fail fast instead of hanging the request if SMTP is unreachable.
  connectionTimeout: 15_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
});

const from = { name: config.mail.fromName, address: config.smtp.user };

export async function verifySmtp(): Promise<boolean> {
  try {
    await transporter.verify();
    return true;
  } catch (err) {
    console.warn("[mail] SMTP verification failed:", (err as Error).message);
    return false;
  }
}

/** Sends the enquiry to the sales inbox. Throws if that fails. */
export async function sendSalesNotification(req: ViewingRequest) {
  const mail = salesEmail(req);
  await transporter.sendMail({
    from,
    to: config.mail.salesInbox,
    replyTo: { name: req.name, address: req.email },
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });
}

/** Sends the visitor their confirmation. Returns false (never throws) on failure. */
export async function sendVisitorConfirmation(req: ViewingRequest): Promise<boolean> {
  if (!config.mail.sendConfirmation) return false;
  const mail = confirmationEmail(req);
  try {
    await transporter.sendMail({
      from,
      to: { name: req.name, address: req.email },
      replyTo: config.mail.salesInbox,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return true;
  } catch (err) {
    console.warn("[mail] confirmation email failed:", (err as Error).message);
    return false;
  }
}
