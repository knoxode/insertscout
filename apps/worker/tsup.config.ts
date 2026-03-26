import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["worker/index.ts"],
  outDir: "dist",
  format: ["cjs"],
  platform: "node",
  target: "es2022",
  bundle: true,
  clean: true,
  dts: false,
  noExternal: [/^@insertscout\//],
});
