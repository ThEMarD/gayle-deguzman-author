#!/usr/bin/env bash
# Build small WebP copies of every cover for phones.
# Run this after a new cover lands in assets/img/covers.
set -euo pipefail
cd "$(dirname "$0")/.."

for src in assets/img/covers/*.jpg; do
  base="${src%.jpg}"
  for w in 400 480 600; do
    out="$base-$w.webp"
    if [ ! -f "$out" ] || [ "$src" -nt "$out" ]; then
      convert "$src" -resize "${w}x" -strip -quality 82 -define webp:method=6 "$out"
    fi
  done
done

echo "Cover sets: $(ls assets/img/covers/*-600.webp | wc -l) books"
du -ch assets/img/covers/*.webp | tail -1
