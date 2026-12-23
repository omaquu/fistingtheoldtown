// Screen positions are tied to the same 160-pixel lots used by AI and the artist.
export function lot(n,bonus=false){let j=((n%4)+4)%4,r=Math.floor(n/4);if(bonus)return [5,7,9,0][j];
 if(j===2&&r%3===0)return (r%2?10:6);
 const seq=[[0,1,2,4,8,7,5,3,9],[1,2,3,9,5,4,0,8,7],[6,9,8,7,4,0,3,1,5],[2,5,4,7,1,8,9,3,0]];
 return seq[j][(r*5+Math.floor(r/9))%9]}
export function entranceX(s,win){if(s.stage)return win?477:148;const i=win?3:1,id=lot(s.room*12+(s.wave-1)*4+i,s.bonus);return 160*i+(win?[108,117,96,129,117,112,46,116,124,122][id]:[41,79,31,76,80,81,104,89,80,82][id])}
export const gateX=s=>400-s.scroll;
export const routeOpen=s=>!s.stage&&!s.bonus&&!s.visited&&s.room!==2&&s.wave===1&&s.travel&&gateX(s)>-50;
export function floorHeight(q){return q.kind==='car'?(q.hp===0?47:q.hp<=48?54:60):q.kind==='crate'?44:q.kind==='barrel'?42:0}
export const groundOffset=s=>Math.round(s.bonus?0:s.distance||0);
export function makeStreet(T,images,atlas,frames){const layer=document.createElement('canvas');layer.width=640;layer.height=360;const c=layer.getContext('2d',{alpha:false}),texture=new T.CanvasTexture(layer);texture.generateMipmaps=false;texture.magFilter=texture.minFilter=T.NearestFilter;const [sky,town,road]=images;let last='';
 function obj(i,x,y){const [u,v,w,h]=frames[i];c.drawImage(atlas,u,v,w,h,x-Math.floor(w/2),y-h,w,h)}
 function light(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 return function paint(s){const dx=groundOffset(s),key=`${dx}:${s.bonus}:${s.visited}:${s.room}`;if(key===last)return texture;last=key;
 c.imageSmoothingEnabled=false;let far=Math.floor(dx*.24);for(let n=Math.floor(far/960);n<=Math.floor(far/960)+1;n++){c.save();c.translate(n*960-far+(n%2?960:0),-14);c.scale(n%2?-1:1,1);c.drawImage(sky,0,0);c.restore()}
 c.drawImage(road,-dx%960,192);c.drawImage(road,960-dx%960,192);
 for(let n=Math.floor(dx/160)-1;n<=Math.floor(dx/160)+5;n++){if(n<0)continue;const x=n*160-dx,id=lot(n,s.bonus);const h=[174,163,168,151,164,183,165,174,157,166,160][id];const gate=id===6||id===10;
 if(gate){c.fillStyle='#19203a';c.fillRect(x,105,160,87)}
 c.drawImage(town,id*160,0,160,192,x,193-h,161,h);
 if(id===1||id===9)light(x+81,145,54,'#fa417347');if(id===3)light(x+113,142,56,'#2bfaff54');
 if(n%2===0){obj(56,x+7,209);light(x+7,106,65,'#ffb4386a');light(x+7,107,17,'#fff291af');light(x+9,204,61,'#ffb64b4d')}
 if(n%5===1)obj(59,x+132,205);if(n%7===1)obj(60,x+18,149);
 if(n%3===0&&id!==6&&id!==10)obj(57,x+131,202);
 }
 c.fillStyle=s.bonus?'#11103567':'#06163241';c.fillRect(0,0,640,193);c.fillStyle='#090c2277';c.fillRect(0,192,640,3);texture.needsUpdate=true;return texture}
}