import "server-only";
import { Resend } from "resend";
import type { EmailSender } from "./settings";

// Sends the sign-in email. Plain text plus a minimal HTML version: email clients
// handle both, and there's nothing here worth a template engine.

export async function sendSignInLink(sender: EmailSender, input: { to: string; url: string; appName: string }) {
  if (sender.kind === "console") {
    // Local development without Resend. Never used on Vercel (settings.ts requires Resend there).
    console.log(`\n[auth] Sign-in link for ${input.to}:\n${input.url}\n`);
    return;
  }

  const { error } = await new Resend(sender.apiKey).emails.send({
    from: sender.from,
    to: input.to,
    subject: `Sign in to ${input.appName}`,
    text: `Open this link to sign in to ${input.appName}:\n\n${input.url}\n\nIt works once and expires in 10 minutes. If you didn't ask for it, ignore this email.`,
    html: `<p>Open this link to sign in to ${escapeHtml(input.appName)}:</p>
<p><a href="${escapeHtml(input.url)}">Sign in</a></p>
<p>It works once and expires in 10 minutes. If you didn't ask for it, ignore this email.</p>`,
  });
  if (error) {
    // Logged with the reason but not the link, which is a credential.
    throw new Error(`Couldn't send the sign-in email: ${error.message}`);
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
