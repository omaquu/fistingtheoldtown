from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,cv2,json,random,zipfile,io
from track import track
R=random.Random(222); art=Path('art');names=[]
def save(im,p):
 im.save(art/p,quality=95);names.append('art/'+p)
def key(name):
 a=np.array(Image.open('originals/'+name+'.png').convert('RGBA'));r,g,b=[x.astype(float) for x in np.moveaxis(a[:,:,:3],2,0)];a[:,:,3]=np.where(g>np.maximum(r,b)*1.32+28,0,255);a[:,:,1]=np.minimum(g,np.maximum(r,b)*1.17+12);return Image.fromarray(a)
def scale(img,w,h):
 a=img.resize((w,h),Image.Resampling.LANCZOS);a.putalpha(a.getchannel('A').point(lambda x:255 if x>116 else 0));return a
import shutil
shutil.copyfile(next((Path.home()/'.hermes/cache/generated/images').glob('*80aa635d.png')),'originals/80aa635d.png');track('originals/80aa635d.png',v='v2.0')
for src,name in [('80aa635d','zone'),('ad828bd9','film')]:
 im=Image.open('originals/'+src+'.png').convert('RGB');w,h=im.width//2,im.height//2
 for i in range(4):
  x=i%2*w;y=i//2*h;save(im.crop((x+4,y+4,x+w-4,y+h-4)).resize((768,432)),name+str(i)+'.webp')
sheet=Image.new('RGBA',(1664,1792));sheet.paste(Image.open('art/town-sprites.png'),(0,0));meta=json.loads(Path('art/town-frames.json').read_text());assert len(meta)==76
def add(im,h=None,w=None):
 idx=len(meta);x=idx%8*208+2;y=idx//8*128+2
 if h:im=scale(im,w or round(im.width/im.height*h),h)
 assert im.width<205 and im.height<126
 sheet.paste(im,(x,y));meta.append([x,y,*im.size])
for name,sizes in [('5d83cc8b',[119,102,105,58,116,100,103,50,113,102,104,46]),('1da4c31d',[53,83,91,67]*3),('6adfa538',[63,38,26,54])]:
 im=key(name);n,ids,stats,_=cv2.connectedComponentsWithStats(np.array(im)[:,:,3]);cells=sorted([(j,*row[:4]) for j,row in enumerate(stats) if j and row[4]>2000],key=lambda t:t[2]);assert len(cells)==len(sizes)
 if len(cells)==4: cells=[cells[0]]+sorted(cells[1:],key=lambda t:t[1])
 else:cells=sum([sorted(cells[j:j+4],key=lambda t:t[1]) for j in range(0,12,4)],[])
 for (j,x,y,w,h),size in zip(cells,sizes):
  a=np.array(im.crop((x,y,x+w,y+h)));a[:,:,3]=(ids[y:y+h,x:x+w]==j)*255;add(Image.fromarray(a),size)
assert len(meta)==104
save(sheet,'spuke.png');(art/'spuke.json').write_text(json.dumps(meta));track(*names,v='v2.0');print(meta[76:])
