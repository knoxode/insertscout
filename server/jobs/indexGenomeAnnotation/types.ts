import type { Job as BullJob } from "bullmq";

export type IndexGenomeAnnotationInput = {
  annotationId: string;
  workerId?: string;
  bullJob?: BullJob;
};

export type IndexResult = {
  gzPath: string;
  indexPath: string;
};
