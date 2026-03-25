import { projects, sampleUploads } from "../../schema";
export type ProjectConfiguration = {
    genomeAssemblyId: string | null;
    tdnaAssemblyId: string | null;
    annotationId: string | null;
    parametersJson: Record<string, unknown>;
};
export type ProjectAggregate = {
    id: string;
    status: typeof projects.$inferSelect["status"];
    configuration: ProjectConfiguration;
};
export type SampleUploadStatus = typeof sampleUploads.$inferSelect["status"];
export type SampleSummary = {
    id: string;
    status: typeof sampleUploads.$inferSelect["status"];
    deletedAt: Date | null;
};
export type DBDraftProjectDTO = {
    project: {
        id: string;
        name: string;
        description: string | null;
        createdAt: Date;
        status: typeof projects.$inferSelect["status"];
        configuration: {
            genomeAssemblyId: string | null;
            tdnaAssemblyId: string | null;
            annotationId: string | null;
            parametersJson: Record<string, unknown>;
        };
    };
    samples: {
        id: string;
        originalFilename: string;
        status: typeof sampleUploads.$inferSelect["status"];
        fileSizeBytes: number;
        createdAt: Date;
        deletedAt: Date | null;
    }[];
    selectableReferences: {
        genomeAssemblies: {
            id: string;
            name: string;
            version: string;
        }[];
        tdnaAssemblies: {
            id: string;
            name: string;
            version: string;
        }[];
        annotations: {
            id: string;
            name: string;
            version: string | null;
            assemblyId: string;
        }[];
    };
};
