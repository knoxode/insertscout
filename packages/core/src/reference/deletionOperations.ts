/**
 * Narrow indirection over the reference-deletion database operations.
 *
 * Keeping the import surface in one small module makes the core workflow easy
 * to exercise in unit tests without mocking the whole `operations/deletion`
 * barrel (which other suites also use).
 */
export {
  findOwnedAnnotationForDeletion,
  findOwnedAssemblyForDeletion,
  getAnnotationUsage,
  getAssemblyUsage,
  hardDeleteAnnotation,
  hardDeleteAssembly,
  softDeleteAnnotation,
  softDeleteAssembly,
} from "@insertscout/db/operations/deletion";
