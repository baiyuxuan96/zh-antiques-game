#!/usr/bin/env bash
# Mirrors the Smithsonian Open Access metadata shards for the Freer|Sackler (unit FSG).
# Source: https://github.com/Smithsonian/OpenAccess (public S3 bucket, CC0 metadata)
set -euo pipefail
OUT="${1:-data/raw/fsg}"
mkdir -p "$OUT"
curl -s -m 60 "https://smithsonian-open-access.s3-us-west-2.amazonaws.com/metadata/edan/fsg/index.txt" -o "$OUT/index.txt"
while read -r url; do
  f="$OUT/$(basename "$url")"
  [ -s "$f" ] || curl -s -m 120 "$url" -o "$f"
done < "$OUT/index.txt"
echo "done: $(ls "$OUT" | wc -l) files"
