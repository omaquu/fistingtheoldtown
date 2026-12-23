import frames from './art/fighters.json';
const panels=[
  ['TALLINNA   /   00:17','Vielä yks vodka. Sitten kotiin, Spuke.','POTTUKOIRA','v_film0.mp3'],
  ['SUORA LÄHETYS','Kaiku, potkaise pöytää! Sanotaan että Pottu aloitti.','LINSSI-LASSE','v_film1.mp3'],
  ['KAMERA KÄY','Ai minäkö aloitin?! Näytäs se alku, sankari.','POTTUKOIRA','v_film2.mp3'],
  ['SPUKEN KOSTO','Spuke, jälki! Ennen kuin ne leikkaa sen pätkän.','POTTUKOIRA','v_film3.mp3']
];
const bosses={
  dj:{
    tag:'BOSS 01   /   RAATIHUONEENTORI',name:'DJ KAIKU',
    line:'Tervetuloa Raatihuoneentorille, Pottukoira! Tänään soi pelkkä basson jytke!',
    bg:'zone1.webp',voice:'v_boss_dj.mp3',frames:[20,26,32],accent:'#ff3fb4',accent2:'#49f3ff',rain:true,lasers:true
  },
  autoboss:{
    tag:'BOSS 02   /   SATEINEN SILTA',name:'AUTOBOSSI',
    line:'Kolaroit väärän miehen kanssa! Nyt selvitetään tämä sateisella sillalla!',
    bg:'zone3.webp',voice:'v_boss_auto.mp3',frames:[158,159,160],carFrame:156,accent:'#ff4c3b',accent2:'#ffcb54',rain:true,headlights:true
  },
  cam:{
    tag:'FINAL BOSS   /   SUORA LÄHETYS',name:'LINSSI-LASSE',
    line:'Suora lähetys alkaa nyt! Koko maailma näkee kun Pottukoira kaatuu!',
    bg:'place3.webp',voice:'v_boss_cam.mp3',frames:[21,27,33],accent:'#48f2ff',accent2:'#ff2d6f',rec:true,lasers:true
  }
};

function speak(key,audio,fallback){
  let el=null;
  if(typeof ASSETS!=='undefined'&&ASSETS[key]){
    try{
      el=new Audio(ASSETS[key]);
      el.volume=.95;
      el.play().catch(()=>{if(fallback)audio.play(fallback)});
      return ()=>{try{el.pause();el.currentTime=0}catch{}};
    }catch{}
  }
  if(fallback)audio.play(fallback);
  return ()=>audio.stopVoice();
}

export function cinema(audio,calm,done){
  const c=document.createElement('canvas');c.width=800;c.height=450;
  c.style.cssText='position:absolute;inset:0;z-index:10;cursor:pointer';
  document.querySelector('#game').appendChild(c);
  let time=performance.now(),shot=-1,stop=false,stopSpeech=null;
  let imgs=panels.map((_,i)=>{let a=new Image();a.src=ASSETS[`film${i}.webp`];return a});
  const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  function end(){if(stop)return;stop=true;stopSpeech?.();audio.stopVoice();c.remove();done()}
  function line(a,x,y,h,color,align='left'){ctx.font=h+'px Arcade';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(a,x,y,755)}
  function draw(t){
    if(stop)return;
    const n=(t-time)/4300,i=Math.max(0,Math.floor(n)),u=Math.max(0,n-i);
    if(i>=4)return end();
    if(i!==shot){
      shot=i;stopSpeech?.();
      stopSpeech=speak(panels[i][3],audio,'babble'+i);
      if(i===1)audio.play('shatter');
      if(i===2)audio.play('heavy');
      if(i===3)audio.play('bark');
    }
    const scale=calm?1:1.04+.095*(i%2?1-u:u);
    ctx.fillStyle='#080916';ctx.fillRect(0,0,800,450);
    const x=(800-800*scale)*[.4,.8,.42,.6][i],y=39-(scale-1)*355*.37;
    if(imgs[i].naturalWidth)ctx.drawImage(imgs[i],x,y,800*scale,356*scale);
    if(!calm&&i===3){ctx.fillStyle='#bbdffc7a';for(let j=0;j<175;j++)ctx.fillRect((j*91+u*50)%800,(j*71+u*2200)%450,1,7)}
    ctx.fillStyle='#09091af5';ctx.fillRect(0,0,800,39);ctx.fillRect(0,350,800,100);
    ctx.fillStyle='#ffae44';ctx.fillRect(0,350,Math.round(800*(i+u)/4),3);
    line(panels[i][0],18,28,26,'#ffcb71');
    line('FIKTIOTA   /   OHITA  ENTER',780,26,20,'#b1ceef','right');
    line(panels[i][2],22,384,23,'#63ecea');
    line(panels[i][1].slice(0,Math.ceil(u*115)),22,423,31,'#fff0c8');
    if(!calm&&u<.07){ctx.fillStyle=`rgba(5,6,12,${1-u/.07})`;ctx.fillRect(0,0,800,450)}
    requestAnimationFrame(draw);
  }
  c.onclick=end;requestAnimationFrame(draw);return end;
}

