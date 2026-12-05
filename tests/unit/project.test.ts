import { describe, expect, it } from "bun:test";

import { computeProjectReadiness } from "../../packages/core/src/project/readiness";
import { validateCreateProject } from "../../packages/core/src/project/validation";

describe("validateCreateProject", () => {
  it("requires a name", () => {
    expect(validateCreateProject({ name: "   ", description: null })).toEqual({
      name: "Project name is required.",
    });
  });

  it("rejects short names", () => {
    expect(validateCreateProject({ name: "abc", description: null })).toEqual({
      name: "Project name must be at least 5 characters.",
    });
  });

  it("rejects long descriptions", () => {
    expect(
      validateCreateProject({
        name: "Valid name",
        description: "x".repeat(201),
      }),
    ).toEqual({
      description: "Description must be under 200 characters.",
    });
  });

  it("accepts valid input", () => {
    expect(
      validateCreateProject({ name: "Valid name", description: "ok" }),
    ).toBeNull();
  });
});

describe("computeProjectReadiness", () => {
  const baseProject = {
    id: "project-1",
    status: "DRAFT" as const,
    configuration: {
      genomeAssemblyId: null,
      tdnaAssemblyId: null,
      annotationId: null,
      parametersJson: {},
    },
  };

  it("blocks when there are no ready samples or genome", () => {
    const result = computeProjectReadiness(baseProject, []);
    expect(result.isReady).toBe(false);
    expect(result.blockingReasons).toContain(
      "No samples have been uploaded to this project.",
    );
    expect(result.blockingReasons).toContain(
      "A genome assembly must be selected.",
    );
    expect(result.warnings).toContain(
      "No Ti Plasmid selected. Insertion inference will be less precise.",
    );
  });

  it("is ready with a ready sample and a genome", () => {
    const result = computeProjectReadiness(
      {
        ...baseProject,
        configuration: {
          ...baseProject.configuration,
          genomeAssemblyId: "genome-1",
        },
      },
      [{ id: "sample-1", status: "READY", deletedAt: null }],
    );
    expect(result.isReady).toBe(true);
    expect(result.hasSamples).toBe(true);
    expect(result.hasGenome).toBe(true);
    expect(result.hasTdna).toBe(false);
  });

  it("ignores deleted samples", () => {
    const result = computeProjectReadiness(
      {
        ...baseProject,
        configuration: {
          ...baseProject.configuration,
          genomeAssemblyId: "genome-1",
        },
      },
      [{ id: "sample-1", status: "READY", deletedAt: new Date() }],
    );
    expect(result.isReady).toBe(false);
    expect(result.hasSamples).toBe(false);
  });
});
