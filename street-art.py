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
save(Image.open('originals/b2d9ee28.png').resize((960,232)),'horizon.webp')
a,b=key('46b5f67f'),key('d78f7431'); props=key('b1f9220b');town=Image.new('RGBA',(1920,192))
for m,edges,start,heights in [(a,[17,312,591,849,1080,1354,1654],0,[180,177,177,184,184,179]),(b,[14,682,956,1362,1655],6,[190,185,188,180])]:
 for i,h in enumerate(heights):
  obj=m.crop((edges[i],52,edges[i+1],897));town.paste(scale(obj,160,h),((i+start)*160,192-h))
obj=props.crop((1024,500,1536,1024));town.paste(scale(obj.crop(obj.getbbox()),160,157),(1600,35));save(town,'houses.png')
road=Image.new('RGB',(960,168),'#0c1020');d=ImageDraw.Draw(road)
for i in range(22):
 y=i*8;w=40 if i<3 else 24
 for j in range(-1,960//w+1):
  x=j*w+i%2*(w//2);v=R.randrange(26,51)+(19 if i<3 else 0);d.rounded_rectangle((x,y,x+w-2,y+6),2,(v-6,v+2,v+18));d.line((x+2,y,x+w-4,y),(v+16,v+24,v+45));d.line((x+2,y+6,x+w-3,y+6),(v-15,v-9,v+2));
  for k in range(7):
   xx=x+R.randrange(w-3);yy=y+R.randrange(1,6);dv=R.randrange(-17,15);d.line((xx,yy,xx+2,yy),(v+dv,v+6+dv,v+18+dv))
d.rectangle((0,23,960,27),'#101223');d.line((0,23,960,23),'#79859a');save(road,'cobbles.png')
z=zipfile.ZipFile('Pottukoira-Act1-source.zip');old=Image.open(io.BytesIO(z.read('art/sprites.png')));meta=json.loads(z.read('art/frames.json'));sheet=Image.new('RGBA',(1664,1280));sheet.paste(old,(0,0))
def add(im,h=None,w=None):
 idx=len(meta);x=idx%8*208+2;y=idx//8*128+2
 if h:im=scale(im,w or round(im.width/im.height*h),h)
 assert im.width<205 and im.height<126
 sheet.paste(im,(x,y));meta.append([x,y,*im.size])
im=key('combat');n,ids,stats,_=cv2.connectedComponentsWithStats(np.array(im)[:,:,3]);cells=sorted([(j,*row[:4]) for j,row in enumerate(stats) if j and row[4]>2000],key=lambda t:t[2]);
for i in range(0,len(cells),4):
 for j,x,y,w,h in sorted(cells[i:i+4],key=lambda t:t[1]):
  a=np.array(im.crop((x,y,x+w,y+h)));a[:,:,3]=(ids[y:y+h,x:x+w]==j)*255;add(Image.fromarray(a),([91,107,94,91]*3+[43,20,20,24])[len(meta)-40]);
for i,(l,t,r,b,h) in enumerate([(0,0,512,500,122),(512,0,1024,500,43),(1024,0,1536,500,45),(0,500,512,1024,35),(512,500,1024,1024,31)]):
 o=props.crop((l,t,r,b));add(o.crop(o.getbbox()),h)
# Bent sheet metal, glass fracture and broken windshield. Preserve both axles and original registration.
for idx in (34,35):
 x,y,w,h=meta[idx];im=old.crop((x,y,x+w,y+h));
 for k in [1,2,3]:
  car=im.copy();d=ImageDraw.Draw(car);cx=104 if idx==34 else 99
  for x0,y0 in [(cx,15),(60,14)][:k]:
   for j in range(8):
    xx,yy=x0,y0;ang=j*np.pi/4
    for u in range(3):
     ex=int(xx+np.cos(ang)*4+R.uniform(-2,2));ey=int(yy+np.sin(ang)*3+R.uniform(-1,1));d.line((xx,yy,ex,ey),'#b2ddeb');xx,yy=ex,ey
  if k==3:
   for polygon in [[(cx-20,6),(cx+14,6),(cx+29,22),(cx-15,21)],[(52,7),(73,6),(77,23),(48,24)]]:
    d.polygon(polygon,'#080e19',outline='#799ab2');
    for i in range(6):
     xx=polygon[0][0]+3+i*3;d.polygon([(xx,7),(xx+2,7),(xx+2,R.randrange(8,15))],'#9dddeb')
  for u in range(k*12):
   xx=R.choice([R.randrange(43,75),R.randrange(126,161)]); yy=R.randrange(31,46);d.line((xx,yy,xx+R.randrange(3,12),yy+R.randrange(-3,4)),R.choice(['#392631','#1b1b20','#d9af83']))
  Y,X=np.mgrid[:h,:w].astype(np.float32);top=np.clip((54-Y)/48,0,1);deform=k*(5*np.exp(-((X-83)/37)**2)*top+3*np.exp(-((X-155)/20)**2)*np.sin(.12*X)*np.minimum(top*3,1));dx=k*(np.clip((X-148)/37,0,1)*5-np.clip((26-X)/25,0,1)*2)*np.clip((70-Y)/25,0,1)
  add(Image.fromarray(cv2.remap(np.array(car),X+dx,Y-deform,cv2.INTER_NEAREST)))
assert len(meta)==67
save(sheet,'town-sprites.png');(art/'town-frames.json').write_text(json.dumps(meta));track(*names,v='v1.1');print(meta[40:])
