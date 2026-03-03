import path from "path";
import { spawnTool } from "./tools";
import {
  buildsamtoolsDropUnmappedArgs,
  buildSamtoolsSortArgs,
  buildSamtoolsIndexArgs
} from "./tools/samtools";

export default function detectInsertionRegions({
  inputBam,
  outputPath
}: {
  inputBam: string;
  outputPath: string;
}) {
  return new Promise((resolve, reject) => {

  });
}
