import {roofs,switches,order} from './routes.mjs';
export function zones(T,plates,streetCanvas){
  const el=document.createElement('canvas');el.width=640;el.height=360;
  const ctx=el.getContext('2d');ctx.imageSmoothingEnabled=false;
  const tex=new T.CanvasTexture(el);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;
  let last='';
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))};
  function glow(x,y,r,c0='#ffd85ea0',c1='#ffb83b00'){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c0);g.addColorStop(1,c1);rect(x-r,y-r,r*2,r*2,g)}
  return s=>{
    const dist=s.car?Math.floor(s.car.dist):0,rcam=Math.round(s.roofCam||0),scr=Math.round(s.scroll||0);
    const stamp=[s.room,s.wave,s.travel?1:0,s.lock,dist,rcam,s.room===2&&s.travel?scr:0].join('-');
    if(last===stamp)return tex;last=stamp;
    const img=plates[s.room===1?6:s.room===2?7:s.room===3?8:9].image;
    if(s.room===2&&s.travel&&streetCanvas){
      ctx.drawImage(streetCanvas,-scr,0,640,360);
      ctx.drawImage(img,640-scr,0,640,360);
      tex.needsUpdate=true;return tex;
    }
    ctx.drawImage(img,0,0,640,360);
    if(s.room===1){
      // Starry Tallinn night sky + skyline parallax in upper backdrop (cropped to sky & distant spires, blended smoothly into night fog)
      const skyOff=Math.round(rcam*.22);
      ctx.drawImage(img,0,0,img.width,Math.round(img.height*.58),-skyOff,0,640,218);
      if(skyOff>0){ctx.save();ctx.translate(1280-skyOff,0);ctx.scale(-1,1);ctx.drawImage(img,0,0,img.width,Math.round(img.height*.58),0,0,640,218);ctx.restore();}
      // Deep dark night abyss between buildings with smooth atmospheric mist transition (no hard seam!)
      const abyss=ctx.createLinearGradient(0,152,0,360);
      abyss.addColorStop(0,'#080d1e00');abyss.addColorStop(.32,'#080d1ef0');abyss.addColorStop(1,'#03050dff');
      rect(0,152,640,208,abyss);
      for(let k=0;k<6;k++){
        const lx=(k*215+120-Math.round(rcam*.45)+640)%680-20;
        glow(lx,348,26,'#ffae3c55','#ffae3c00');
        rect(lx-1,342,2,18,'#1b1f33');
      }
      // Draw each Tallinn Old Town building rising from the abyss
      for(let bi=0;bi<roofs.length;bi++){
        const b=roofs[bi],x=b.l-rcam,w=b.r-b.l,y=311-b.h;
        if(x+w<-20||x>660)continue;
        // Chimney behind roof edge
        const cx=b.chimney-rcam;
        rect(cx,y-24,18,24,'#4d2c32');rect(cx-2,y-27,22,4,'#2b1a23');rect(cx+2,y-22,4,18,'#7c464a');
        glow(cx+9,y-33,14,'#8aa5c933','#8aa5c900');
        // Building facade wall
        rect(x+2,y+6,w-4,360-y,b.wall);
        // Side shadow & sunlit highlight edge
        rect(x+2,y+6,6,360-y,'#00000038');
        rect(x+w-8,y+6,6,360-y,'#ffffff16');
        // Subtle stone courses
        for(let sy=y+18;sy<360;sy+=14)rect(x+3,sy,w-6,1,'#00000022');
        // Multi-story Tallinn windows
        const cols=Math.max(2,Math.floor((w-24)/38));
        const pad=(w-cols*22)/(cols+1);
        for(let row=0;row<4;row++){
          const wy=y+20+row*38;
          if(wy>352)break;
          for(let c=0;c<cols;c++){
            const wx=Math.round(x+pad+c*(22+pad));
            const lit=((bi*7+row*3+c*5)%4)!==0;
            rect(wx-2,wy-2,20,26,'#1a1426');
            rect(wx,wy,16,22,lit?b.win:'#1b2338');
            if(lit){
              rect(wx+1,wy+1,14,9,'#fff6c888');
              glow(wx+8,wy+11,22,'#ffcf6630','#ffcf6600');
            }
            // Window mullions & sill
            rect(wx+7,wy,2,22,'#241928');
            rect(wx,wy+10,16,2,'#241928');
            rect(wx-3,wy+22,22,3,'#302332');
          }
        }
        // Terracotta tiled roof eave & cornice overhang
        rect(x-4,y-3,w+8,11,'#181224');
        rect(x-3,y-2,w+6,8,b.roof);
        for(let tx=x-2;tx<x+w+2;tx+=10){
          rect(tx,y-1,8,3,'#d95c48');
          rect(tx+8,y-2,2,8,'#4f1a22');
        }
        // Bright moonlit walkable rooftop ledge top line
        rect(x-4,y-4,w+8,2,'#9cf7ff');
        rect(x-2,y-2,w+4,1,'#fff3c4');
        // Rooftop edge lanterns for crisp jump readability
        for(let lx of [x+4,x+w-11]){
          rect(lx,y-9,6,5,'#ffcb60');
          glow(lx+3,y-6,16,'#ffd85e88','#ffb83b00');
        }
        // Finish flag on the final building rooftop
        if(bi===roofs.length-1){
          const fx=b.l+74-rcam;
          rect(fx,y-54,4,50,'#171a35');
          rect(fx+4,y-54,34,20,'#d93644');
          rect(fx+5,y-52,31,3,'#ffa86a');
          glow(fx+14,y-44,32,'#ff665877','#ff665800');
        }
      }
    }
    if(s.room===3){
      for(let [i,x] of switches.entries()){
        const on=order.slice(0,s.lock).includes(i);let y=201;
        rect(x-19,y-46,38,53,'#191324');rect(x-16,y-44,32,46,'#9a6544');rect(x-13,y-40,26,34,'#382731');rect(x-9,y-38,18,26,on?'#39ffbf':'#ffb12b');
        glow(x,y-30,44);for(let n=0;n<=i;n++)rect(x-2-i*4+n*8,y-32,4,15,'#201626');
      }
      if(s.lock===3){rect(513,127,81,91,'#110e1e');rect(519,129,69,87,'#212539');rect(513,213,81,4,'#6be8ff');glow(554,211,65);}
    }
    if(s.room===4){
      let offset=Math.round(dist*.13);
      for(let n=Math.floor(offset/640);n<=Math.floor(offset/640)+1;n++){
        ctx.save();ctx.translate(n*640-offset+(n%2?640:0),0);ctx.scale(n%2?-1:1,1);ctx.drawImage(img,0,0,640,221);ctx.restore();
      }
      rect(0,216,640,144,'#111a30');
      for(let i=0;i<320;i++)rect((i*73-dist%640+640)%640,218+(i*29%142),17+(i%41),1,i%3?'#1f2b40':'#28314c');
      for(let y of [216,263,309,354])for(let x=-dist%108;x<640;x+=108)rect(x,y,y===216||y===354?108:54,3,y===216||y===354?'#deb075':'#8193aa');
      for(let x=45-dist%312;x<640;x+=312){rect(x,117,4,99,'#0c1825');rect(x,114,25,5,'#182233');rect(x+7,119,17,3,'#fff2a1');glow(x+15,123,54);glow(x+8,221,68);}
    }
    tex.needsUpdate=true;return tex;
  };
}

