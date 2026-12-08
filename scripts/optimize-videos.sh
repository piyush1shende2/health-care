#!/usr/bin/env bash
# Re-encodes the original clips into small, streamable files for the web.
# Usage: scripts/optimize-videos.sh /path/to/originals
# Output: public/videos/<slug>.mp4 (+ <slug>.jpg poster). Slugs come from src/data/videos.js.
set -euo pipefail
SRC="${1:?folder with the original .mp4 files}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/videos"
mkdir -p "$OUT"
enc() { # slug original-id
  local in="$SRC/$2.mp4"
  ffmpeg -v error -y -i "$in" \
    -vf "scale='min(540,iw)':-2,fps='min(30,source_fps)'" \
    -c:v libx264 -preset slow -crf 29 -pix_fmt yuv420p -profile:v main -movflags +faststart \
    -c:a aac -b:a 64k -ac 2 "$OUT/$1.mp4"
  ffmpeg -v error -y -ss 1 -i "$in" -frames:v 1 -vf "scale='min(540,iw)':-2" -q:v 4 "$OUT/$1.jpg"
}
enc hero        1092897034685455186
enc emergency   158048268168836268
enc find        1001769510856609252
enc rural       929641548115290211
enc documents   926474954586143243
enc marketplace 959970476849545871
enc blood       1083115779157622535
enc community   127578601938928982
enc careers     758012181084727898
enc business    748934613075510590
enc network     1045327763522853254
enc records     734720126792130609
enc ambulance   1086634216363780913
enc bonus       929641548115256629

# Fitness & Wellbeing clips (second batch)
enc fitness       56d36419107c946e1e9b95fa32cec1e0
enc posture       5732a54285030a5be2e9911650ace12a_720w
enc wellbeing     5f7d14dea2b69f9a71e22a51542bb7c5_360w
enc strength      69e9da2750227f935ceab61081a938d5_720w
enc organs        9d505670090e3c5a0f5e52b83a210d05_720w
enc mobility      af24ebfcbec109206ed66e38eb95f3f4_720w
enc stretch       c63f4b0baab824f61653b7bdcb3a7a0f_720w
