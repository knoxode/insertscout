import { EmailTemplate } from "@/lib/email/template";
import { sendEmail } from "@/lib/email/send";
import { firstName as firstNameOf } from "@insertscout/core/format/person";

type SendPasswordResetEmailArgs = {
  to: string;
  url: string;
  firstName?: string | null;
};

export async function sendPasswordResetEmail({
  to,
  url,
  firstName,
}: SendPasswordResetEmailArgs) {
  return sendEmail({
    to,
    subject: "Password Reset Request",
    react: EmailTemplate({
      firstName: firstNameOf(firstName),
      message: "Click the button below to reset your password.",
      ctaHref: url,
      ctaLabel: "Reset Password",
    }),
    devMessage: `Password reset URL: ${url}`,
  });
}
