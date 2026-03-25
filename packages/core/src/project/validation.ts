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
  const minProjectNameLength = 5;
  const maxProjectNameLength = 40;
  const maxDescriptionLength = 200;

  const errors: CreateProjectErrors = {};

  const name = input.name.trim();

  if (!name) {
    errors.name = "Project name is required.";
  } else if (name.length < minProjectNameLength) {
    errors.name = `Project name must be at least ${minProjectNameLength} characters.`;
  } else if (name.length > maxProjectNameLength) {
    errors.name = `Project name must be under ${maxProjectNameLength} characters.`;
  }

  if (input.description && input.description.length > maxDescriptionLength) {
    errors.description = `Description must be under ${maxDescriptionLength} characters.`;
  }

  return Object.keys(errors).length > 0 ? errors : null;
}
