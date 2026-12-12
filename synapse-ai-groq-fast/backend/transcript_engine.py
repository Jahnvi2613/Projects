import json,re,html,math

def seconds(s):
    n=0
    for p in s.replace(',','.').split(':'): n=n*60+float(p)
    return n

def parse_captions(raw):
    raw=raw.strip().lstrip('\ufeff').replace('\r\n','\n')
    if raw.startswith('['): rows=json.loads(raw)
    else:
        rows=[dict(start=seconds(a),end=seconds(b),text=t) for a,b,t in re.findall(r'((?:\d+:)?\d{2}:\d{2}[.,]\d{3})\s*-->\s*((?:\d+:)?\d{2}:\d{2}[.,]\d{3})[^\n]*\n(.*?)(?=\n\s*\n|\Z)',raw,re.S)]
    chunks=[]
    for r in rows:
        a=float(r['start']); b=float(r.get('end',a+float(r.get('duration',0))))
        t=' '.join(html.unescape(re.sub(r'<[^>]+>','',str(r['text']))).split())
        if not (math.isfinite(a) and math.isfinite(b) and 0<=a<=b<=43200): raise ValueError('Invalid caption timestamp')
        if t: chunks.append(dict(start=a,end=b,text=t,type='transcript'))
    if not chunks: raise ValueError('Provide timestamped SRT, VTT or JSON captions')
    merged=[]
    for c in sorted(chunks,key=lambda x:x['start']):
        if merged and c['end']-merged[-1]['start']<=45 and len(merged[-1]['text'])+len(c['text'])<4000:
            merged[-1]['text']+=' '+c['text']; merged[-1]['end']=max(merged[-1]['end'],c['end'])
        else: merged.append(c)
    return merged
