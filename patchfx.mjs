import {createFrame,clearFrame,createFx,composite} from './vendor/pixelfx/core/fx.js';
import * as fx0 from './vendor/pixelfx/fx/impacts/hit-spark.js';
import * as fx1 from './vendor/pixelfx/fx/impacts/crit-hit.js';
import * as fx2 from './vendor/pixelfx/fx/impacts/heavy-landing.js';
import * as fx3 from './vendor/pixelfx/fx/impacts/ricochet.js';
import * as fx4 from './vendor/pixelfx/fx/melee/uppercut.js';
import * as fx5 from './vendor/pixelfx/fx/melee/spin-slash.js';
import * as fx6 from './vendor/pixelfx/fx/melee/hammer-smash.js';
import * as fx7 from './vendor/pixelfx/fx/water/rain-splash.js';
import * as fx8 from './vendor/pixelfx/fx/water/splash.js';
import * as fx9 from './vendor/pixelfx/fx/pickups/collect-burst.js';
import * as fx10 from './vendor/pixelfx/fx/holy/heal.js';
import * as fx11 from './vendor/pixelfx/fx/explosions/cartoon-pow.js';
import * as fx12 from './vendor/pixelfx/fx/impacts/blunt-hit.js';
const cues={hit:[fx0,0,20,.8],heavy:[fx1,0,26,.76],hurt:[fx12,0,20,.64],cross:[fx0,57,-38,.64],land:[fx2,0,0,.49],glass:[fx3,0,0,.6],uppercut:[fx4,22,0,1.14],round:[fx5,20,-13,1.06],whirlwind:[fx5,0,-12,1.32],mallet:[fx6,27,0,1.02],splash:[fx8,0,1,.48],collect:[fx9,0,-7,.9],heal:[fx10,0,65,1.15],ko:[fx11,0,0,.62],rain:[fx7,0,0,.82]};
export function patchFX(ctx,opt){let active=[],pool=[],seen=new Set();const frame=createFrame(240,160),img=new ImageData(240,160),buf=document.createElement('canvas');buf.width=240;buf.height=160;const pen=buf.getContext('2d');
 function add(e){const data=cues[e.kind];if(!data||active.length>=18||opt.calm&&(!['hit','heal','collect','glass','whirlwind'].includes(e.kind)||active.length>=5))return;
 const [mod,dx,dy,scale]=data;const o=pool.pop()||{};o.fx=createFx(mod,{x:120,y:120,flip:e.dir===-1,light:opt.calm?.25:.76,seed:e.seed??(1+Math.floor(Math.random()*32767))});o.kind=e.kind;o.x=e.x+dx*e.dir;o.y=201+e.z-e.y+dy;o.scale=scale;o.fx.update(e.kind==='mallet'?.28:.032);active.push(o);seen.add(e.kind)}
 // Keep a small moving window of rain cells, each anchored to one street coordinate.
 function draw(dt,pan,street,offset,clock){
 const first=Math.floor((offset-220)/196),last=Math.floor((offset+640)/196);
 for(let j=active.length-1;j>=0;j--){const o=active[j];if(o.kind==='rain'&&(!street||opt.calm||o.slot<first||o.slot>last))pool.push(active.splice(j,1)[0])}
 if(street&&!opt.calm)for(let i=first;i<=last;i++){
  let rain=active.find(o=>o.kind==='rain'&&o.slot===i);
  if(!rain){const n=active.length;add({kind:'rain',x:0,z:79+Math.abs(i%2)*54,y:0,dir:1,seed:1+((Math.imul(i,31013)+71)>>>0)%32767});if(active.length===n)continue;rain=active.at(-1);rain.slot=i;rain.fx.update((clock+Math.abs(i%5)*.46)%2.4)}
  rain.x=120+196*i-offset;
 }
 for(let i=active.length-1;i>=0;i--){let o=active[i],rain=o.kind==='rain';if(!rain)o.x-=pan;if(dt)o.fx.update(Math.min(.06,dt)*(o.kind==='whirlwind'?2.9:rain?1:1.55));if(o.fx.done()||rain&&(!street||opt.calm)||o.x< -120){pool.push(active.splice(i,1)[0]);continue}
 clearFrame(frame);o.fx.draw(frame);composite(frame,img.data,null,.7);pen.putImageData(img,0,0);ctx.globalAlpha=opt.calm?.46:rain?.56:.91;ctx.drawImage(buf,Math.round(o.x-120*o.scale),Math.round(o.y-120*o.scale),Math.round(240*o.scale),Math.round(160*o.scale));ctx.globalAlpha=1}}
 return {add,draw,seen,reset(){pool.push(...active);active=[]}}}