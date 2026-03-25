export type CreateProjectInput = {
    name: string;
    description: string | null;
};
export type CreateProjectErrors = {
    name?: string;
    description?: string;
};
export declare function validateCreateProject(input: CreateProjectInput): CreateProjectErrors | null;
