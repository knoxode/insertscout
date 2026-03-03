import { spawn } from "child_process";

export function spawnTool(
  command: string,
  args: string[],
) {
  return spawn(command, args, {
    stdio: ["pipe", "pipe", "pipe"],
  });
}
