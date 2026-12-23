// Screen-space dimensions follow the fixed 640 x 360 projection.
export const roofs = [
  {l:0,    r:205,  h:62,  wall:'#8d5c46', roof:'#a73832', win:'#ffd978', chimney:44},
  {l:265,  r:415,  h:88,  wall:'#7f4651', roof:'#8f2d32', win:'#ffcf69', chimney:372},
  {l:480,  r:625,  h:70,  wall:'#4f676c', roof:'#9e3a33', win:'#7ef3ff', chimney:524},
  {l:688,  r:842,  h:102, wall:'#96703f', roof:'#a73d31', win:'#ffe07d', chimney:796},
  {l:905,  r:1042, h:82,  wall:'#6c424b', roof:'#872e34', win:'#ffbe66', chimney:942},
  {l:1104, r:1280, h:104, wall:'#4e5874', roof:'#a8363a', win:'#ffe484', chimney:1224}
];
export const ledges = roofs.map(b => [b.l, b.r, b.h]);
export const switches=[139,275,411],order=[1,0,2];
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));

function roof(s,p,emit){
  let x=(p.held>>1&1)-(p.held&1);
  if(x)p.dir=x;
  p.z=110;
  if(p.poison>0)p.poison--;
  if(p.roofAtk>0)p.roofAtk--;
  if(p.attackTTL&&!p.roofAtk){
    p.roofAtk=14;p.roofKick=!!(p.attack&32);p.attackTTL=0;
    emit(s,p.roofKick?'kick':'punch',p,44);
    for(const e of s.roofEnemies||[]){
      if(!e.hp)continue;
      const dx=e.rx-(p.rx??p.x);
      if(Math.abs(dx)<78&&dx*p.dir>-18&&Math.abs(e.y-p.y)<44){
        e.hp=Math.max(0,e.hp-30);e.flash=.14;e.stun=18;e.wind=0;e.atk=0;e.vx=p.dir*5.4;
        p.score+=150;emit(s,'heavy',e,46,p.dir);
        if(!e.hp){e.fall=36;e.vy=5.5;p.score+=350;emit(s,'ko',e,40,p.dir);}
      }
    }
  }
  p.rx=clamp((p.rx??p.x)+x*3.25,16,1262);
  const idx=roofs.findIndex(b=>p.rx>=b.l-6&&p.rx<=b.r+6);
  const here=idx>=0?roofs[idx]:null;
  let grounded=!!(here&&p.y===here.h&&!p.v);
  if(grounded){p.grace=8;p.safeRoof=idx;}
  else if(p.grace>0)p.grace--;
  if(p.jumpTTL&&p.grace){p.jumpTTL=p.grace=0;p.v=8.4;emit(s,'jump',p);grounded=false;}
  if(!grounded){
    const prev=p.y;
    p.v=(p.v||0)-.42;
    p.y+=p.v;
    if(here&&prev>=here.h&&p.y<=here.h&&p.v<0){p.v=0;p.y=here.h;grounded=true;p.safeRoof=idx;emit(s,'land',p);}
  }
  if(p.jumpTTL)p.jumpTTL--;
  if(p.attackTTL)p.attackTTL--;
  if(p.roofAtk>0){p.pose=p.roofKick?'kick':'punch';p.phase=clamp(1-p.roofAtk/14,0,1);}
  else{p.pose=grounded?(x?'walk':'idle'):'jump';p.phase=grounded?(s.tick%22)/22:clamp(.5-p.v/16,0,1);}
  if(p.y<=0&&!grounded){
    const safe=roofs[p.safeRoof||0];
    p.rx=(safe.l+safe.r)/2;p.y=safe.h;p.v=0;p.grace=8;p.inv=.6;emit(s,'dodge',p);
  }
  return p.rx>=1165&&grounded&&p.y===roofs[roofs.length-1].h;
}

