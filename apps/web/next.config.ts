import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false,
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  // The repo has its own AGENTS.md at the root; don't let `next dev` write a
  // generated one into apps/web.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  transpilePackages: [
    "@insertscout/core",
    "@insertscout/db",
    "@insertscout/logger",
    "@insertscout/storage",
    "pg",
  ],
  serverExternalPackages: ["pino", "pino-pretty"],
};

export default nextConfig;
