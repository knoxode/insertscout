import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: false,
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  transpilePackages: [
    "@insertscout/core",
    "@insertscout/db",
    "@insertscout/storage",
    "pg",
  ]
};

export default nextConfig;
