#!/usr/bin/env python3
"""data/*.txt + matrix.json + map.json + photos.json -> src/data.js. Run: python3 data/build.py"""
import json,os
D=os.path.dirname(os.path.abspath(__file__))
rows=lambda f:[l.rstrip('\n').split('|') for l in open(f'{D}/{f}') if l.strip() and l[0]!='#']
def hm(s): h,m=s.split(':'); return int(h)*60+int(m)
def hours(s):
    w=[None]*7
    for part in s.split(';'):
        d,t=part.split(' '); a,b=map(hm,t.split('-'))
        for i in (range(7) if d=='*' else [i for i in range(7) if i!=int(d[1])] if d[0]=='!' else [int(d)]): w[i]=[a,b]
    return w
M=json.load(open(f'{D}/matrix.json')); pt={p[0]:p[1:] for p in M['pts']}
ph=json.load(open(f'{D}/photos.json')) if os.path.exists(f'{D}/photos.json') else {}
P=[]
for r in rows('places.txt'):
    id,n,ar,k,_,h,src,du,tk,out,wk,kid,best,book,mi,_w,d=r
    a,b=du.split(','); x,y=tk.split(',')
    P.append(dict(id=id,t='p',n=n,ar=ar,k=k,ll=pt[id],h=hours(h),src=src,dm=int(a),du=int(b),pr=[int(x),int(y)],out=int(out),wk=int(wk),kid=int(kid),best=best if best in('','sunset','sunrise') else [hm(t) for t in best.split('-')],book=int(book),mi=mi.split(','),d=d,**({'ph':ph[id]} if id in ph else {})))
F=[dict(id=r[0],t='f',n=r[1],ar=r[2],k=r[4],ll=pt[r[0]],h=hours(r[5]),dm=35,du=60,pr=[int(r[6]),round(int(r[6])*.6)],out=0,d=r[7]) for r in rows('food.txt')]
H=[dict(id=r[0],t='h',n=r[1],ar=r[2],ll=pt[r[0]],pr=int(r[4]),k=r[5],d=r[6]) for r in rows('stay.txt')]
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open(f'{D}/../src/data.js','w').write('/* built by data/build.py. Coordinates, some hours, roads and drive times: OpenStreetMap contributors (ODbL). */\n'+f'const PLACES={js(P)};\nconst FOOD={js(F)};\nconst STAY={js(H)};\nconst MX={js(dict(ids=M["ids"],min=M["min"],km=M["km"]))};\nconst MAP={open(f"{D}/map.json").read()};\n')
print(len(P),'places',len(F),'food',len(H),'stays',os.path.getsize(f'{D}/../src/data.js'),'bytes')
