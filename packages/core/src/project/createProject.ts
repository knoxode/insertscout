import { validateCreateProject } from "../project/validation";
import { computeRetentionExpiry } from "../project/retention";
import { createProjectDB } from "@insertscout/db/operations/projects";

export type FormErrors = {
  name?: string;
  description?: string;
};

export type CreateProjectResult =
  | { success: false; errors: FormErrors }
  | { success: true; id: string };

export async function createProjectCore({
  inputName,
  inputDescription,
  userId
}: {
  inputName: string;
  inputDescription: string;
  userId: string;
}): Promise<CreateProjectResult> {

  const validationInput = {
    name: inputName,
    description: inputDescription
  };

  const errors = validateCreateProject(validationInput);

  if (errors) {
    return { success: false, errors };
  }

  const expiry = computeRetentionExpiry();

  const id = await createProjectDB(
    userId,
    inputName,
    inputDescription,
    expiry
  );

  return { success: true, id };
}
