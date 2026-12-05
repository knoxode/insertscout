# Test data

The FASTQ and plasmid FASTA fixtures in this directory are used by the
post-alignment integration tests:

```bash
bun run test:bio
```

The TAIR10 reference genome is not tracked. Provide it with:

```bash
export TEST_TAIR10_REFERENCE=/absolute/path/to/TAIR10-1.fasta
```

or place it at `tests/test-data/reference_genomes/TAIR10-1.fasta`.

The bio tests also require `samtools`, `minimap2`, `gff3sort`, and `tabix` on
`PATH`; the Nix dev shell provides them.

The BAM fixtures were removed because they were only referenced by an unused
alignment fixture. If alignment regression tests are added later, fetch or
regenerate the BAMs on demand instead of committing them.
