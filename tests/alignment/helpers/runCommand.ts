import { spawn } from "child_process";

export function runCommand(cmd: string, args: string[]) {
  return new Promise<string>((resolve, reject) => {
    const p = spawn(cmd, args);
    let out = "";

    p.stdout.on("data", (d) => (out += d.toString()));
    p.stderr.on("data", (d) => process.stderr.write(d));

    p.on("close", (code) => {
      if (code !== 0) reject(new Error(`${cmd} failed`));
      else resolve(out);
    });

    p.on("error", reject);
  });
}
