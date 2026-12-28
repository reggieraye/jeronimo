#!/usr/bin/env python3
"""Widens glosses that a pack already has, when a new lesson uses a word in another sense.

Usage: python3 tools/widen-glosses.py <language code> <file>
The file holds one gloss to a line, as `key<TAB>text`. The text is added to the gloss after a semicolon.
A text that begins with = replaces the gloss. A key the pack lacks is reported and left out.
"""
import json, sys
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8

lang, source = sys.argv[1], sys.argv[2]
path = f'packs/{lang}/glosses.json'
glosses = json.load(open(path, encoding='utf-8'))
for line in open(source, encoding='utf-8'):
    line = line.rstrip('\n')
    if not line.strip(): continue
    key, text = line.split('\t', 1)
    if key not in glosses:
        print('NOT IN THE PACK', key); continue
    old = glosses[key]['gloss']
    if text.startswith('='): glosses[key]['gloss'] = text[1:]
    elif text not in old: glosses[key]['gloss'] = f'{old}; {text}'
    print(key, '|', glosses[key]['gloss'])
open(path, 'w', encoding='utf-8').write(json.dumps(glosses, ensure_ascii=False, indent=2) + '\n')
