#!/usr/bin/env python3
"""The mechanical part of vetting a course that someone else has written. It changes nothing.

Usage: python3 tools/vet-pack.py <language code> [<git ref the work began from>]
The ref is `origin/main` unless one is given. Run it on the contributor's branch, after `npm test`.

It lists what the branch changes, and checks what the tests do not: that the change stays inside the course,
that new lessons are drafts, that new art is recorded in full and not yet approved, and that no key was committed.
A line that begins MUST FIX fails the run. A line that begins LOOK is for a person to judge.
The `vet-contribution` skill says what comes after this: the language, the editorial rules, and the art.
"""
import json, os, re, subprocess, sys
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8

lang = sys.argv[1]
base = sys.argv[2] if len(sys.argv) > 2 else 'origin/main'
pack = f'packs/{lang}'
git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True).stdout
must, look = [], []

def at_base(path):
    out = subprocess.run(['git', 'show', f'{base}:{path}'], capture_output=True, text=True)
    return json.loads(out.stdout) if out.returncode == 0 else None

changed = [l.split('\t') for l in git('diff', '--name-status', f'{base}...HEAD').splitlines() if l.strip()]
inside = lambda p: p.startswith(pack + '/') or p.startswith('docs/outlines/') or p == f'docs/unverified-{lang}.md'
outside = [p[-1] for p in changed if not inside(p[-1])]
print(f'{len(changed)} files changed since {base}: {len(changed) - len(outside)} in the course, {len(outside)} outside it')
for p in outside:
    look.append(f'outside the course: {p}')
for status, *paths in changed:
    p = paths[-1]
    if status != 'D' and os.path.exists(p):
        if '/art/held/' in p: must.append(f'{p}: held artwork is never committed')
        if '/art/' in p and os.path.getsize(p) > 4_000_000: look.append(f'{p}: {os.path.getsize(p) // 1_000_000} MB')
        if p.endswith(('.json', '.md', '.ts', '.tsx', '.py', '.mjs', '.sh', '.yml', '.env')) and os.path.getsize(p) < 3_000_000:
            text = open(p, encoding='utf-8', errors='ignore').read()
            if re.search(r'sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|xi-api-key\s*[:=]\s*["\'][A-Za-z0-9]{20,}', text):
                must.append(f'{p}: looks like it holds a service key')

# New lessons are drafts until Reggie approves them.
manifest = json.load(open(f'{pack}/pack.json', encoding='utf-8'))
before = at_base(f'{pack}/pack.json') or {'course': []}
# A lesson that is planned and not yet written has no file.
files = lambda m: {s['file']: s for level in m['course'] for unit in level['units'] for s in unit['sections'] if s.get('file')}
new_lessons = {f: s for f, s in files(manifest).items() if f not in files(before)}
print(f'{len(new_lessons)} new lessons and review tests')
for f, s in new_lessons.items():
    if not s.get('draft'): must.append(f'{f}: a new lesson carries "draft": true in pack.json')
    if not os.path.exists(f'{pack}/{f}'): must.append(f'{f}: named in pack.json and missing')

# New art is recorded in full, is not yet approved, and is large enough.
art = json.load(open(f'{pack}/art/art.json', encoding='utf-8'))
old_ids = {a['id'] for a in (at_base(f'{pack}/art/art.json') or [])}
new_art = [a for a in art if a['id'] not in old_ids]
plates = set()
for f in new_lessons:
    if os.path.exists(f'{pack}/{f}'):
        for part in json.load(open(f'{pack}/{f}', encoding='utf-8'))['parts']:
            for page in part['pages']:
                plates |= {b['art'] for b in page['blocks'] if b.get('type') == 'art'}
print(f'{len(new_art)} new artworks, {len([a for a in new_art if a["id"] in plates])} of them plates')
for a in new_art:
    i = a['id']
    if a.get('approved'): must.append(f'art {i}: only Reggie approves artwork, so a new record has "approved": false')
    for field in ('caption', 'maker', 'year', 'source', 'publicDomainBasis', 'file'):
        if not a.get(field): must.append(f'art {i}: no {field}')
    if not str(a.get('source', '')).startswith('https://'): must.append(f'art {i}: the source is a web address')
    caption = a.get('caption') or ['']
    if len(caption[0]) > 89: look.append(f'art {i}: the first line of the caption has {len(caption[0])} characters, and 89 fit on one line')
    path = f"{pack}/{a.get('file', '')}"
    if not os.path.isfile(path):
        must.append(f'art {i}: the file {path} is missing'); continue
    size = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'picture.mjs'), 'size', path], capture_output=True, text=True).stdout.split()
    if size and i in plates and int(size[0]) < 1600: look.append(f'art {i}: a plate {size[0]} pixels wide, where 1,600 to 1,920 is asked for')
    died = re.search(r'died in (\d{4})', a.get('publicDomainBasis', ''))
    if died and int(died.group(1)) > 1955: look.append(f'art {i}: the maker died in {died.group(1)}, and the rule is before 1956')

# Readings say where they come from.
for f in new_lessons:
    if not os.path.exists(f'{pack}/{f}'): continue
    for part in json.load(open(f'{pack}/{f}', encoding='utf-8'))['parts']:
        for page in part['pages']:
            for b in page['blocks']:
                if b.get('type') == 'reading':
                    if not b.get('source'): must.append(f'{f}: a reading has no source')
                    if b.get('channel') == 'authentic' and not b.get('provenance'): look.append(f'{f}: a quoted passage has no provenance')

for line in must: print('MUST FIX', line)
for line in look: print('LOOK', line)
print(f'{len(must)} to fix, {len(look)} to look at')
sys.exit(1 if must else 0)