export function laneObjects(s,put,shadow){
  let c=s.car;if(!c)return;
  if(c.phase==='drive'||c.phase==='parked'||c.phase==='failed'){
    for(let i of c.items){
      if(i.x<-120||i.x>735)continue;
      if(i.kind==='ramp'){
        put(157,i.x,i.z,0,1,1.05,0,1,0);
        shadow(i.x,i.z,58,.55);
        continue;
      }
      let fly=i.done?(s.tick-i.when)/32:0;
      if(i.done&&(fly>=1||['block','fuel'].includes(i.kind)))continue;
      let idx=({block:101,fuel:102,guard:76,mob:16,skater:77})[i.kind];
      put(idx,i.x+fly*190,i.z,fly*320*(1-fly),-1,i.kind==='block'?1:.87,fly*6);
      if(!i.done)shadow(i.x,i.z,31);
    }
  }
  // Police car chasing behind Pottukoira
  if(c.phase==='drive'||c.phase==='failed'||(c.phase==='crash'&&c.policeGap<400)){
    const px=c.x-150-c.policeGap;
    if(px>-140){
      put(155,px,c.policeZ,0,1,1.08,c.phase==='drive'?Math.sin(s.tick*.7)*.009:0,1,(s.tick%14<7)?.16:0);
      shadow(px,c.policeZ,112);
    }
  }
  // Autobossi's crimson muscle car (ramming in & parked wrecked on right side of bridge!)
  if(c.phase==='crash'||c.phase==='fight'){
    const tilt=c.crashed&&c.phase==='crash'&&c.crashTimer<56?-.06:0;
    put(156,c.bossCarX,c.bossCarZ,0,-1,1.08,tilt,1,c.flash>0&&c.phase==='crash'?.35:0);
    shadow(c.bossCarX,c.bossCarZ,112);
  }
  // Pottukoira's black Mercedes (jumps with c.y + pitch tilt, or parked wrecked on left of bridge!)
  const carTilt=c.y>0?Math.max(-.26,Math.min(.32,c.vy*.036)):(c.on?Math.sin(s.tick*.65)*.008:0);
  put(100,c.x,c.z,c.y||0,1,1.12,carTilt,1,c.flash>0?.25:0);
  shadow(c.x,c.z,118-Math.min(35,(c.y||0)*.35),.72-Math.min(.4,(c.y||0)*.004));
}

