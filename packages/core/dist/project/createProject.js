import { validateCreateProject } from "../project/validation";
import { computeRetentionExpiry } from "../project/retention";
import { createProjectDB } from "@insertscout/db/operations/projects";
export async function createProjectCore({ inputName, inputDescription, userId }) {
    const validationInput = {
        name: inputName,
        description: inputDescription
    };
    const errors = validateCreateProject(validationInput);
    if (errors) {
        return { success: false, errors };
    }
    const expiry = computeRetentionExpiry();
    const id = await createProjectDB(userId, inputName, inputDescription, expiry);
    return { success: true, id };
}
