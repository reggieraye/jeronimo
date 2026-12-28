#!/usr/bin/env python3
"""Puts the review test of a unit into a pack, as the last line of the unit, marked as a draft.

Usage: python3 tools/add-review.py <language code> <level> <place of the unit in its level, from 1> <the test's file>
"""
import json, os, shutil, sys
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8

lang, level, place, source = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
name = os.path.basename(source)
json.load(open(source, encoding='utf-8'))
shutil.copy(source, f'packs/{lang}/sections/{name}')
path = f'packs/{lang}/pack.json'
pack = json.load(open(path, encoding='utf-8'))
unit = next(l for l in pack['course'] if l['level'] == level)['units'][place - 1]
unit['sections'] = [s for s in unit['sections'] if s.get('file') != f'sections/{name}']
unit['sections'].append({'title': 'Review Test', 'file': f'sections/{name}', 'draft': True})
open(path, 'w', encoding='utf-8').write(json.dumps(pack, ensure_ascii=False, indent=2) + '\n')
print(f'{level}, unit {place}, "{unit["title"]}": review test {name}')
