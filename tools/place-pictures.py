#!/usr/bin/env python3
"""Places small pictures in a pack from a folder that a search has filled.

The folder holds image files and pictures.json, a list of
{ section, block ("reading" or "items"), match (the title of the reading or the heading of the list), file, record }.
Each picture is copied into the pack's art folder, its record is added to art.json, and the
block it belongs to is given its `picture`.

`match` is the title or heading as the lesson has it, in the language where the lesson's headings are in the language.
Its English is accepted too, because authors have given it so. A picture whose block is not found is reported and
left out, and the run then ends with an error, after every other picture is placed. Two pictures from one file at the
source need two source addresses, such as the same address with `#page=2`.

Usage: python3 tools/place-pictures.py <language code> <folder> [--dry]
"""
import json, os, shutil, sys
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8

lang, folder = sys.argv[1], sys.argv[2]
dry = '--dry' in sys.argv
pack = f'packs/{lang}'
art = json.load(open(f'{pack}/art/art.json', encoding='utf-8'))
ids = {a['id'] for a in art}
# A picture whose source is already in the pack is the same picture under another name, and is left out.
sources = {a.get('source') for a in art}
# A title is one string, or a pair in the language and in English. Either of the pair is a match.
texts = lambda v: [v.get('target'), v.get('english')] if isinstance(v, dict) else [v]
left_out = 0

for p in json.load(open(f'{folder}/pictures.json', encoding='utf-8')):
    path = f"{pack}/sections/{p['section']}.json"
    section = json.load(open(path, encoding='utf-8'))
    key = 'title' if p['block'] == 'reading' else 'heading'
    found = [b for part in section['parts'] if part['kind'] != 'test' for page in part['pages'] for b in page['blocks'] if b['type'] == p['block'] and p['match'] in texts(b.get(key))]
    record = p['record']
    if len(found) != 1 or record['id'] in ids or record.get('source') in sources or not os.path.exists(f"{folder}/{p['file']}"):
        print('LEFT OUT', p['section'], p['match'], '| blocks found:', len(found), '| id taken:', record['id'] in ids, '| source already in the pack:', record.get('source') in sources)
        # A picture already placed by an earlier run is not a fault.
        if record['id'] not in ids:
            left_out += 1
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
    open(path, 'w', encoding='utf-8').write(json.dumps(section, ensure_ascii=False, indent=2) + '\n')
if not dry:
    open(f'{pack}/art/art.json', 'w', encoding='utf-8').write(json.dumps(art, ensure_ascii=False, indent=2) + '\n')
if left_out:
    sys.exit(f'{left_out} pictures found no place. Correct pictures.json and run again.')
