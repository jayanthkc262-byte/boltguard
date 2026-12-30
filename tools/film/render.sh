#!/bin/bash
# From the repository root on a Linux system with Embree 4, GCC and FFmpeg.
set -euo pipefail
out=${1:-film-build}
mkdir -p "$out"
g++ -O3 -fopenmp -ffast-math -std=c++17 tools/film/river.cpp -l:libembree4.so.4 -o "$out/river"
OMP_NUM_THREADS=7 "$out/river" 1920 864 0 791 24 | ffmpeg -loglevel error -y -f rawvideo -pixel_format rgb24 -video_size 1920x864 -framerate 24 -i - -vf 'scale=1280:576:flags=lanczos,format=yuv420p' -c:v libx264 -preset veryfast -crf 15 -threads 3 "$out/scene.mp4"
