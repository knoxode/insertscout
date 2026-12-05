import { EmailTemplate } from "@/lib/email/template";
import { sendEmail } from "@/lib/email/send";

type SendVerificationEmailArgs = {
  to: string;
  url: string;
  firstName?: string | null;
};

export async function sendVerificationEmail({
  to,
  url,
  firstName,
}: SendVerificationEmailArgs) {
  return sendEmail({
    to,
    subject: "Verify your email address",
    react: EmailTemplate({
      firstName: firstName?.trim()?.split(/\s+/)[0] ?? "there",
      message: "Click the button below to verify your email address.",
      ctaHref: url,
      ctaLabel: "Verify email address",
    }),
    devMessage: `Verification URL: ${url}`,
  });
}
