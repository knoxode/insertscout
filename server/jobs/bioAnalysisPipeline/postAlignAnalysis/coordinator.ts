import type {
  AnalysisCoordinatorInput,
  JobAnalysisResult
} from "../types";

import { Orchestration as simpleAnalysisOrchestration } from "./simple/Orchestration";
import { Orchestration as advancedAnalysisOrchestration } from "./advanced/Orchestration";

export default async function AnalysisCoordinator(
  input: AnalysisCoordinatorInput
): Promise<JobAnalysisResult> {

  // SIMPLE MODE
  if (input.mode === "simple") {
    return simpleAnalysisOrchestration({
      inputBamPath: input.inputBamPath,
      workspacePath: input.workspacePath,
      referenceFastaPath: input.referenceFastaPath,
      threads: input.threads
    });
  }

  // ADVANCED MODE
  if (input.mode === "advanced") {

    if (!input.assemblyFastaPath) {
      throw new Error(
        "Advanced analysis requires assemblyFastaPath."
      );
    }

    return advancedAnalysisOrchestration({
      inputBamPath: input.inputBamPath,
      workspacePath: input.workspacePath,
      referenceFastaPath: input.referenceFastaPath,
      assemblyFastaPath: input.assemblyFastaPath,
      threads: input.threads
    });
  }

  // Exhaustiveness safety — ensures future modes cannot slip through
  const _exhaustive: never = input;
  throw new Error("Unhandled analysis mode.");

}
