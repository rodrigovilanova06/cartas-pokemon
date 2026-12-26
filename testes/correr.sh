#!/bin/sh
# Precisa de: pip install playwright pillow && playwright install chromium; ffmpeg. Variaveis opcionais: CHROME, FONTE
cd "$(dirname "$0")" || exit 1
mal=0
for t in t*.py; do
  s=$(python3 "$t" 2>&1); r=$?; echo "$s" > "/tmp/saida-$t.txt"
  # um teste que rebenta sai com r!=0. Um Traceback com r=0 so conta se nao for o Playwright a fechar com pedidos pendentes (TargetClosedError, CancelledError)
  e=$(echo "$s" | grep -E "^ERRO|^[A-Za-z_.]*(Error|Exception)\b" | grep -vE "TargetClosedError|CancelledError|^Exception in callback (SyncBase|Connection)\.")
  if [ $r -ne 0 ] || [ -n "$e" ]; then echo "FALHOU $t (r=$r, ver /tmp/saida-$t.txt)"; echo "$s" | grep -E "ERRO|Error" | tail -4; mal=1; else echo "ok $t"; fi
done
exit $mal
