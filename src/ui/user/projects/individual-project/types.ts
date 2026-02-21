import { InferSelectModel } from "drizzle-orm";
import { projects, sampleUploads, user } from "@/src/db/schema";

export type Project = InferSelectModel<typeof projects>;
export type SampleUpload = InferSelectModel<typeof sampleUploads>;
export type User = InferSelectModel<typeof user>;
