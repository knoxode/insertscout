# Biology validation

This directory is for **biology validation**, not programming tests. It is
deliberately separate from `tests/unit` and `tests/integration`:

- `tests/unit` and `tests/integration` are code-correctness tests and run in CI.
- `tests/biology/ci` is a deterministic, synthetic CI gate. It runs the real
  alignment and classification code against a known genome/T-DNA fixture.
- `tests/biology/report.ts` runs the pipeline against real FASTQ fixtures and
  compares the observed border calls with a truth table (report-only).

## CI gate: `tests/biology/ci`

This suite answers a narrower, testable question than “is the plant
transgenic?”:

> Given reads that contain an informative cassette/genome junction, does the
> pipeline identify it? Given reads that do not, does it avoid inventing one?

The fixtures are synthetic, so the expected answer is known exactly:

1. **Positive control** — reads spanning a known cassette/genome boundary must
   produce a supported cassette locus near the known coordinate.
2. **Backbone control** — reads spanning a backbone/genome boundary must be
   reported as `backbone`, never as a cassette insertion.
3. **No-junction control** — a library containing only T-DNA-only,
   backbone-only and genome-only reads must produce no cassette locus.

This distinguishes **algorithm failure** (“we failed to detect a junction that
the reads contain”) from **biological uncertainty** (“the library contains no
informative junction, so the insertion may still exist but cannot be
localised”). The suite does not claim that a negative library proves the plant
lacks a T-DNA.

```bash
bun run test:biology:ci
```

CI installs `minimap2` and `samtools` for this job. Locally, the suite skips if
those tools are unavailable.

## Scope of the current algorithm

The current border mode answers one question: **does a read contain a
plasmid/genome border?** It does not validate:

- insertion orientation,
- exact insertion-site coordinates,
- whether the insertion is biologically correct.

The plasmid sequence is optional in border mode. Plasmid mode exists mainly so
reads can be viewed against the plasmid in JBrowse; it is not required for the
border check.

## Truth table

`truth-table.json` is marked `unverified`. The values came from the legacy
integration tests and have not been independently validated. Treat them as
observations to compare against, not as ground truth.

## Commands

```bash
bun run fetch:test-data      # once, downloads and normalizes TAIR10
bun run test:biology         # report only; exits 0 even on mismatches
bun run test:biology:strict  # exits 1 on mismatches (only when trusted)
```

Run a single sample:

```bash
bun run test:biology -- --sample=Mp1
```

The report requires `samtools`, `minimap2`, `gff3sort`, and `tabix` on `PATH`;
the Nix dev shell provides them. Use `BIOLOGY_THREADS` to control alignment
threads.
