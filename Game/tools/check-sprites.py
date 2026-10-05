#!/usr/bin/env python3
from pathlib import Path
from collections import deque
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
FILES = sorted(ASSETS.glob('plane-*.png'))
ALPHA_THRESHOLD = 20
MIN_FRAGMENT_AREA = 18


def components(mask, w, h):
    seen = bytearray(w*h)
    out = []
    for y in range(h):
        for x in range(w):
            i=y*w+x
            if seen[i] or not mask[i]:
                continue
            q=[i]; seen[i]=1; count=0; minx=w; maxx=0; miny=h; maxy=0
            while q:
                j=q.pop(); yy,jx=divmod(j,w); count+=1
                minx=min(minx,jx); maxx=max(maxx,jx); miny=min(miny,yy); maxy=max(maxy,yy)
                for nx,ny in ((jx-1,yy),(jx+1,yy),(jx,yy-1),(jx,yy+1)):
                    if 0<=nx<w and 0<=ny<h:
                        k=ny*w+nx
                        if not seen[k] and mask[k]: seen[k]=1; q.append(k)
            out.append((count,(minx,miny,maxx+1,maxy+1)))
    return sorted(out, reverse=True)

bad=[]
for f in FILES:
    im=Image.open(f).convert('RGBA')
    a=im.getchannel('A')
    mask=bytes(1 if v>=ALPHA_THRESHOLD else 0 for v in a.getdata())
    comps=components(mask,*im.size)
    detached=[c for c in comps[1:] if c[0]>=MIN_FRAGMENT_AREA]
    if detached:
        bad.append((f.name,detached[:5]))
    print(f'{f.name}: main={comps[0][0] if comps else 0} detached={sum(1 for c in comps[1:] if c[0]>=MIN_FRAGMENT_AREA)}')
if bad:
    print('\nFAILED: detached sprite fragments detected:')
    for name,parts in bad: print(name,parts)
    raise SystemExit(1)
print(f'PASS: {len(FILES)} aircraft sprites have no detached fragments >= {MIN_FRAGMENT_AREA}px at alpha >= {ALPHA_THRESHOLD}.')
