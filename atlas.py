from pathlib import Path
from PIL import Image,ImageOps
import numpy as np, cv2,shutil,json
from track import track,base,headers,gid,u
D=Path.home()/'.hermes/cache'; raw=Path('originals');raw.mkdir(exist_ok=True)
art=Path('art'); files=[]
def save(im,name,**kw):
 p=art/name;im.save(p,**kw);files.append(p.as_posix())
atlas=Image.new('RGBA',(8*208,5*128));meta=[]
for name,n in [('hero2',4),('rivals',6),('items',2)]:
 im=cv2.imread(str(raw/(name+'.png')));b,g,r=cv2.split(im.astype(float));m=(g<np.maximum(r,b)*1.38+26).astype(np.uint8);_,ids,stats,_=cv2.connectedComponentsWithStats(m); cells=sorted([(j,*row[:4]) for j,row in enumerate(stats) if j and row[4]>2000],key=lambda t:t[2]);img=cv2.cvtColor(im,cv2.COLOR_BGR2RGBA);img[:,:,1]=np.minimum(g,np.maximum(r,b)*1.12+9)
 for i in range(0,len(cells),n):
  for j,x,y,w,h in sorted(cells[i:i+n],key=lambda t:t[1]):
   idx=len(meta);sl=np.s_[y:y+h,x:x+w];a=img[sl].copy();a[:,:,3]=(ids[sl]==j)*255
   
   hh=([98,96,86,94]*2+[96,93,89,95,85,58,90,68])[idx] if idx<16 else (round(h*.399) if idx<34 else [78,81,54,49,17,14][idx-34]);ww=round(w/h*hh);assert ww<205 and hh<125
   a=Image.fromarray(a).resize((ww,hh),Image.Resampling.LANCZOS);a.putalpha(a.getchannel('A').point(lambda x:255 if x>100 else 0));xx=idx%8*208+2;yy=idx//8*128+2;atlas.paste(a,(xx,yy));meta.append([xx,yy,ww,hh])
assert len(meta)==40
save(atlas,'sprites.png');(art/'frames.json').write_text(json.dumps(meta));track(*files,v='v1.0-r2')
