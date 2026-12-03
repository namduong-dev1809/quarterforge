#!/bin/sh
# Renders each screenshot scene in headless Chrome at 1280x800 and saves a JPEG under screenshots/.
# Needs the dev server (node serve.ts --port 8092). Usage: tools/shoot.sh [outdir] [seed]
OUT=${1:-screenshots}
SEED=${2:-7}
mkdir -p "$OUT"
for pair in "1-floor:floor" "2-title:title" "3-crew:crew" "4-ledger:ledger"; do
  name=${pair%%:*}; shot=${pair##*:}
  google-chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1280,800 \
    --virtual-time-budget=8000 --screenshot="$OUT/$name.png" "http://localhost:8092/?shot=$shot&seed=$( [ "$shot" = floor ] && echo 11 || echo $SEED )" 2>/dev/null
  python3 -c "from PIL import Image; im=Image.open('$OUT/$name.png').convert('RGB'); im.save('$OUT/$name.jpg', quality=84, optimize=True)"
  rm -f "$OUT/$name.png"
done
ls -la "$OUT"