function stepRoofEnemies(s,emit){
  const list=s.roofEnemies||[];
  for(const e of list){
    e.flash=Math.max(0,e.flash-1/60);
    if(e.fall>0){
      e.fall--;e.rx+=e.vx;e.vy-=.45;e.y=Math.max(0,e.y+e.vy);e.pose='down';e.phase=clamp(1-e.fall/36,0,1);
      continue;
    }
    if(!e.hp)continue;
    const b=roofs[e.roof];
    if(Math.abs(e.vx)>.15){
      e.rx+=e.vx;e.vx*=.84;
      if(e.rx<b.l-10||e.rx>b.r+10){e.hp=0;e.fall=36;e.vy=3.5;emit(s,'ko',e,40);continue;}
    }else e.vx=0;
    if(e.stun>0){e.stun--;e.pose='hurt';e.phase=clamp(1-e.stun/18,0,1);continue;}
    if(e.cd>0)e.cd--;
    const target=s.players.filter(p=>p.hp).sort((a,c)=>Math.abs((a.rx??a.x)-e.rx)-Math.abs((c.rx??c.x)-e.rx))[0];
    if(e.wind>0){
      e.wind--;e.pose='wind';e.phase=clamp(1-e.wind/24,0,1);
      if(!e.wind){e.atk=14;emit(s,'swing',e,42);}
    }else if(e.atk>0){
      e.atk--;e.pose='punch';e.phase=clamp(1-e.atk/14,0,1);
      e.rx=clamp(e.rx+e.dir*2.5,b.l+14,b.r-14);
      if(e.atk>=5&&e.atk<=11){
        for(const p of s.players){
          if(!p.hp||p.inv)continue;
          const dx=(p.rx??p.x)-e.rx;
          if(Math.abs(dx)<56&&dx*e.dir>-10&&Math.abs(p.y-e.y)<32){
            p.hp=Math.max(10,p.hp-10);p.inv=1.1;p.poison=85;p.v=4.6;
            emit(s,'hurt',p,44,e.dir);
          }
        }
      }
      if(!e.atk)e.cd=46;
    }else if(target){
      const dx=(target.rx??target.x)-e.rx,dist=Math.abs(dx);
      if(dist<195&&Math.abs(target.y-e.y)<60){
        e.dir=Math.sign(dx)||e.dir;
        if(dist<64&&!e.cd){e.wind=24;}
        else{e.rx=clamp(e.rx+e.dir*1.3,b.l+16,b.r-16);e.pose='walk';e.phase=(s.tick%24)/24;}
      }else{
        e.rx+=e.dir*.9;
        if(e.rx<=b.l+22){e.rx=b.l+22;e.dir=1;}
        if(e.rx>=b.r-22){e.rx=b.r-22;e.dir=-1;}
        e.pose='walk';e.phase=(s.tick%24)/24;
      }
    }
  }
  s.roofEnemies=list.filter(e=>e.hp>0||e.fall>0);
  for(const e of s.roofEnemies)e.x=e.rx-(s.roofCam||0);
}

function puzzle(s,p,emit){
  const i=switches.findIndex(x=>Math.abs(p.x-x)<39);
  if(p.use&&i!==-1&&s.lock<3){
    p.use=0;
    if(i===order[s.lock]){s.lock++;emit(s,'collect',p,36);s.error=0}
    else{s.error=65;s.lock=0;emit(s,'alarm',p,40)}
  }
  return s.lock===3&&p.x>=532;
}

function makeCarItems(){
  const ramps=[{at:1320,z:72},{at:2860,z:32},{at:4420,z:108},{at:5950,z:72}];
  const list=[];
  for(const r of ramps){
    list.push({at:r.at,x:r.at,z:r.z,kind:'ramp',done:false});
    list.push({at:r.at+190,x:r.at+190,z:r.z,kind:'block',done:false});
  }
  for(let i=0;i<36;i++){
    const at=620+i*182;
    if(ramps.some(r=>Math.abs(at-r.at)<130||Math.abs(at-(r.at+190))<110))continue;
    const z=[72,26,112,72,112,26,72,112,26,72,26][i%11];
    const kind=i%8===4?'fuel':i%4===2?'block':['mob','skater','guard'][i%3];
    list.push({at,x:at,z,kind,done:false});
  }
  return list.sort((a,b)=>a.at-b.at);
}

