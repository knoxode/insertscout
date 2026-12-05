# Insertion inference

## Biological inference summary

> TAIL-PCR products are classified by what they physically contain, not by whether a border motif is present. A read that maps partly to the T-DNA cassette (between RB and LB) and partly to the plant genome is an insertion junction; a genome–backbone junction is reported separately as aberrant vector integration. T-DNA-only and genome-only reads are common non-informative products and never become loci. Because borders are often deleted, the border motif is not required. Short genomic flanks are recovered from soft clips. A locus needs two supporting reads for high confidence; single-read calls remain low-confidence.

## Why these choices

TAIL-PCR uses nested T-DNA-specific primers with an arbitrary degenerate primer. A successful product is chimeric: T-DNA border sequence joined to plant genomic sequence. The literature also documents common non-informative products:

- vector/T-DNA only (~20%),
- plant genome only (~13%),
- T-DNA border only (~28%).

Only the chimeric class localises an insertion. Wu et al. (2015) also show that T-DNA border deletions can leave as little as 12 bp of border homology, so requiring an intact RB/LB motif would create false negatives. The classifier therefore uses alignment composition, not motif presence.

The T-DNA region is split at the detected RB/LB into:

- **cassette** — between the borders; a genome–cassette junction is an insertion call.
- **backbone** — outside the borders; a genome–backbone junction is reported separately because backbone transfer is aberrant vector integration, not the intended cassette insertion.

Products whose reads map only to the plasmid or only to the genome are retained in the diagnostics but do not produce loci. Short genomic flanks (common because TAIL-PCR products are often <200 bp) are recovered by realigning soft-clipped tails against the combined reference. A locus with fewer than two supporting reads is marked `low` confidence and excluded from the insertion count.

The two borders divide a circular construct into two arcs. For a full binary vector the T-DNA is normally the shorter arc. For a linear T-DNA fragment uploaded on its own, the borders sit at opposite ends and the T-DNA is the longer arc; the short wrap-around arc is the artificial join between the fragment ends. The detector applies that rule before rotating the plasmid.

## References

- Liu YG, Whittier RF. Thermal asymmetric interlaced PCR. *Genomics*. 1995;25(3):674–681.
- Singer T, Burke E. High-throughput TAIL-PCR as a tool to identify DNA flanking insertions. *Methods Mol Biol*. 2003;236:241–272.
- Wu L, Di DW, Zhang D, Song B, Luo P, Guo GQ. Frequent problems and their resolutions by using TAIL-PCR to clone genes in Arabidopsis T-DNA tagged mutants. *Biotechnol Biotechnol Equip*. 2015;29(2):260–267. [PMC4433792](https://pmc.ncbi.nlm.nih.gov/articles/PMC4433792/)

## Implementation map

| Choice | Code |
|---|---|
| Cassette/backbone model | `apps/worker/jobs/bioAnalysisPipeline/tDNABorderDetector.ts` |
| Composition-based classification | `postAlignAnalysis/classifyReads.ts` |
| Short-flank rescue | `postAlignAnalysis/rescueClippedFlanks.ts`, `clipRescuePolicy.ts` |
| Junction side + confidence | `postAlignAnalysis/identifyInsertionLoc.ts` |
| Cassette/backbone grouping | `postAlignAnalysis/collapseBreakpoints.ts` |
| Read-composition diagnostics | `postAlignAnalysis/runInsertionPipeline.ts`, `publishJobResults.ts` |
| Insertion count excludes backbone/low confidence | `packages/core/src/project/getCompletedProjectAggregate.ts` |
