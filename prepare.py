from pathlib import Path
from PIL import Image,ImageOps
import numpy as np, cv2,shutil,json
from track import track,base,headers,gid,u
D=Path.home()/'.hermes/cache'; raw=Path('originals');raw.mkdir(exist_ok=True)
files=[]
for stem,name in [('81aababd','bar'),('3d87f5fa','street'),('1c8adc9f','hero'),('c82a602f','items'),('d1941ea2','rivals'),('248d3282','cover')]:
 p=raw/(name+'.png');shutil.copyfile(next((D/'generated/images').glob('*'+stem+'.png')),p);files.append(str(p.as_posix()))
track('art/badge.jpg','art/intro.mp4',*files)
art=Path('art'); files=[]
def save(im,name,**kw):
 p=art/name;im.save(p,**kw);files.append(p.as_posix())
for name in ['bar','street']:
 im=Image.open(raw/(name+'.png')).convert('RGB'); save(im.resize((768,432),Image.Resampling.LANCZOS),name+'.webp',quality=96)
for i,t in enumerate(['60056b','586452']):
 im=Image.open(next((D/'documents/native-inputs').glob('*/dashboard_20261221*'+t+'.png')));save(im.crop((178,115,890,827)).resize((128,128)),str(i)+'.png')
save(Image.open(raw/'cover.png').convert('RGB'),'cover.jpg',quality=93,subsampling=0)
atlas=Image.new('RGBA',(8*208,5*128));meta=[]
for name,n in [('hero',4),('rivals',6),('items',2)]:
 im=cv2.imread(str(raw/(name+'.png')));b,g,r=cv2.split(im.astype(float));m=(g<np.maximum(r,b)*1.38+26).astype(np.uint8);_,ids,stats,_=cv2.connectedComponentsWithStats(m); cells=sorted([(j,*row[:4]) for j,row in enumerate(stats) if j and row[4]>2000],key=lambda t:t[2]);img=cv2.cvtColor(im,cv2.COLOR_BGR2RGBA);img[:,:,1]=np.minimum(g,np.maximum(r,b)*1.12+9)
 for i in range(0,len(cells),n):
  for j,x,y,w,h in sorted(cells[i:i+n],key=lambda t:t[1]):
   idx=len(meta);sl=np.s_[y:y+h,x:x+w];a=img[sl].copy();a[:,:,3]=(ids[sl]==j)*255
   if idx in [34,35]: cv2.rectangle(a,(int(.79*w),int(.48*h)),(int(.86*w),int(.62*h)),(29,31,38,255),-1)
   hh=([98,96,86,94]*2+[96,93,89,95,85,58,90,68])[idx] if idx<16 else (round(h*.399) if idx<34 else [78,81,54,49,17,14][idx-34]);ww=round(w/h*hh);assert ww<205 and hh<125
   a=Image.fromarray(a).resize((ww,hh),Image.Resampling.LANCZOS);a.putalpha(a.getchannel('A').point(lambda x:255 if x>100 else 0));xx=idx%8*208+2;yy=idx//8*128+2;atlas.paste(a,(xx,yy));meta.append([xx,yy,ww,hh])
assert len(meta)==40
save(atlas,'sprites.png');(art/'frames.json').write_text(json.dumps(meta));track(*files)
data=(art/'cover.jpg').read_bytes();print(u.urlopen(u.Request(base+'api/media/'+gid+'/cover',data,dict(headers,**{'Content-Type':'image/jpeg'}))).status);s=json.load(u.urlopen(base+'api/boot'));cover=next(g['cover'] for studio in s['studios'] for g in studio['games'] if g['id']==gid);assert u.urlopen(u.Request(base+'media/'+cover,headers=headers)).read()==data;print('cover verified')