function highway(s,emit,spawnBoss){
  const c=s.car;
  if(c.phase==='parked'){
    for(let [i,p] of s.players.entries()){
      if(p.hp&&p.use&&Math.abs(p.x-c.x)<92&&Math.abs(p.z-c.z)<48){
        c.on=true;c.phase='drive';c.driver=i;p.use=0;emit(s,'alarm',p,33);break;
      }
    }
    return false;
  }
  if(c.phase==='failed'){
    if(c.flash)c.flash--;
    const retry=c.retryNow||s.players.some(p=>p.hp&&(p.use||p.jumpTTL||p.attackTTL));
    if(retry){
      routeSetup(s);
      s.car.on=true;s.car.phase='drive';s.car.driver=0;
      for(let p of s.players){p.use=p.jumpTTL=p.attackTTL=0;}
      emit(s,'alarm',s.car,33);
    }
    return false;
  }
  if(c.phase==='crash'){
    c.crashTimer++;
    if(c.flash)c.flash--;
    c.policeGap=Math.min(480,c.policeGap+9);
    if(!c.crashed){
      c.x+=(195-c.x)*.14;
      c.z+=(74-c.z)*.14;
      c.bossCarZ=c.z;
      c.bossCarX=Math.max(c.x+176,c.bossCarX-14.5);
      if(c.bossCarX<=c.x+176){
        c.crashed=true;c.flash=42;c.crashTimer=38;
        const mid={x:c.x+92,z:c.z,y:28,dir:1};
        emit(s,'crash',mid,28,1);
        emit(s,'glass',mid,44,-1);
      }
    }else if(c.crashTimer<96){
      c.x+=(108-c.x)*.09;
      c.bossCarX+=(532-c.bossCarX)*.09;
    }else{
      c.phase='fight';c.on=false;
      s.players.forEach((p,i)=>{
        if(!p.hp)return;
        p.x=185+i*36;p.z=92;p.y=0;p.dir=1;p.inv=1.2;p.move='';p.age=0;p.pose='idle';
      });
      emit(s,'door',{x:180,z:84,y:0,dir:1});
      emit(s,'door',{x:460,z:84,y:0,dir:-1});
      if(spawnBoss)spawnBoss('autoboss',452,92);
    }
    return false;
  }
  if(c.phase!=='drive')return false;
  let p=s.players[c.driver],passenger=s.players[1-c.driver];
  const keys=p.held;
  let v=(keys&2?1:0)-(keys&1?1:0);
  c.speed=clamp(c.speed+(v>0?.098:v<0?-.19:-.036),1.1,c.y>0?7.8:6.8);
  c.z=clamp(c.z+2.45*((keys>>3&1)-(keys>>2&1)),18,120);
  c.x=152+Math.min(c.speed,6.8)*11;
  if(c.horn>0)c.horn--;
  if(!c.horn&&((keys|(passenger?.held||0))&(16|256))){c.horn=90;emit(s,'alarm',c,40);}
  if(c.airMsg>0)c.airMsg--;
  // Car jump physics
  if(c.y>0||c.vy>0){
    c.y+=c.vy;c.vy-=.36;
    if(c.y<=0){c.y=0;c.vy=0;emit(s,'land',c,0);}
  }
  // Police chase behind player
  const chaseSpeed=[3.75,4.3,4.72][s.difficulty];
  c.policeGap=clamp(c.policeGap+(c.speed-chaseSpeed)*.58,0,340);
  c.policeZ+=clamp(c.z-c.policeZ,-1.6,1.6);
  if(c.policeGap<150&&s.tick%85===0)emit(s,'alarm',{x:Math.max(20,c.x-135-c.policeGap),z:c.policeZ,y:20,dir:1});
  c.dist+=c.speed;s.distance+=c.speed;
  for(let i of c.items){
    i.x=i.at-c.dist;
    if(i.done||i.x>c.x+105||i.x<c.x-88)continue;
    if(Math.abs(i.z-c.z)>(i.kind==='ramp'?30:i.kind==='fuel'?28:23))continue;
    if(i.kind==='ramp'){
      if(c.y<=2){
        i.done=true;i.when=s.tick;
        c.vy=9.2;c.y=2;c.speed=Math.min(7.8,c.speed+1.7);
        c.policeGap=Math.min(340,c.policeGap+42);
        c.airMsg=70;p.score+=300;emit(s,'jump',c,24);
      }
      continue;
    }
    if(c.y>24)continue; // Fly safely over obstacles while airborne!
    i.done=true;i.when=s.tick;
    if(i.kind==='block'){
      if(c.horn>66){p.score+=250;emit(s,'shatter',i,29);}
      else{
        c.speed=1.2;c.damage++;c.flash=36;c.policeGap=Math.max(0,c.policeGap-52);
        emit(s,'crash',i,26);
      }
    }else if(i.kind==='fuel'){
      c.damage=Math.max(0,c.damage-2);c.speed=6.8;c.policeGap=Math.min(340,c.policeGap+32);
      emit(s,'collect',i,26);p.score+=150;
    }else{
      c.hits++;s.kills++;p.score+=400;emit(s,'heavy',i,44);p.gauge=Math.min(100,p.gauge+5);
    }
  }
  if(c.flash)c.flash--;
  if(c.policeGap<=26||c.damage>=5){
    c.phase='failed';c.failReason=c.damage>=5?'AUTO HAJOSI!':'POLIISI SAI KIINNI!';
    c.speed=0;c.y=0;c.vy=0;c.flash=55;
    emit(s,'alarm',c,40);emit(s,'lose',p,30);
    return false;
  }
  if(c.dist>=c.length&&c.y<=0){
    c.phase='crash';c.crashTimer=0;c.crashed=false;c.bossCarX=760;c.bossCarZ=c.z;c.items=[];c.speed=0;
    emit(s,'alarm',{x:600,z:c.z,y:25,dir:-1});
  }
  return false;
}

