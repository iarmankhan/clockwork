#!/usr/bin/env bash
# Rebuild every sound. Needs `blood` 0.0.19 and ffmpeg on PATH; from the
# workspace root: source reel/env && clockwork/audio/render.sh
set -euo pipefail
cd "$(dirname "$0")"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
blood build --release -o "$scratch/synth"
pcm=(-loglevel error -y -f f32le -ar 48000 -ac 2 -i -)

effect() { # name, gain in dB
  "$scratch/synth" "$1" | ffmpeg "${pcm[@]}" -af "volume=$2dB" -ac 1 \
    -c:a pcm_s16le -bitexact "$1.wav"
}
effect pick -6
effect seat -10
effect wind -8
effect tick -12
effect finish -8

"$scratch/synth" film | ffmpeg "${pcm[@]}" -af 'highpass=f=24,alimiter=limit=0.84:level=0:attack=4:release=90:latency=1' \
  -t 18 -c:a aac -b:a 224k -movflags +faststart -bitexact film.m4a
