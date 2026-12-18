#!/bin/bash
cd ~/leads; END=$(( $(date +%s) + 820 )); export NODE_PATH=$(npm root -g)
left(){ echo $(( END - $(date +%s) )); }
run(){ [ $(left) -gt 30 ] && timeout $(left) node verify.js $1 $2 $3 >> log_m.txt 2>&1; }
run all_va.tsv res.jsonl 2
run all_vd.tsv resd.jsonl 2
touch kwdone.txt all_vd2.tsv
while [ $(left) -gt 120 ]; do
  for C in GB US AU IE CA; do while read -r K; do
    grep -qxF "$C|$K" kwdone.txt && continue
    [ $(left) -lt 120 ] && break 3
    timeout 90 node discover.js $C "$K" >> disc2_$C.jsonl 2>> disc2.log && echo "$C|$K" >> kwdone.txt
    python3 build_pids.py >> log_m.txt
    run all_vd2.tsv resd2.jsonl 2
  done < kw1.txt; done
  break
done
echo MASTER_DONE >> log_m.txt
