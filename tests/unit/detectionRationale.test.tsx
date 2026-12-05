import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { DetectionRationale } from "../../apps/web/src/ui/detection/DetectionRationale";
import type { InsertionLocus } from "../../packages/core/src/analysis/insertion";
import type { DetectionDiagnostics } from "../../packages/core/src/analysis/detectionSummary";

const rescuedLocus: InsertionLocus = {
  chr: "synth_chr1",
  strand: "+",
  position: 10_000,
  positions: [10_000],
  supportingReads: ["r1", "r2"],
  support: 2,
  kind: "cassette",
  confidence: "high",
  rescued: true,
  rescuedSupport: 1,
};

const diagnostics: DetectionDiagnostics = {
  readsWithAlignments: 12,
  classified: { genome_cassette_junction: 2, genome_only: 10 },
  plasmidMappedReads: 2,
  genomeMappedReads: 12,
  primaryChimericReads: 1,
  chimericReads: 2,
  rescuedReads: 1,
};

describe("DetectionRationale", () => {
  it("renders the verdict, read composition and salvage provenance", () => {
    const html = renderToStaticMarkup(
      <DetectionRationale
        insertions={[rescuedLocus]}
        detection={diagnostics}
      />,
    );

    expect(html).toContain("1 cassette insertion detected");
    expect(html).toContain("Why this call?");
    expect(html).toContain("spanned both");
    expect(html).toContain("recovered from soft-clipped flanks");
    expect(html).toContain("Locus evidence");
    expect(html).toContain("synth_chr1:10000");
    expect(html).toContain("recovered from a soft clip");
    expect(html).toContain("high-confidence");
  });

  it("renders the no-junction explanation for an empty result", () => {
    const html = renderToStaticMarkup(
      <DetectionRationale
        insertions={[]}
        detection={{
          readsWithAlignments: 268,
          classified: { backbone_only: 268 },
          plasmidMappedReads: 268,
          genomeMappedReads: 0,
          primaryChimericReads: 0,
          chimericReads: 0,
          rescuedReads: 0,
        }}
      />,
    );

    expect(html).toContain("No T-DNA/genome junction reads");
    expect(html).toContain("vector backbone");
    expect(html).toContain("cannot localise a cassette insertion");
    expect(html).not.toContain("Locus evidence");
  });
});
