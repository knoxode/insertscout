"use server";

import { redirect } from "next/navigation";
import { sendToBetterAuth } from "@/src/lib/authPage/formSubmission";
import type { AuthMode } from "@/src/features/auth/AuthBox";
import type { formFields } from "@/src/lib/authPage/formSubmission";

export async function submitAuthAction(
  mode: AuthMode,
  form: formFields
) {
  const result = await sendToBetterAuth({ mode, form });

  if (!result || result.error) {
    return { error: result?.error ?? "Authentication failed" };
  }

  redirect("/projects");
}

