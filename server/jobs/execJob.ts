import { runAlignment } from "./bioAnalysisPipeline/Alignment";
import { claimNextJobRun, loadJobExecutionContext, markJobRunCompleted, markJobRunFailed } from "./bioAnalysisPipeline/dbTransitions";
import filterUnmappedReads from "./bioAnalysisPipeline/filterUnmappedReads";

export default async function runJob({
  workerId
}: {
  workerId: string;
}) {

  const outputPath = "";
  const threads = 8;

  const claim = await claimNextJobRun(workerId);

  if (!claim) {
    return; // no job available
  }

  const { jobId, jobRun } = claim;

  const {
    fastqPath,
    genomeFastaPath,
    tdnaFastaPath,
    annotationPath,
    parameters,
  } = await loadJobExecutionContext(jobId);

  //Run the Alignment to the genome.
  const { bamPath: alignedBamPath } = await runAlignment({
    fastqPath: fastqPath,
    referencePath: genomeFastaPath,
    outputPath: outputPath,
    threads: threads
  });
  // Filter Unmapped Reads
  const { bamPath: filteredBamPath } = await filterUnmappedReads({
    inputBam: alignedBamPath,
    outputPath: outputPath,
    threads: threads
  });
  //Do some processing
  // Coordinates of main read stacks
  // Handedness of inserion (from the Left Border, or Right border)
  // Provide/highlight the region with the most reads - will use this later to set the default window region of the visualisation tool.

  // Return a 
}
