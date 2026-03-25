export type FormErrors = {
    name?: string;
    description?: string;
};
export type CreateProjectResult = {
    success: false;
    errors: FormErrors;
} | {
    success: true;
    id: string;
};
export declare function createProjectCore({ inputName, inputDescription, userId }: {
    inputName: string;
    inputDescription: string;
    userId: string;
}): Promise<CreateProjectResult>;
