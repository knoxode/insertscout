import fs from "fs";
export default function appendFasta(inputPath: string, genomicRef: boolean, outputStream: fs.WriteStream): Promise<void>;
