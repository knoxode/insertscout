/**
 * Raised when a user uploads a file that is already stored as a live
 * reference. The API route maps this to a 409 instead of a 500.
 */
export class ReferenceUploadConflictError extends Error {
  readonly code = "REFERENCE_ALREADY_UPLOADED";
  readonly originalFilename: string;

  constructor(originalFilename: string) {
    super(
      `"${originalFilename}" has already been uploaded. Delete the existing reference before uploading it again.`
    );
    this.name = "ReferenceUploadConflictError";
    this.originalFilename = originalFilename;
  }
}
