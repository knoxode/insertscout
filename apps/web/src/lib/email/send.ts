import type { ReactElement } from "react";
import { Resend } from "resend";

type SendEmailArgs = {
  to: string;
  subject: string;
  react: ReactElement;
  devMessage?: string;
};

export async function sendEmail({
  to,
  subject,
  react,
  devMessage,
}: SendEmailArgs) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured. Set RESEND_API_KEY.");
    }

    console.log(
      `\n[dev email]\nTo: ${to}\nSubject: ${subject}${
        devMessage ? `\n${devMessage}` : ""
      }\n`,
    );

    return { dev: true };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: "InsertScout <noreply@tha.haus>",
    to: [to],
    subject,
    react,
  });

  if (error) throw error;
  return data;
}
