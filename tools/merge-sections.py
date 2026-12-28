"""Merges authors' folders into a pack. Usage: merge.py ROOT LANG FOLDER... ; with --dry only reports."""
import json, sys, os, shutil, collections
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8
dry = '--dry' in sys.argv; args = [a for a in sys.argv[1:] if a != '--dry']
ROOT, LANG, folders = args[0], args[1], args[2:]
P = f'{ROOT}/packs/{LANG}'
load = lambda p: json.load(open(p, encoding='utf-8'))
def save(p, d): open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
items = load(P + '/items.json'); glosses = load(P + '/glosses.json'); art = load(P + '/art/art.json')
voices = {v['name'] for v in load(P + '/voices.json')}
ids = {i['id'] for i in items}; artids = {a['id'] for a in art}
answers = collections.defaultdict(list)
for i in items:
    c = i['cards'].get('production') or i['cards'].get('recognition')
    if i['type'] in ('word', 'chunk'): answers[c['answers'][0].lower()].append(i['id'])
problems = []
for f in folders:
    sec = load(f + '/section.json'); new = load(f + '/items.json'); gl = load(f + '/glosses.json'); a = load(f + '/art.json')
    a = a[0] if isinstance(a, list) else a
    sid = sec['id']; print('==', sid, sec['title'], '| items', len(new), '| glosses', len(gl), '| art', a['id'])
    kinds = [p['kind'] for p in sec['parts']]
    if kinds != ['art', 'items', 'grammar', 'reading', 'listening', 'speaking', 'debrief', 'test']: problems.append(f'{sid}: parts {kinds}')
    # A word that an earlier section already teaches is taken out of this one's vocabulary. The id stays valid wherever it is named.
    kept = []
    for it in new:
        c = it['cards'].get('production') or it['cards'].get('recognition')
        if it['id'] in ids and it['type'] in ('word', 'chunk'):
            head = c['answers'][0]; gone = 0
            for part in sec['parts']:
                for pg in part['pages']:
                    for bl in pg['blocks']:
                        if bl['type'] == 'items':
                            before = len(bl['entries']); bl['entries'] = [e for e in bl['entries'] if e['headword'] != head]; gone += before - len(bl['entries'])
            print(f'   dropped {it["id"]} ("{head}"), taught earlier; entries removed: {gone}')
            continue
        kept.append(it)
    new = kept
    for it in new:
        if it['id'] in ids: problems.append(f'{sid}: id repeated {it["id"]}')
        if it['section'] != sid: problems.append(f'{sid}: item {it["id"]} has section {it["section"]}')
        c = it['cards'].get('production') or it['cards'].get('recognition')
        if it['type'] in ('word', 'chunk'):
            k = c['answers'][0].lower()
            if answers[k]: problems.append(f'{sid}: "{k}" ({it["id"]}) already taught as {answers[k]}')
            answers[k].append(it['id'])
        ids.add(it['id'])
    n_entries = 0
    for part in sec['parts']:
        for pg in part['pages']:
            for b in pg['blocks']:
                if b['type'] == 'items': n_entries += len(b['entries'])
                if b['type'] == 'art' and b['art'] != a['id']: problems.append(f'{sid}: art block {b["art"]} is not {a["id"]}')
                if b['type'] == 'speaking':
                    if b['persona'] not in voices: problems.append(f'{sid}: persona {b["persona"]}')
                    for x in b['items']:
                        if x not in ids: problems.append(f'{sid}: speaking item {x}')
                if b['type'] == 'exercise':
                    for pr in b['prompts']:
                        for x in pr.get('items', []):
                            if x not in ids: problems.append(f'{sid}: prompt item {x}')
    print('   vocabulary entries', n_entries, '| word and chunk items', sum(i['type'] in ('word', 'chunk') for i in new), '| constructions', sum(i['type'] == 'construction' for i in new))
    if a['id'] in artids: problems.append(f'{sid}: art id repeated {a["id"]}')
    img = f + '/' + a['file']
    if not os.path.exists(img):
        alt = [x for x in os.listdir(f) if x.lower().endswith(('.jpg', '.jpeg'))]
        if alt: img = f + '/' + alt[0]
        else: problems.append(f'{sid}: image missing {a["file"]}')
    a['approved'] = False
    if not dry:
        save(f'{P}/sections/{sid}.json', sec); items += new
        for k, v in gl.items():
            if k.lower() not in glosses and v.get('gloss'): glosses[k.lower()] = v
        art.append(a); artids.add(a['id'])
        if os.path.exists(img): shutil.copy(img, f'{P}/{a["file"]}')
print('\n'.join(problems) or 'no problems')
if not dry:
    save(P + '/items.json', items); save(P + '/glosses.json', glosses); save(P + '/art/art.json', art)
