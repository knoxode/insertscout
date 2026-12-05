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
  // Pino's pretty transport spawns a worker thread and must resolve its own
  // files from node_modules, so it cannot be bundled into the worker.
  external: ["pino", "pino-pretty"],
});