export function routeSetup(s){
  s.lock=s.error=0;s.car=null;s.dogs=[];s.packs=[];s.roofCam=0;s.roofEnemies=[];
  for(let [i,p] of s.players.entries()){
    p.climbed=true;p.v=0;p.grace=8;p.use=0;p.history='';p.chainText='';p.reward=0;p.call=0;p.safeRoof=0;p.poison=0;p.roofAtk=0;
    if(s.room===1){p.rx=72+i*36;p.x=p.rx;p.y=roofs[0].h;p.z=110;}
  }
  if(s.room===1){
    s.roofEnemies=[
      {id:901,kind:'nisti',roof:1,rx:352,x:352,y:roofs[1].h,z:110,dir:-1,hp:55,max:55,pose:'idle',phase:0,wind:0,atk:0,cd:24,stun:0,flash:0,fall:0,vx:0,vy:0},
      {id:902,kind:'nisti',roof:3,rx:775,x:775,y:roofs[3].h,z:110,dir:-1,hp:55,max:55,pose:'idle',phase:0,wind:0,atk:0,cd:24,stun:0,flash:0,fall:0,vx:0,vy:0}
    ];
  }
  if(s.room===4){
    s.car={
      x:248,z:76,y:0,vy:0,on:false,phase:'parked',driver:0,
      dist:0,length:7200,speed:2.4,damage:0,horn:0,hits:0,flash:0,airMsg:0,
      policeGap:245,policeZ:76,bossCarX:780,bossCarZ:76,crashTimer:0,crashed:false,
      failReason:'',retryNow:false,items:makeCarItems()
    };
  }
}

export function route(s,emit,spawnBoss){
  if(s.error)s.error--;
  if(s.room===4)return highway(s,emit,spawnBoss);
  let done=false;
  for(let p of s.players){
    if(!p.hp)continue;
    if(s.room===1?roof(s,p,emit):puzzle(s,p,emit))done=true;
  }
  if(s.room===1){
    const live=s.players.filter(p=>p.hp);
    const lead=live.length?Math.max(...live.map(p=>p.rx??p.x)):0;
    s.roofCam=clamp(lead-220,0,640);
    for(let p of live)p.x=clamp((p.rx??p.x)-s.roofCam,14,622);
    stepRoofEnemies(s,emit);
  }
  return done;
}
