export class SampleTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SampleTransitionError";
  }
}
