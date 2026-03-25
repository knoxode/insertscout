import { spawn } from "child_process";
export function spawnTool(command, args) {
    return spawn(command, args, {
        stdio: ["pipe", "pipe", "pipe"],
    });
}
