"""Builds the page on which Reggie reviews artwork: every record not yet approved, numbered.

Usage: python3 tools/art-review-page.py <folder> [first number]
It writes index.html and the images into the folder, and files.json, the list to publish as an artifact.
"""
import json,glob,subprocess,os,html,shutil
if hasattr(__import__('sys').stdout, 'reconfigure'): __import__('sys').stdout.reconfigure(encoding='utf-8')  # a Windows console is not UTF-8
import sys
S=sys.argv[1]  # the folder to build the page in
START=int(sys.argv[2]) if len(sys.argv)>2 else 1  # the first number, which goes on from the last page
os.makedirs(S,exist_ok=True)
NAMES={'de':'German','es':'Spanish','pl':'Polish','fr':'French','zh':'Mandarin'}
e=html.escape; rows=[]; small=[]
T=lambda v: v.get('english') if isinstance(v,dict) else v
for l in NAMES:
    if not os.path.exists(f'packs/{l}/art/art.json'): continue
    m=json.load(open(f'packs/{l}/pack.json', encoding='utf-8')); place={}
    for lv in m.get('course',[]):
        for i,u in enumerate(lv['units']):
            for sec in u['sections']:
                if sec.get('file'): place[sec['file'].split('/')[-1][:-5]]=f"{lv['level']}, Unit {i+1}, {sec['title']}"
    used={}
    for f in glob.glob(f'packs/{l}/sections/*.json'):
        s=json.load(open(f, encoding='utf-8')); sid=os.path.basename(f)[:-5]
        for p in s['parts']:
            for pg in p['pages']:
                for b in pg['blocks']:
                    if b['type']=='art': used[b['art']]=('Plate',place.get(sid,sid),'')
                    if b.get('picture'): used[b['picture']]=('Picture in line',place.get(sid,sid),('Before the reading “' if b['type']=='reading' else 'Over the list “')+str(T(b.get('title') if b['type']=='reading' else b.get('heading'))).split('\n')[0][:60]+'”')
    v=json.load(open(f'packs/{l}/voices.json', encoding='utf-8')) if os.path.exists(f'packs/{l}/voices.json') else []
    for x in v:
        if x.get('figure'): used[x['figure']['art']]=('Portrait of a partner',x['name'],'')
    tile=(m.get('tile') or {}).get('art')
    for r in json.load(open(f'packs/{l}/art/art.json', encoding='utf-8')):
        if r['approved']: continue
        kind,where,spot=used.get(r['id'],('Tile of the language','The landing page','') if r['id']==tile else ('Not placed','',''))
        out=f"{l}-{r['id']}.jpg"
        small.append([f"packs/{l}/{r['file']}",f'{S}/{out}'])
        rows.append((NAMES[l],kind,where,spot,r,out))
# The small copies for the page are made by tools/picture.mjs, which runs on any computer.
subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'picture.mjs'),'fit','1000','80'],input=json.dumps(small),text=True,check=True)
order={'Picture in line':0,'Plate':1,'Portrait of a partner':2,'Tile of the language':3,'Not placed':4}
rows.sort(key=lambda x:(list(NAMES.values()).index(x[0]),order[x[1]],x[2]))
sections={}
for i,(lang,kind,where,spot,r,out) in enumerate(rows,START):
    line=kind=='Picture in line'
    sections.setdefault(lang,[]).append(f'''<figure><a class="{'line' if line else 'oil'}" href="{e(out)}"><img src="{e(out)}" alt="{e(r['caption'][0])}" loading="lazy"></a>
<figcaption><p class="num">{i}</p><div><p class="kind">{e(kind)}</p><h3>{e(r['caption'][0])}</h3><p class="where">{e(where)}</p>{f'<p class="note">{e(spot)}</p>' if spot else ''}<p class="note"><a href="{e(r['source'])}">Source</a></p></div></figcaption></figure>''')
body=''.join(f'<h2>{lang}</h2><div class="grid">{"".join(c)}</div>' for lang,c in sections.items())
page=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jeronimo: New Art for Review</title>
<meta name="claude:search" content="A review sheet of numbered artworks newly proposed for a language course: small engravings that stand inside lessons, plates that open a section, and portraits of conversation partners. Each carries its caption, the lesson and place where it stands, and a link to its source. A contact sheet on a cream page, grouped by language.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&family=IBM+Plex+Sans:wght@600&display=swap" rel="stylesheet">
<style>
:root{{--ink:#8a5f00;--paper:#f5ecd3;--rule:#d9bf73;--text:#2a2110;--muted:#5a4a2e}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--paper);color:var(--text);font-family:'Source Serif 4',Georgia,serif;font-size:17px;line-height:1.45}}
main{{max-width:1500px;margin:0 auto;padding:56px 40px 96px}}
h1{{font-size:34px;font-weight:600;margin:0 0 8px;text-wrap:balance}}
.lede{{color:var(--muted);margin:0;max-width:66ch}}
h2{{font-size:24px;font-weight:600;margin:64px 0 24px;padding-bottom:8px;border-bottom:2px solid var(--ink)}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:48px 40px}}
figure{{margin:0;display:flex;flex-direction:column}}
figure>a{{display:flex;align-items:center;justify-content:center;height:340px;border:1px solid var(--rule)}}
a.oil{{background:color-mix(in srgb,var(--paper) 55%,white)}}
a.line img{{filter:grayscale(1) brightness(1.12) contrast(1.25);mix-blend-mode:multiply}}
img{{max-width:100%;max-height:100%;display:block}}
figcaption{{display:flex;gap:12px;margin-top:12px}}
.num{{margin:0;font-size:24px;font-weight:600;color:var(--ink);min-width:1.6em;font-variant-numeric:tabular-nums;line-height:1.2}}
.kind{{margin:0 0 2px;font-family:'IBM Plex Sans',sans-serif;font-weight:600;font-size:13px;color:var(--muted)}}
h3{{font-size:17px;font-weight:600;margin:0 0 4px;text-wrap:pretty}}
.where{{margin:0 0 2px}}
.note{{margin:0;font-size:15px;color:var(--muted)}}
a{{color:var(--ink)}}
@media(max-width:520px){{main{{padding:32px 16px 64px}}.grid{{grid-template-columns:1fr}}figure>a{{height:260px}}}}
</style></head><body><main>
<h1>New Art for Review</h1>
<p class="lede">Every artwork that is in the app and not yet approved, numbered for your reply. Pictures in line are shown as the app draws them, in gray with their paper dropped. Click a picture to see the file itself.</p>
{body}
</main></body></html>'''
open(S+'/index.html','w', encoding='utf-8').write(page)
json.dump([{"as":"index.html","path":S+"/index.html"}]+[{"as":o,"path":S+'/'+o} for *_,o in rows],open(S+'/files.json','w', encoding='utf-8'))
for i,(lang,kind,where,spot,r,out) in enumerate(rows,START): print(i,lang,kind,'|',r['id'])
