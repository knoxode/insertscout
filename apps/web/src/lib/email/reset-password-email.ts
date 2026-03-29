import { Resend } from "resend";
import { EmailTemplate } from "@/lib/email/template";

type SendVerificationEmailArgs = {
  to: string;
  url: string;
  firstName?: string | null;
};

export async function sendPasswordResetEmail({
  to,
  url,
  firstName,
}: SendVerificationEmailArgs) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("Email not configured");
  }

  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from: "InsertScout <noreply@tha.haus>",
    to: [to],
    subject: "Password Reset Request",
    react: EmailTemplate({
      firstName: firstName?.trim()?.split(/\s+/)[0] ?? "there",
      message: "Click the button below to reset your password.",
      ctaHref: url,
      ctaLabel: "Reset Password",
    }),
  });

  if (error) {
    throw error;
  }

  return data;
}
