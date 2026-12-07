import { EmailTemplate } from "@/lib/email/template";
import { sendEmail } from "@/lib/email/send";
import { firstName as firstNameOf } from "@insertscout/core/format/person";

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
      firstName: firstNameOf(firstName),
      message: "Click the button below to verify your email address.",
      ctaHref: url,
      ctaLabel: "Verify email address",
    }),
    devMessage: `Verification URL: ${url}`,
  });
}
