import Notification from "../models/Notification.js";
import User from "../models/User.js";
import EventOutbox from "../models/EventOutbox.js";
import { randomUUID } from "node:crypto";

const enabled = () => process.env.AUTOMATION_ENABLED !== "false";

async function sendEmail(to, subject, message) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM || !to) return { skipped: true, channel: "email" };
  const response = await fetch("https://api.resend.com/emails", {
    signal: AbortSignal.timeout(8000),
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text: message })
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return { sent: true, channel: "email" };
}

async function sendWhatsApp(to, message) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId || !to) return { skipped: true, channel: "whatsapp" };
  const digits = String(to).replace(/[^\d]/g, "");
  const normalizedTo = digits.startsWith("0") && digits.length === 11 ? `88${digits}` : digits;
  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    signal: AbortSignal.timeout(8000),
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: normalizedTo, type: "text", text: { preview_url: false, body: message.slice(0, 4000) } })
  });
  if (!response.ok) throw new Error(`WhatsApp provider returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return { sent: true, channel: "whatsapp" };
}

export async function publishAutomationEvent(event) {
  if (!enabled() || !process.env.N8N_WEBHOOK_URL) return { skipped: true };
  const eventName = event.event || "inventrexx.event";
  const eventKey = event.eventKey || `${eventName}-${randomUUID()}`;
  try {
    await EventOutbox.create({ eventKey, event: eventName, data: event.data || {} });
    return { queued: true, eventKey };
  } catch (error) {
    if (error?.code === 11000) return { duplicate: true, eventKey };
    console.error("Could not queue automation event:", error.message);
    return { error: error.message };
  }
}

export async function processAutomationOutbox() {
  if (!enabled() || !process.env.N8N_WEBHOOK_URL) return;
  const events = await EventOutbox.find({ status: "pending", nextAttemptAt: { $lte: new Date() } }).sort({ createdAt: 1 }).limit(20);
  for (const item of events) {
    try {
      const response = await fetch(process.env.N8N_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": item.eventKey, ...(process.env.N8N_WEBHOOK_SECRET ? { "X-InventreXX-Secret": process.env.N8N_WEBHOOK_SECRET } : {}) },
        body: JSON.stringify({ source: "inventrexx", event: item.event, eventKey: item.eventKey, occurredAt: item.createdAt, data: item.data }),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error(`n8n webhook returned ${response.status}`);
      item.status = "delivered"; item.deliveredAt = new Date(); item.lastError = "";
      await item.save();
    } catch (error) {
      item.attempts += 1; item.lastError = error.message.slice(0, 1000);
      item.status = item.attempts >= 12 ? "failed" : "pending";
      item.nextAttemptAt = new Date(Date.now() + Math.min(60, 2 ** item.attempts) * 60 * 1000);
      await item.save();
      console.error("Automation event delivery failed:", item.eventKey, error.message);
    }
  }
}

export async function notifyUser({ userId, type = "system", title, message, metadata = {}, dedupeKey }) {
  if (!enabled() || !userId || !title || !message) return null;
  let notification;
  try {
    notification = await Notification.create({ user: userId, type, title, message, metadata, ...(dedupeKey ? { dedupeKey: `${dedupeKey}-${userId}` } : {}) });
  } catch (error) {
    if (error?.code === 11000) return null;
    console.error("Could not create in-app notification:", error.message);
    return null;
  }
  let user;
  try { user = await User.findById(userId).select("email phoneNumber name"); } catch (error) { console.error("Could not load notification recipient:", error.message); return notification; }
  if (!user) return notification;
  const whatsappTo = user.phoneNumber || (user.role === "admin" ? process.env.WHATSAPP_DEFAULT_TO : "");
  const results = await Promise.allSettled([
    sendEmail(user.email, title, message),
    sendWhatsApp(whatsappTo, message)
  ]);
  results.filter(x => x.status === "rejected").forEach(x => console.error("Notification delivery failed:", x.reason?.message));
  return notification;
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: "admin", active: true }).select("_id");
  await Promise.all(admins.map(admin => notifyUser({ ...payload, userId: admin._id })));
}
