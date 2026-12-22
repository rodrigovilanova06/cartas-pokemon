#!/bin/sh
# Precisa de: pip install playwright pillow && playwright install chromium; ffmpeg. Variaveis opcionais: CHROME, FONTE
cd "$(dirname "$0")" || exit 1
mal=0
for t in t*.py; do
  s=$(python3 "$t" 2>&1); r=$?
  if [ $r -ne 0 ] || echo "$s" | grep -qE "^ERRO|Traceback"; then echo "FALHOU $t"; echo "$s" | grep -E "ERRO|Error" | tail -4; mal=1; else echo "ok $t"; fi
done
exit $mal
