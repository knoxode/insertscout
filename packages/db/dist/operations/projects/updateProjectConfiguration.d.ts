import { db } from "../../db";
import { ProjectConfiguration } from "./types";
export declare class ProjectConfigurationError extends Error {
    constructor(message: string);
}
type Tx = Parameters<typeof db.transaction>[0] extends (tx: infer T) => any ? T : never;
export declare function updateProjectConfiguration(projectId: string, config: ProjectConfiguration, tx?: Tx): Promise<void>;
export {};
