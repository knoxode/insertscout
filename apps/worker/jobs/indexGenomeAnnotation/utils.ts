import { spawn } from "child_process";

export function spawnPromise(cmd: string, args: string[], opts: any = {}): Promise<{ code: number }> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, opts);
    p.on("error", (err) => reject(err));
    p.on("close", (code) => resolve({ code: code ?? 1 }));
  });
}
