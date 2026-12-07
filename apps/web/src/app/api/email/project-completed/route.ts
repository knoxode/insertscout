import emailValidation from "@/lib/email/auth";
import { EmailTemplate } from "@/lib/email/template";
import { getCurrentUserCore } from "@insertscout/core/users/getCurrent";
import { findProjectOwnedByUser } from "@insertscout/db/queries/primitives";
import { Resend } from "resend";
import { firstName as firstNameOf } from "@insertscout/core/format/person";

type RequestBody = {
  projectId: string;
  userId: string;
  message: string;
};

export async function POST(request: Request) {
  if (!emailValidation(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.RESEND_API_KEY) {
    return Response.json({ error: "Email not configured" }, { status: 503 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const body = (await request.json().catch(() => null)) as Partial<RequestBody>;

  const projectId = body?.projectId?.trim();
  const userId = body?.userId?.trim();

  if (!projectId || !userId) {
    return Response.json(
      { error: "projectId and userId are required" },
      { status: 400 },
    );
  }

  const project = await findProjectOwnedByUser(projectId, userId);
  const user = await getCurrentUserCore(userId);

  const message =
    body?.message?.trim() ||
    `Your analysis for project: ${project?.name} is complete.`;

  if (!project) {
    return Response.json({ error: "Project not found" }, { status: 404 });
  }

  if (project.userId !== userId) {
    return Response.json({ error: "User mismatch" }, { status: 403 });
  }

  if (user.userEmailPreference === "out") {
    return Response.json({ skipped: true });
  }

  const { data, error } = await resend.emails.send({
    from: "InsertScout <noreply@tha.haus>",
    to: [user.email],
    subject: `Analysis complete: ${project.name ?? "your project"}`,
    react: EmailTemplate({
      firstName: firstNameOf(user.name),
      message,
    }),
  });

  if (error) {
    return Response.json({ error }, { status: 500 });
  }

  return Response.json({ data });
}
