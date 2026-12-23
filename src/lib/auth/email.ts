import { env } from "cloudflare:workers";
import { BRAND } from "@/lib/utils";

/** The domain must be enabled for Email Sending in the Cloudflare account. */
const SENDER = "no-reply@hnwuan.io.vn";
const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Sends one transactional message with a single button through Cloudflare Email Service. */
export async function sendLink(to: string, m: { subject: string; text: string; button: string; url: string; note: string }) {
  await env.EMAIL.send({
    to,
    from: { email: SENDER, name: BRAND },
    subject: m.subject,
    text: `${m.text}\n\n${m.url}\n\n${m.note}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0f172a"><h2>${BRAND}</h2><p>${escape(m.text)}</p>
<p><a href="${escape(m.url)}" style="display:inline-block;background:#0891b2;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">${escape(m.button)}</a></p>
<p style="color:#64748b;font-size:13px">${escape(m.note)}</p></div>`,
  });
}
