#!/usr/bin/env python3
"""Lists a merged unit in a pack's course, and gathers its pictures in line.

Usage: python3 tools/add-unit.py <language code> <level> <place of the unit in its level, from 1> "<title of the unit>" <author's folder>...
Run it after tools/merge-sections.py. Each lesson is listed as a draft, in the order of the folders. The unit is put at
its place in the level, where it replaces a unit listed ahead of time with no files, and a level that the course lacks is added. The pictures in line that the authors proposed
(picture.json) are copied into <first folder>/../pictures with one pictures.json, ready for tools/place-pictures.py.
"""
import json, os, shutil, sys
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8

lang, level, place, title, folders = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], sys.argv[5:]
path = f'packs/{lang}/pack.json'
pack = json.load(open(path, encoding='utf-8'))
lessons, pictures = [], []
out = os.path.join(os.path.dirname(folders[0].rstrip('/')), 'pictures')
os.makedirs(out, exist_ok=True)
for folder in folders:
    section = json.load(open(f'{folder}/section.json', encoding='utf-8'))
    file = f"sections/{section['id']}.json"
    assert os.path.exists(f'packs/{lang}/{file}'), f'{file} is not merged'
    lessons.append({'title': section['title'], 'file': file, 'draft': True})
    if os.path.exists(f'{folder}/picture.json'):
        picture = json.load(open(f'{folder}/picture.json', encoding='utf-8'))
        picture['section'] = section['id']
        # An author may have kept the picture in a folder of its own.
        name = os.path.basename(picture['file'])
        source = next(s for s in (f"{folder}/{picture['file']}", f'{folder}/art/{name}', f'{folder}/{name}') if os.path.exists(s))
        shutil.copy(source, f'{out}/{name}')
        picture['file'] = name
        pictures.append(picture)
json.dump(pictures, open(f'{out}/pictures.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
order = ['A1', 'A2', 'B1', 'B2', 'C1']
found = next((l for l in pack['course'] if l['level'] == level), None)
if not found:
    found = {'level': level, 'units': []}
    pack['course'].append(found)
    pack['course'].sort(key=lambda l: order.index(l['level']))
# A unit listed ahead of time, with titles and no files, gives its place to the written one.
ahead = found['units'][place - 1] if place <= len(found['units']) else None
if ahead and not any(s.get('file') for s in ahead['sections']):
    found['units'][place - 1] = {'title': title, 'sections': lessons}
else:
    found['units'].insert(place - 1, {'title': title, 'sections': lessons})
open(path, 'w', encoding='utf-8').write(json.dumps(pack, ensure_ascii=False, indent=2) + '\n')
print(f'{level}, unit {place}, "{title}": {len(lessons)} lessons, {len(pictures)} pictures in line, in {out}')
