# Biology validation

This directory is for **biology validation**, not programming tests. It is
deliberately separate from `tests/unit` and `tests/integration`:

- `tests/unit` and `tests/integration` are code-correctness tests and run in CI.
- `tests/biology` runs the real pipeline against real FASTQ fixtures and
  compares the observed border calls with a truth table.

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
