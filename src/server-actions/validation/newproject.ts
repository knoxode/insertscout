export type CreateProjectInput = {
  name: string;
  description: string | null;
};

export type CreateProjectErrors = {
  name?: string;
  description?: string;
};

const LENGTH_MIN = 5;
const LENGTH_MAX = 200;

// Allow letters, numbers, spaces, hyphens, underscores
const TEXT_REGEX = /^[a-zA-Z0-9 _-]+$/;

export function validateCreateProject(
  input: CreateProjectInput
): CreateProjectErrors | null {
  const errors: CreateProjectErrors = {};

  const name = input.name?.trim() ?? "";
  const description = input.description?.trim() ?? "";

  if (!name) {
    errors.name = "Project name is required";
  } else if (name.length < LENGTH_MIN) {
    errors.name = `Project name must be at least ${LENGTH_MIN} characters`;
  } else if (name.length > LENGTH_MAX) {
    errors.name = `Project name must be at most ${LENGTH_MAX} characters`;
  } else if (!TEXT_REGEX.test(name)) {
    errors.name =
      "Project name may only contain letters, numbers, spaces, hyphens, and underscores";
  }

  if (description && description.length > 200) {
    errors.description = "Description must be at most 200 characters";
  } else if (description.length > 0 && !TEXT_REGEX.test(description)) {
    errors.description = "Descripton may only contain letter, numbers, spaces, hyphens, and underscores";
  }

  return Object.keys(errors).length > 0 ? errors : null;
}
