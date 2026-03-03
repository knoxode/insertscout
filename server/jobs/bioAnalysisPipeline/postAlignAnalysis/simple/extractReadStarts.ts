import { spawnTool } from "../tools";
import { buildSamtoolsReadStartArgs } from "../tools/samtools";
import readline from "readline";
import { ReadStart } from "../types";

export default async function extractReadStarts(inputBam: string): Promise<ReadStart[]> {
  const proc = spawnTool("samtools", buildSamtoolsReadStartArgs(inputBam));
  const rl = readline.createInterface({ input: proc.stdout, crlfDelay: Infinity });
  const readStarts: ReadStart[] = [];

  for await (const line of rl) {
    if (!line) continue;

    const fields = line.split("\t");
    const flag = parseInt(fields[1], 10);
    const chr = fields[2];
    const pos = parseInt(fields[3], 10);
    const strand = (flag & 16) ? "-" : "+";

    readStarts.push({ chr, position: pos, strand, });
  }

  await new Promise((resolve, reject) => {

    proc.on("close", code =>
      code === 0 ? resolve(null) : reject(new Error(`samtools exited ${code}`))
    );
  });
  return readStarts;
}
