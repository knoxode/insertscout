#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

URL="${TAIR10_URL:-https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/735/GCF_000001735.4_TAIR10.1/GCF_000001735.4_TAIR10.1_genomic.fna.gz}"
EXPECTED_ARCHIVE_SHA256="${TAIR10_ARCHIVE_SHA256:-a182f3c71662973dc636cacd7722588c9bbe3c8ea6ce62b1bae7dac940545d47}"
EXPECTED_FASTA_SHA256="${TAIR10_FASTA_SHA256:-933329cd8778ce14b18c25f10511e7d082270cf34dababc457952998d48ec3e1}"

DEST_DIR="tests/test-data/reference_genomes"
DEST="$DEST_DIR/TAIR10-1.fasta"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

mkdir -p "$DEST_DIR"

if [ -f "$DEST" ] && [ "${1:-}" != "--force" ]; then
  echo "Reference already exists at $DEST"
  echo "Run with --force to re-fetch."
  exit 0
fi

echo "Downloading TAIR10.1 from NCBI..."
curl -L --fail --retry 3 -o "$TMP_DIR/tair10.fa.gz" "$URL"

echo "Verifying archive checksum..."
ACTUAL_ARCHIVE_SHA256="$(sha256sum "$TMP_DIR/tair10.fa.gz" | awk '{print $1}')"
if [ "$ACTUAL_ARCHIVE_SHA256" != "$EXPECTED_ARCHIVE_SHA256" ]; then
  echo "Archive checksum mismatch for $URL" >&2
  echo "  expected: $EXPECTED_ARCHIVE_SHA256" >&2
  echo "  actual:   $ACTUAL_ARCHIVE_SHA256" >&2
  exit 1
fi

echo "Normalizing chromosome headers..."
gunzip -c "$TMP_DIR/tair10.fa.gz" | awk '
  /^>/ {
    if ($0 ~ /^>NC_003070\./) name = "Chr1";
    else if ($0 ~ /^>NC_003071\./) name = "Chr2";
    else if ($0 ~ /^>NC_003074\./) name = "Chr3";
    else if ($0 ~ /^>NC_003075\./) name = "Chr4";
    else if ($0 ~ /^>NC_003076\./) name = "Chr5";
    else if ($0 ~ /^>NC_037304\./) name = "ChrM";
    else if ($0 ~ /^>NC_000932\./) name = "ChrC";
    else {
      print "Unexpected FASTA header: " $0 > "/dev/stderr";
      exit 1;
    }
    print ">" name;
    next;
  }
  { print }
' > "$TMP_DIR/TAIR10-1.fasta"

ACTUAL_FASTA_SHA256="$(sha256sum "$TMP_DIR/TAIR10-1.fasta" | awk '{print $1}')"
if [ "$ACTUAL_FASTA_SHA256" != "$EXPECTED_FASTA_SHA256" ]; then
  echo "Normalized FASTA checksum mismatch." >&2
  echo "  expected: $EXPECTED_FASTA_SHA256" >&2
  echo "  actual:   $ACTUAL_FASTA_SHA256" >&2
  exit 1
fi

mv "$TMP_DIR/TAIR10-1.fasta" "$DEST"

if command -v samtools >/dev/null 2>&1; then
  samtools faidx "$DEST"
else
  echo "samtools not found; skipping FASTA index. Run 'samtools faidx $DEST' later." >&2
fi

echo "Wrote $DEST"
sha256sum "$DEST"
