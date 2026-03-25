import type { ConnectionOptions } from "bullmq";

function getEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const redisConnection: ConnectionOptions = {
  host: getEnv("REDIS_HOST", "localhost"),
  port: Number(getEnv("REDIS_PORT", "6379")),
  password: process.env.REDIS_PASSWORD,

  maxRetriesPerRequest: null
};
