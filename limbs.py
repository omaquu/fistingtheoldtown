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
base=Image.open('art/spuke.png').convert('RGBA');sheet=Image.new('RGBA',(1664,2560));sheet.paste(base);meta=json.loads(Path('art/spuke.json').read_text())[:104]
def add(im,h=None,w=None):
 idx=len(meta);x=idx%8*208+2;y=idx//8*128+2
 if h:im=scale(im,w or round(im.width/im.height*h),h)
 assert im.width<205 and im.height<126
 sheet.paste(im,(x,y));meta.append([x,y,*im.size])
def cut(name):
 im=key(name);n,ids,stats,_=cv2.connectedComponentsWithStats(np.array(im)[:,:,3]);cells=sorted([(j,*row[:4]) for j,row in enumerate(stats) if j and row[4]>2000],key=lambda t:t[2]);images=[]
 for i in [0,4]:
  for j,x,y,w,h in sorted(cells[i:i+4],key=lambda t:t[1]):
   a=np.array(im.crop((x,y,x+w,y+h)));a[:,:,3]=(ids[y:y+h,x:x+w]==j)*255;images.append(Image.fromarray(a))
 return images
red=cut('2f08d22c');green=cut('a981253c');
for costume in range(3):
 for flip in range(2):
  for i,im in enumerate(red):
   src=np.array(im);r,g,b=[a.astype(float) for a in np.moveaxis(src[:,:,:3],2,0)];yy,xx=np.mgrid[:im.height,:im.width];arm=(yy<im.height*.58)&(yy>im.height*.17);feet=(yy>im.height*.76);tape=(r>g*1.52)&(r>b*1.4)&(r>55);blue=(b>r*1.16)&(b>g*1.05)&(b>45);mask=(tape|blue)&(feet|((xx>im.width*.72)&arm)|((yy>im.height*.49)&(xx>im.width*.8)));shade=np.maximum.reduce([r,g,b]);
   if costume:
    cloth=((r<100)&(g<104)&(b<108)&(yy<im.height*.64)&(r+g+b>58))|(tape&~feet&(yy>104));v=np.where(tape,r*.54,shade*1.4);src[:,:,:3][cloth]=np.minimum(250,np.stack([v*.81,v*.91,v*.48],axis=2))[cloth];mask=(tape|blue)&(feet|((xx>im.width*.68)&arm))
   for color,sel in [([1,.21,.17],blue if flip else tape),([.26,.75,1],tape if flip else blue)]:
    m=mask&sel;src[:,:,:3][m]=np.clip(shade[m,None]*color,0,255)
   dst=Image.fromarray(src)
   if costume==1:
    # Match the tweed cap to the moving skull, not to the sprite-cell centre.
    cap=green[0].crop((92,0,212,51));cap=cap.resize((123,55));skull=[(182,29),(160,29),(171,29),(143,29),(132,30),(125,30),(119,30),(106,29)][i];dst.alpha_composite(cap,(skull[0]-60,0))
   add(dst,96 if i<4 else 98)
assert len(meta)==152
save(sheet,'fighters.png');(art/'fighters.json').write_text(json.dumps(meta));track(*names,v='v2.0-final');print(meta[104:112])