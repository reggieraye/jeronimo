#!/bin/zsh
# Merges the lessons of one unit, once its authors have finished.
#
# Usage: tools/merge-unit.sh <language code> <level> <unit number> "<Unit Title>" <folder>
# The folder holds one folder for each lesson, s1, s2, and so on, as the authors left them.
# Example: tools/merge-unit.sh pl C1 15 "Speed and Repair" .drafts/c1u15
#
# It runs, in order: the merge as a trial, the merge, add-unit.py, the widening of old glosses,
# and the placing of the pictures in line. It stops at the first step that fails.
# A picture that finds no place fails the last step, after every other picture is placed.
set -e
lang=$1; level=$2; n=$3; title=$4; d=$5
if [[ -z "$d" ]]; then echo 'usage: tools/merge-unit.sh <language code> <level> <unit number> "<Unit Title>" <folder>'; exit 2; fi
lessons=($d/s[0-9]*(/))
python3 tools/merge-sections.py . $lang $lessons --dry | tail -1
python3 tools/merge-sections.py . $lang $lessons | tail -1
python3 tools/add-unit.py $lang $level $n "$title" $lessons | tail -1
# The authors' lists of glosses to widen, as one list. A key of one letter is left out: it is too short to be one word's gloss.
python3 - "$d" $lessons <<'P'
import os, sys
d, lessons, rows = sys.argv[1], sys.argv[2:], []
for lesson in lessons:
    f = f'{lesson}/widen.tsv'
    if os.path.exists(f):
        rows += [l for l in open(f, encoding='utf-8').read().split('\n') if l.strip() and len(l.split('\t')[0].strip()) > 1]
open(f'{d}/widen.tsv', 'w', encoding='utf-8').write('\n'.join(rows) + '\n')
print(len(rows), 'glosses to widen')
P
python3 tools/widen-glosses.py $lang $d/widen.tsv | tail -1
if [[ -f $d/pictures/pictures.json ]]; then python3 tools/place-pictures.py $lang $d/pictures; else echo "no pictures in line at $d/pictures"; fi
