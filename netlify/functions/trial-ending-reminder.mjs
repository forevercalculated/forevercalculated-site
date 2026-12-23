import { getStore } from "@netlify/blobs";
import { normEmail } from "../lib/common.mjs";
import { enforcedFor, launchMs, getBilling, setBilling, sendEmail, mail, DAY, TRIAL_DAYS } from "../lib/billing.mjs";

// Runs hourly. Emails each member once, about 6 hours before their free trial ends (Kenneth, 23 Dec 2026).
// Covers Stripe trials (card added, billing.trialEnd) and existing members' 3 day grace period (no card yet).
const WINDOW = 6 * 3600 * 1000;
const fmtTime = (ms) => new Date(ms).toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "long", timeZone: "Europe/London" });

export default async () => {
  const launch = launchMs();
  const now = Date.now();
  const us = getStore({ name: "users", consistency: "strong" });
  const list = await us.list();
  let sent = 0;
  for (const b of list.blobs || []) {
    try {
      const u = await us.get(b.key, { type: "json" });
      if (!u || !u.email) continue;
      const email = normEmail(u.email);
      if (!enforcedFor(email)) continue;
      const bill = (await getBilling(email)) || {};
      const done = bill.reminders || {};
      if (done.h6) continue;
      let end = null, hasCard = false;
      if (bill.status === "trialing" && bill.trialEnd && !bill.cancelAtPeriodEnd) { end = bill.trialEnd * 1000; hasCard = true; }
      else if (!["trialing", "active", "past_due"].includes(bill.status) && launch && Date.parse(u.createdAt) < launch) end = launch + TRIAL_DAYS * DAY;
      if (!end || end <= now || end - now > WINDOW) continue;
      const m = mail.trialEndingSoon(u.firstName, hasCard, fmtTime(end));
      await sendEmail({ to: email, ...m });
      await setBilling(email, { reminders: { ...done, h6: new Date().toISOString() } });
      sent++;
    } catch (e) { console.error("trial-ending-reminder", b.key, e); }
  }
  return new Response(JSON.stringify({ sent }), { status: 200 });
};
export const config = { schedule: "@hourly" };
