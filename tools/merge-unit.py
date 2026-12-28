#!/usr/bin/env python3
"""Merges the lessons of one unit, once its authors have finished. It runs on any computer.

Usage: python3 tools/merge-unit.py <language code> <level> <unit number> "<Unit Title>" <folder>
The folder holds one folder for each lesson, s1, s2, and so on, as the authors left them.
Example: python3 tools/merge-unit.py pl C1 15 "Speed and Repair" .drafts/c1u15

It runs, in order: the merge as a trial, the merge, add-unit.py, the widening of old glosses,
and the placing of the pictures in line. It stops at the first step that fails.
A picture that finds no place fails the last step, after every other picture is placed.
"""
import glob, os, re, subprocess, sys

if len(sys.argv) != 6:
    sys.exit('usage: python3 tools/merge-unit.py <language code> <level> <unit number> "<Unit Title>" <folder>')
lang, level, number, title, folder = sys.argv[1:]
here = os.path.dirname(os.path.abspath(__file__))
tool = lambda name: [sys.executable, os.path.join(here, name)]
lessons = sorted((d for d in glob.glob(os.path.join(folder, 's[0-9]*')) if os.path.isdir(d)), key=lambda d: int(re.sub(r'\D', '', os.path.basename(d))))
if not lessons:
    sys.exit(f'no lessons found in {folder}: it should hold s1, s2, and so on')

def run(command):
    print('>', ' '.join(os.path.basename(c) if c.endswith('.py') else c for c in command[1:]))
    if subprocess.run(command).returncode != 0:
        sys.exit(f'stopped: {os.path.basename(command[1])} failed')

run(tool('merge-sections.py') + ['.', lang, *lessons, '--dry'])
run(tool('merge-sections.py') + ['.', lang, *lessons])
run(tool('add-unit.py') + [lang, level, number, title, *lessons])

# The authors' lists of glosses to widen, as one list. A key of one letter is left out: it is too short to be one word's gloss.
rows = []
for lesson in lessons:
    path = os.path.join(lesson, 'widen.tsv')
    if os.path.exists(path):
        rows += [l for l in open(path, encoding='utf-8').read().split('\n') if l.strip() and len(l.split('\t')[0].strip()) > 1]
widen = os.path.join(folder, 'widen.tsv')
open(widen, 'w', encoding='utf-8').write('\n'.join(rows) + '\n')
print(len(rows), 'glosses to widen')
run(tool('widen-glosses.py') + [lang, widen])

pictures = os.path.join(folder, 'pictures')
if os.path.exists(os.path.join(pictures, 'pictures.json')):
    run(tool('place-pictures.py') + [lang, pictures])
else:
    print(f'no pictures in line at {pictures}')
