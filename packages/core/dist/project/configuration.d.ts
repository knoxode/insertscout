import { ProjectConfiguration } from "server/projects/types";
export declare class ProjectConfigurationError extends Error {
    constructor(message: string);
}
export declare function updateProjectConfiguration(projectId: string, config: ProjectConfiguration): Promise<void>;
//# sourceMappingURL=configuration.d.ts.map