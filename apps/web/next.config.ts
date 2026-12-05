import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false,
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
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
