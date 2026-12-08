import type { ConnectionOptions } from "bullmq";

function getEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

const LOCAL_REDIS_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "redis",
]);

function assertLocalDevelopmentRedis(host: string): void {
  if (process.env.NODE_ENV === "production") return;
  if (process.env.ALLOW_REMOTE_DEV_DB === "1") return;

  if (LOCAL_REDIS_HOSTS.has(host) || host.endsWith(".local")) return;

  throw new Error(
    `Refusing to connect to remote Redis host "${host}" outside production. ` +
      "Start local services with ./scripts/dev-services.sh, or set " +
      "ALLOW_REMOTE_DEV_DB=1 for throwaway remote services.",
  );
}

const redisHost = getEnv("REDIS_HOST", "localhost");
assertLocalDevelopmentRedis(redisHost);

export const redisConnection: ConnectionOptions = {
  host: redisHost,
  port: Number(getEnv("REDIS_PORT", "6379")),
  password: process.env.REDIS_PASSWORD,

  maxRetriesPerRequest: null
};
