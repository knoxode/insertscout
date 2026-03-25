export class ProjectTransitionError extends Error {
    constructor(message) {
        super(message);
        this.name = "ProjectTransitionError";
    }
}
