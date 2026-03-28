export function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value || value.trim() === "") {
    throw new Error(`[ENV] Missing required environment variable: ${name}`);
  }

  return value;
}

export function requireNumberEnv(name: string): number {
  const value = requireEnv(name);
  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    throw new Error(`[ENV] Environment variable ${name} must be a number. Got: ${value}`);
  }

  return parsed;
}
