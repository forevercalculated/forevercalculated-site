import { json } from "../lib/common.mjs";
import { launchMsFrom } from "../lib/billing-core.mjs";

// Public: tells the page whether to show the free-trial wording.
export default async () => {
  const mode = "on"; // 3 day free trial then £5.99 a month (23 Dec 2026); students free
  const l = launchMsFrom(process.env);
  return json({ mode, trialDays: 3, priceGbp: 5.99, launchAt: l ? new Date(l).toISOString() : null });
};
export const config = { path: "/api/billing-config" };
