import { ReadStart } from "../types";


type Cluster = {
  chr: string;
  start: number;
  end: number;
  readCount: number;
  reads: ReadStart[];
}


export default async function clusterReadStacks(inputReadStarts: ReadStart[]) {
  //Group by chr
  //sort by position
  //merge consecutive reads within window
  //count reads per cluster
}
