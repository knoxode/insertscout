export type ProjectBase = {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  completedAt: Date;
  status:
  | "ARCHIVED"
  | "DRAFT"
  | "ANALYSIS_RUNNING"
  | "ANALYSIS_COMPLETE"
  | "ANALYSIS_FAILED";
};
