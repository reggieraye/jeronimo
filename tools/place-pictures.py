#!/usr/bin/env python3
"""Places small pictures in a pack from a folder that a search has filled.

The folder holds image files and pictures.json, a list of
{ section, block ("reading" or "items"), match (the title of the reading or the heading of the list), file, record }.
Each picture is copied into the pack's art folder, its record is added to art.json, and the
block it belongs to is given its `picture`. A picture whose block is not found is reported and left out.

Usage: python3 tools/place-pictures.py <language code> <folder> [--dry]
"""
import json, os, shutil, sys

lang, folder = sys.argv[1], sys.argv[2]
dry = '--dry' in sys.argv
pack = f'packs/{lang}'
art = json.load(open(f'{pack}/art/art.json'))
ids = {a['id'] for a in art}
# A picture whose source is already in the pack is the same picture under another name, and is left out.
sources = {a.get('source') for a in art}
text = lambda v: v.get('target') if isinstance(v, dict) else v

for p in json.load(open(f'{folder}/pictures.json')):
    path = f"{pack}/sections/{p['section']}.json"
    section = json.load(open(path))
    key = 'title' if p['block'] == 'reading' else 'heading'
    found = [b for part in section['parts'] if part['kind'] != 'test' for page in part['pages'] for b in page['blocks'] if b['type'] == p['block'] and text(b.get(key)) == p['match']]
    record = p['record']
    if len(found) != 1 or record['id'] in ids or record.get('source') in sources or not os.path.exists(f"{folder}/{p['file']}"):
        print('LEFT OUT', p['section'], p['match'], '| blocks found:', len(found), '| id taken:', record['id'] in ids, '| source already in the pack:', record.get('source') in sources)
        continue
    print('placed', p['section'], '|', p['block'], '|', p['match'][:50], '|', record['id'])
    if dry:
        continue
    block = found[0]
    ordered = {}
    for k, v in block.items():
        ordered[k] = v
        if k == key:
            ordered['picture'] = record['id']
    block.clear(); block.update(ordered)
    record['file'] = f"art/{record['id']}.jpg"
    shutil.copy(f"{folder}/{p['file']}", f"{pack}/{record['file']}")
    art.append(record); ids.add(record['id'])
    open(path, 'w').write(json.dumps(section, ensure_ascii=False, indent=2) + '\n')
if not dry:
    open(f'{pack}/art/art.json', 'w').write(json.dumps(art, ensure_ascii=False, indent=2) + '\n')
