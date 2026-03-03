import extractReadStarts from "./extractReadStarts";
import clusterReadStacks from "./clusterReadStacks";
import determineOrientation from "./determineOrientation";
import selectMainRegion from "./selectMainRegion";
import type { JobAnalysisResult } from "./../types";

type Input = {
  inputBam: string;
  outputPath: string;
};

export default async function postAlignmentAnalysis({
  inputBam,
  outputPath,
}: Input): Promise<JobAnalysisResult> {

  const readStarts = await extractReadStarts(inputBam);

  const clusters = clusterReadStacks(readStarts);

  const annotatedClusters = determineOrientation(clusters);

  const mainRegion = selectMainRegion(annotatedClusters);

  const totalMappedReads = readStarts.length;

  return {
    mainRegion,
    peaks: annotatedClusters,
    totalMappedReads,
  };
}