export function bossCinema(kind,audio,calm,done){
  const cfg=bosses[kind];if(!cfg){done();return ()=>{}}
  const c=document.createElement('canvas');c.width=800;c.height=450;
  c.style.cssText='position:absolute;inset:0;z-index:10;cursor:pointer';
  document.querySelector('#game').appendChild(c);
  const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  const bg=new Image();bg.src=ASSETS[cfg.bg];
  const atlas=new Image();atlas.src=ASSETS['fighters.png'];
  let time=performance.now(),stop=false,stopSpeech=null,startedVoice=false;
  audio.play('boss');
  function end(){if(stop)return;stop=true;stopSpeech?.();audio.stopVoice();c.remove();done()}
  function line(a,x,y,h,color,align='left'){ctx.font=h+'px Arcade';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(a,x,y,755)}
  function drawSprite(idx,cx,bottomY,scale,flip=false){
    if(!atlas.naturalWidth)return;
    const [u,v,w,h]=frames[idx];
    ctx.save();ctx.translate(cx,bottomY);if(flip)ctx.scale(-1,1);
    ctx.drawImage(atlas,u,v,w,h,-w*scale/2,-h*scale,w*scale,h*scale);
    ctx.restore();
  }
  function draw(t){
    if(stop)return;
    const sec=(t-time)/1000,dur=4.8,u=Math.min(1,sec/dur);
    if(sec>=dur)return end();
    if(!startedVoice&&sec>=.22){startedVoice=true;stopSpeech=speak(cfg.voice,audio,'boss')}
    const zoom=calm?1:1.03+u*.12;
    ctx.fillStyle='#060714';ctx.fillRect(0,0,800,450);
    if(bg.naturalWidth){
      const bw=800*zoom,bh=370*zoom;
      ctx.drawImage(bg,(800-bw)*.5,38-(bh-370)*.4,bw,bh);
    }
    // Moody vignette & diagonal arcade boss slash banner
    ctx.fillStyle='#05081788';ctx.fillRect(0,38,800,312);
    if(!calm&&cfg.lasers){
      for(let i=0;i<3;i++){
        ctx.save();ctx.globalAlpha=.24;ctx.fillStyle=i%2?cfg.accent:cfg.accent2;
        ctx.beginPath();const ox=140+i*260,sw=Math.sin(sec*3.1+i*2)*130;
        ctx.moveTo(ox,38);ctx.lineTo(ox+55,38);ctx.lineTo(ox+sw+150,350);ctx.lineTo(ox+sw-40,350);ctx.closePath();ctx.fill();ctx.restore();
      }
    }
    if(!calm&&cfg.headlights){
      const g=ctx.createRadialGradient(220,255,10,220,255,240);
      g.addColorStop(0,'#ffe89a88');g.addColorStop(1,'#ffe89a00');
      ctx.fillStyle=g;ctx.fillRect(0,38,800,312);
    }
    // Animated diagonal speed-lines
    ctx.save();
    ctx.fillStyle=cfg.accent+'cc';
    ctx.beginPath();ctx.moveTo(0,115);ctx.lineTo(800,72);ctx.lineTo(800,192);ctx.lineTo(0,235);ctx.closePath();ctx.fill();
    ctx.fillStyle='#090c1ce0';
    ctx.beginPath();ctx.moveTo(0,124);ctx.lineTo(800,82);ctx.lineTo(800,182);ctx.lineTo(0,224);ctx.closePath();ctx.fill();
    if(!calm){
      ctx.fillStyle='#ffffff38';
      for(let j=0;j<14;j++){
        const lx=((j*117+sec*920)%960)-120,ly=90+(j*29)%120;
        ctx.fillRect(lx,ly,70+(j%4)*28,2);
      }
    }
    ctx.restore();
    // Boss vehicle (for Autobossi) + Boss animated 16-bit character pose
    const slide=Math.max(0,1-sec*3.4);
    if(cfg.carFrame)drawSprite(cfg.carFrame,240-slide*220,330,1.75,false);
    const poseIdx=sec<1.2?cfg.frames[0]:sec<2.5?cfg.frames[1]:cfg.frames[2];
    const bx=545+slide*240+(calm?0:Math.sin(sec*6)*4);
    // Glow halo behind boss
    const bglow=ctx.createRadialGradient(bx,220,10,bx,220,135);
    bglow.addColorStop(0,cfg.accent+'99');bglow.addColorStop(1,cfg.accent+'00');
    ctx.fillStyle=bglow;ctx.fillRect(bx-140,85,280,270);
    drawSprite(poseIdx,bx,342,2.45,true);
    // Big animated Boss Name Slam on left
    const slam=Math.min(1,sec*5);
    ctx.save();
    ctx.translate(46-(1-slam)*180,175);
    ctx.font='62px Arcade';ctx.strokeStyle='#05060f';ctx.lineWidth=8;ctx.lineJoin='round';
    ctx.strokeText(cfg.name,0,0);ctx.fillStyle='#ffdd68';ctx.fillText(cfg.name,0,0);
    ctx.font='22px Arcade';ctx.strokeWidth=4;ctx.strokeText('VALMISTAUDU TAISTELUUN!',4,32);ctx.fillStyle=cfg.accent2;ctx.fillText('VALMISTAUDU TAISTELUUN!',4,32);
    ctx.restore();
    // Pouring rain or LIVE REC overlay
    if(!calm&&cfg.rain){ctx.fillStyle='#c5e4ff77';for(let j=0;j<150;j++)ctx.fillRect((j*89+sec*55)%800,(j*67+sec*520)%350,1,8)}
    if(cfg.rec&&(Math.floor(sec*3)%2===0)){
      ctx.fillStyle='#ff2846';ctx.beginPath();ctx.arc(46,66,8,0,Math.PI*2);ctx.fill();
      line('REC  •  LIVE',62,74,24,'#ff4a64');
    }
    // Letterbox bars + progress bar + typewriter dialogue
    ctx.fillStyle='#09091af5';ctx.fillRect(0,0,800,39);ctx.fillRect(0,350,800,100);
    ctx.fillStyle=cfg.accent;ctx.fillRect(0,350,Math.round(800*u),3);
    line(cfg.tag,18,28,25,'#ffcb71');
    line('OHITA  ENTER',780,26,20,'#b1ceef','right');
    line(cfg.name,22,384,23,cfg.accent2);
    line(cfg.line.slice(0,Math.ceil(u*140)),22,423,28,'#fff0c8');
    if(!calm&&sec<.14){ctx.fillStyle=`rgba(255,255,255,${(1-sec/.14)*.75})`;ctx.fillRect(0,0,800,450)}
    requestAnimationFrame(draw);
  }
  c.onclick=end;requestAnimationFrame(draw);return end;
}