export function hint(s,text,rect,opt){
  let use=s.players.length===2&&!opt.network?'E / U':'E';
  let c=s.car;
  if(s.room===1){
    const pct=Math.min(100,Math.round(((s.players[0]?.rx||0)/1165)*100));
    text(`HYPPÄÄ KATOILTA   •   F/G/H POTKAISE PIIKKINISTIT ALAS   •   ${pct}%   >>`,320,348,15,'#ffe898');
    return;
  }
  if(s.room===3){
    text(s.lock===3?'PORTTI AUKI  >>':s.error?'VÄÄRÄ JÄRJESTYS  •  YRITÄ UUDELLEEN':'LYHDYT   II   I   III   •   '+use+' AKTIVOI',320,342,17,s.error?'#ff8b7b':'#ffe19b');
    for(let [i,x] of switches.entries())text(['I','II','III'][i],x,140,21,'#ffd062');
    if(s.lock===3)text('>>',554,178,32);
    return;
  }
  if(c){
    if(c.phase==='parked'){
      text(use+'  •  RATTIIN',c.x,200,21);
      text('A / D  JARRU JA KAASU   •   W / S  OHJAUS   •   F  TORVI   •   AJA HYPPYREISTÄ!',320,347,15,'#ffe898');
    }else if(c.phase==='drive'){
      // Flashing red/blue siren glow on left edge when police is close
      if(c.policeGap<150){
        const red=(s.tick%16)<8;
        rect(0,0,18,360,red?'#ff224444':'#2288ff44');
        text('! POLIISI PERÄSSÄ !',115,96,17,red?'#ff5268':'#68b8ff');
      }
      if(c.airMsg>0)text('HYPPY! +300',c.x+20,130+c.z-(c.y||0),22,'#78fff0');
      rect(8,330,624,25,'#060c1fdf');
      const pct=Math.min(100,Math.floor(c.dist/c.length*100));
      const copPct=Math.max(0,Math.min(100,Math.round((1-c.policeGap/340)*100)));
      text(`SILTA ${pct}%    PELTI ${5-c.damage}/5    POLIISI ${copPct}%    ${c.horn?'...':'TORVI [F]'}`,20,348,15,'#ffd879','left');
      // Police proximity bar on right side of HUD strip
      rect(492,337,130,11,'#181c30');
      rect(494,339,126*(copPct/100),7,copPct>70?((s.tick%12)<6?'#ff3655':'#4499ff'):'#63e6ff');
      if(c.flash)text('KOLARI!',320,107,24,'#ff6655');
      if(c.horn>65)text('TÖÖT!',c.x+112,145+c.z,22,'#fff197');
    }else if(c.phase==='failed'){
      const red=(s.tick%16)<8;
      rect(0,0,640,360,red?'#1a040c88':'#040c2288');
      rect(118,86,404,186,'#070d1ef0');
      rect(118,86,404,4,red?'#ff395e':'#45a6ff');
      rect(118,268,404,4,red?'#45a6ff':'#ff395e');
      text('FAILED!',320,138,46,'#ff4a5e');
      text(c.failReason||'POLIISI SAI KIINNI!',320,172,22,'#ffd879');
      text('PAINA  E / VÄLILYÖNTI  TAI KLIKKAA  RETRY',320,206,15,'#78fff0');
    }else if(c.phase==='crash'){
      if(c.crashed){
        text('KOLARI!!',320,108,34,'#ff6048');
        rect(96,296,448,38,'#060b1ce8');
        text('AUTOBOSSI: "ULKONA SILLALLA SELVITETÄÄN!"',320,321,18,'#ffdf78');
      }else{
        text('VARO! AUTOBOSSI TULEE VASTAAN!',320,108,22,'#ff6048');
      }
    }
  }
}
