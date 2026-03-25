export class SampleTransitionError extends Error {
    constructor(message) {
        super(message);
        this.name = "SampleTransitionError";
    }
}
