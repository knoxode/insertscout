export type CreateProjectInput = {
  name: string;
  description: string | null;
};

export type CreateProjectErrors = {
  name?: string;
  description?: string;
};

export function validateCreateProject(
  input: CreateProjectInput
): CreateProjectErrors | null {
  const errors: CreateProjectErrors = {};

  const name = input.name.trim();

  if (!name) {
    errors.name = "Project name is required.";
  } else if (name.length < 5) {
    errors.name = "Project name must be at least 3 characters.";
  } else if (name.length > 40) {
    errors.name = "Project name must be under 120 characters.";
  }

  if (input.description && input.description.length > 200) {
    errors.description = "Description must be under 200 characters.";
  }

  return Object.keys(errors).length > 0 ? errors : null;
}
