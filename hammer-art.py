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
sheet=Image.open('art/town-sprites.png').convert('RGBA');meta=json.loads(Path('art/town-frames.json').read_text())[:67]
def add(im,h=None,w=None):
 idx=len(meta);x=idx%8*208+2;y=idx//8*128+2
 if h:im=scale(im,w or round(im.width/im.height*h),h)
 assert im.width<205 and im.height<126
 sheet.paste(im,(x,y));meta.append([x,y,*im.size])
im=key('whirl');
for y in [0,407,815]:
 for left,right,h in [(0,390,98),(391,780,95),(790,1247,97)]:
  part=im.crop((left,y,right,y+400));add(part.crop(part.getbbox()),h)
assert len(meta)==76
save(sheet,'town-sprites.png');(art/'town-frames.json').write_text(json.dumps(meta));track(*names,v='v1.1-b');print(meta[67:])
