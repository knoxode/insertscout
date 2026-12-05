# Test data

The FASTQ and plasmid FASTA fixtures in this directory are used by the
post-alignment integration tests:

```bash
bun run test:bio
```

## TAIR10 reference genome

The reference is not tracked. Fetch the official NCBI TAIR10.1 assembly and
normalize its chromosome headers with:

```bash
bun run fetch:test-data
```

This downloads:

```text
https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/735/GCF_000001735.4_TAIR10.1/GCF_000001735.4_TAIR10.1_genomic.fna.gz
```

and writes `tests/test-data/reference_genomes/TAIR10-1.fasta` with headers
normalized to `Chr1`–`Chr5`, `ChrM`, and `ChrC`. The script verifies both the
archive and normalized FASTA checksums, so a changed upstream file fails
loudly instead of silently changing test results.

Use `bun run fetch:test-data -- --force` to re-download.

You can also point the tests at an existing file:

```bash
export TEST_TAIR10_REFERENCE=/absolute/path/to/TAIR10-1.fasta
```

The bio tests also require `samtools`, `minimap2`, `gff3sort`, and `tabix` on
`PATH`; the Nix dev shell provides them.

## Known issue

The current post-alignment fixtures do not contain the pTiC58 border motifs
that `BORDER_LIBRARY` searches for, so the expected junction counts in
`tests/postAlignAnalysis` need recalibration against the current classifier.
The reference download above is correct and reproducible; the fixture
expectations are the remaining gap.
