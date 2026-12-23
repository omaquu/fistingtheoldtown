// Browser-safe autopilot. Reads a snapshot only; no cheats, timers or hidden state.
import { create, step } from './sim.mjs';

export function bot(s, index = 0) {
  const p = s.players[index];
  if (!p?.hp || s.end) return 0;
  if(s.room===1){const rx=p.rx??p.x;return 2|(!p.v&&((rx>180&&rx<206)||(rx>390&&rx<416)||(rx>600&&rx<626)||(rx>818&&rx<843)||(rx>1018&&rx<1043))?64:0)}
  if(s.room===3){let x=[275,139,411,570][s.lock];return Math.abs(p.x-x)<12?2048:p.x>x?1:2}
  if(s.room===4&&s.car&&s.car.phase!=='fight'){
    if(s.car.phase==='parked')return p.x<180?2:2048;
    if(s.car.phase==='failed')return 2048;
    if(s.car.phase==='crash')return 0;
    const ramp=s.car.items.find(i=>!i.done&&i.kind==='ramp'&&i.x>s.car.x-10&&i.x<s.car.x+240);
    const tz=ramp?ramp.z:72;
    return 18|(s.car.z<tz-4?8:s.car.z>tz+4?4:0);
  }
  if(p.gauge>=100&&s.enemies.some(e=>e.hp))return 16384;
  if (s.go||s.travel) return 2;
  let target, best = Infinity, crowd = 0;
  for (const e of s.enemies) {
    if (!e.hp) continue;
    const dx = Math.abs(e.x - p.x), dz = Math.abs(e.z - p.z);
    if (dx < 86 && dz < 29) crowd++;
    const cost = dx + dz * 1.65 + (e.pose === 'enter' ? 45 : 0)
      - (e.pose === 'wind' ? 28 : 0) - (e.id % 2 === index && s.players.length > 1 ? 35 : 0);
    if (cost < best) { target = e; best = cost; }
  }
  if (!target) return 0;
  const dx = target.x - p.x, dz = target.z - p.z;
  const x = Math.abs(dx), z = Math.abs(dz);
  const horizontal = dx < 0 ? 1 : 2, vertical = dz < 0 ? 4 : 8;
  const lane = z > 7 ? vertical : 0;
  const close = p.kind === 'stick' ? 68 : 54;
  if (!p.air && !p.dodgeCD && !p.inv) {
    const shot = s.shots.some(q => Math.abs(q.z - p.z) < 17 && Math.abs(q.x - p.x) < 58 && (p.x - q.x) * q.vx > 0);
    const danger = s.enemies.some(e => e.pose === 'wind' && e.phase > .7 && Math.abs(e.z - p.z) < 22 && Math.abs(e.x - p.x) < 93);
    if (shot || danger) return 128 | horizontal;
  }
  if (p.air) return lane | horizontal | 32;
  if (z < 22 && x < 82 && !p.specialCD && (crowd > 1 || target.boss)) return horizontal | 48;
  if (z < 19 && x <= close + 12) return horizontal | lane | (x > close || p.chain === 2 ? 32 : 16);
  if (z < 16 && x > 100 && x < 156 && (target.id + index) % 3 === 0) return 64 | horizontal;
  return lane | (x > close - 9 ? horizontal : 0);
}

function check(ok, label) { if (!ok) throw Error(label); }
function campaign(skins, difficulty, interval = 1) {
  const s = create(skins, difficulty), counts = {}, seen = new Set(), kinds = new Set();
  const stages = [0,0], rooms = Array(s.rooms).fill(0);
  let input, frozen = 0, waves = 0, maxCrowd = 0, maxCombo = 0;
  for (let frame=0; frame<144000 && !s.end; frame++) {
    if (frame % interval === 0) input = s.players.map((_,i)=>bot(s,i));
    const stage = s.stage, r = s.room, w = s.wave;
    if (s.stop) frozen++;
    if (!rooms[r]) waves += s.waves;
    rooms[r]++; stages[stage]++; seen.add(`${r}:${w}`);
    step(s,input);
    const ids = new Set();
    check(s.time === (frame+1)/60 && s.stop>=0 && s.stop<=10,'tick');
    for (const a of [...s.players,...s.enemies]) {
      check(!ids.has(a.id) && a.phase>=0 && a.phase<=1 && a.hp>=0 && a.hp<=a.max &&
        a.x>=0 && a.x<=640 && a.z>=0 && a.z<=130 && a.y>=0 && Math.abs(a.dir)===1,'actor bounds');
      ids.add(a.id); maxCombo = Math.max(a.combo,maxCombo);
    }
    maxCrowd = Math.max(s.enemies.length,maxCrowd);
    for (const q of s.shots) kinds.add(q.kind);
    for (const ev of s.events) {
      check(Number.isFinite(ev.x+ev.z+ev.y) && Math.abs(ev.dir)===1,'event');
      counts[ev.kind] = (counts[ev.kind] || 0)+1;
    }
  }
  const report = {skins,difficulty,interval,end:s.end,room:s.room+1,waves:seen.size,
    seconds:+s.time.toFixed(2), stages:stages.map(t=>Math.round(t/60)), frozenPct:Math.round(frozen*100/s.frame),
    heroes:s.players.map(p=>[p.lives,p.hp,p.score]), maxCrowd,maxCombo,counts};
  console.log(JSON.stringify(report));
  if (s.end === 'win') {
    check(seen.size===waves && rooms.every(Boolean) && s.room===s.rooms-1 && s.wave===s.waves && s.stage===1,'all rooms');
    check(counts.win===1 && counts.boss===3 && counts.clear===s.rooms && counts.door && counts.glass && counts.throw && kinds.size>=2,'campaign coverage');
  }
  check(s.end,'campaign stalled');
  return report;
}
function checks() {
  // Short fixtures isolate timing from the input-only campaign below.
  const arena = (kind, points) => {
    const s = create([kind], 1), p = s.players[0];
    p.x = 280; p.z = 65;
    s.enemies = points.map(([dx,dz],i) => ({...s.enemies[0],id:s.next++, x:p.x+dx,z:p.z+dz,
      pose:'idle',slot:i,stun:60,struck:[]}));
    return s;
  };
  const tick = (s,n,mask=0) => { while (n--) step(s,[mask]); };
  const lanes = arena('stick', [[44,0],[52,10],[-38,0],[30,49],[130,0]]);
  tick(lanes,4,16);
  check(lanes.enemies.every(e=>e.hp===e.max),'no startup damage');
  tick(lanes,1,16);
  check(lanes.enemies.map(e=>e.max-e.hp).join() === '14,14,0,0,0', 'front, lane, reach and multiple contacts');
  check(lanes.players[0].combo===2 && lanes.events.filter(e=>e.kind==='hit').length===2,'two scored contacts');
  tick(lanes,lanes.stop+3,16);
  check(lanes.players[0].combo===2,'no repeated contact');
  const escape = arena('fist',[[140,0]]);
  tick(escape,1,16); tick(escape,1,128); tick(escape,6);
  check(escape.players[0].pose==='punch','active cannot cancel');
  tick(escape,1);
  check(escape.players[0].pose==='dodge','first recovery dodge');
  const chain = arena('fist',[[240,0]]);
  tick(chain,14,16);
  check(chain.players[0].move==='jab','first half recovery');
  tick(chain,1,16);
  check(chain.players[0].move==='cross','held attack at midpoint');
  tick(chain,15,32);
  check(chain.players[0].move==='round','mixed finisher');
  // Verify G -> G -> H triggers PYÖRREISKU (whirlwind) and tracks combo seq
  const ggh = arena('fist',[[48,0]]);
  tick(ggh,1,32); check(ggh.players[0].move==='boot' && ggh.players[0].seq==='G','G first kick');
  tick(ggh,26,0); tick(ggh,1,32); check(ggh.players[0].move==='rightboot' && ggh.players[0].seq==='GG','GG second kick');
  tick(ggh,30,0); tick(ggh,1,256); check(ggh.players[0].move==='whirlwind' && ggh.players[0].lastCombo.includes('PYÖRREISKU'),'GGH whirlwind finisher');
  // Verify car chase police bust -> failed -> retry
  const chase = create(['fist'],1); chase.room=4; chase.enemies=[]; chase.props=[];
  // advance into room 4 cleanly via room setup:
  chase.room=3; chase.route=true; chase.lock=3; chase.players[0].x=540; step(chase,[0]);
  check(chase.room===4 && chase.car && chase.car.items.some(i=>i.kind==='ramp'),'room 4 car & ramps');
  chase.players[0].x=chase.car.x; chase.players[0].z=chase.car.z; step(chase,[2048]);
  check(chase.car.phase==='drive','entered car');
  for(let i=0;i<600&&chase.car.phase==='drive';i++) step(chase,[1]); // hold brake so police catches up
  check(chase.car.phase==='failed','police catches player -> failed');
  step(chase,[2048]); check(chase.car.phase==='drive','retry restarts chase');
  for(const kind of ['fist','stick']) {
    const s = arena(kind, [[48,0],[-41,0]]);
    tick(s,7,48);
    check(s.players[0].move==='smash' && s.players[0].specialCD>0 &&
      s.enemies.every(e=>e.hp<e.max),'two-sided special');
  }
  const jump = arena('stick',[[51,0]]);
  tick(jump,4,96);
  check(jump.players[0].y>0 && jump.enemies[0].hp<jump.enemies[0].max,'air kick contact');
  tick(jump,45);
  check(!jump.players[0].y && !jump.players[0].air,'landing');
  const parry = arena('stick',[[180,0]]);
  parry.shots.push({id:parry.next++,kind:'plate',x:340,z:65,y:42,vx:-4,vz:0,dir:-1,broken:false});
  tick(parry,5,16);
  check(!parry.shots.length && parry.events.some(e=>e.kind==='shatter'),'bat a plate out of the air');
  const exit = create(['fist','stick'],1);
  exit.enemies.length=0; exit.wave=exit.waves;
  tick(exit,25);
  check(exit.go && exit.room===0,'clear waits for movement');
  exit.players[1].x=604;
  for(let n=0;n<250&&!exit.room;n++)step(exit,[0,2]);
  check(exit.room===1 && !exit.go && exit.wave===1 && exit.distance>=639 && exit.route,'second player can advance');
  const survivor = create(['stick','fist'],1);
  Object.assign(survivor.players[0], {lives:1,hp:1});
  for (let i=0; i<900 && survivor.players[0].hp; i++) step(survivor,[0,0]);
  check(!survivor.players[0].lives && !survivor.end && survivor.players[1].hp,'partner survives elimination');
  const snapshot = JSON.stringify(survivor);
  check(bot(survivor,0)===0 && Number.isInteger(bot(survivor,1)) && snapshot===JSON.stringify(survivor),'bot only reads state');
}
function tests() {
  checks();
  const s = create(['stick', 'fist'], 1);
  check(s.players.length === 2 && s.players.every(p => p.lives === 3 && p.hp === p.max && p.hat===(p.kind==='stick')), 'two heroes');
  const start = s.players[0].x;
  step(s, [2, 64 | 32]);
  check(s.time === 1/60 && s.players[0].x > start, 'fixed walk');
  check(s.players[1].y > 0 && s.players[1].pose === 'kick', 'jump + kick');
  check(s.events.some(e => e.kind === 'jump'), 'jump event');
  step(s, [0, 0]);
  check(!s.events.some(e => e.kind === 'jump'), 'events reset');
  const duel = create(['stick'], 1), a = duel.players[0], e = duel.enemies[0];
  check(e && duel.rooms > 1 && duel.title && duel.wave === 1, 'opening wave');
  for (let i=0; i<40; i++) step(duel, [0]);
  Object.assign(e, {x:a.x+47, z:a.z});
  step(duel, [16]);
  check(a.pose === 'punch' && e.hp === e.max, 'startup');
  for (let i=0; i<10 && !duel.stop; i++) step(duel, [0]);
  const hp = e.hp, frozen = a.phase;
  check(hp < e.max && duel.stop >= 3 && duel.stop <= 10, 'first contact');
  step(duel,[32]);
  while (duel.stop) step(duel,[0]);
  check(a.phase === frozen && !duel.events.length, 'freeze without replaying contact');
  const copy = JSON.parse(JSON.stringify(duel));
  for (let i=0; i<12; i++) { step(duel,[0]); step(copy,[0]); }
  check(JSON.stringify(duel) === JSON.stringify(copy), 'JSON replay');
  check(a.pose === 'kick' && e.hp === hp, 'buffered cancel and one hit per swing');
  for (let i=0; i<10 && !duel.stop; i++) step(duel,[0]);
  step(duel,[129]);
  for (let i=0; i<18 && !a.roll; i++) step(duel,[0]);
  check(a.pose === 'dodge' && a.inv > 0 && a.rollX === -1, 'direction buffered through freeze');
  const car = create(['fist'],1), c = car.props[0], f = car.players[0];
  Object.assign(f, {x:c.x-120, z:c.z});
  let alarm = 0, crash = 0, rock = 0;
  for (let i=0; i<180 && c.hp; i++) {
    step(car,[48]);
    alarm += car.events.filter(ev=>ev.kind==='alarm').length;
    crash += car.events.filter(ev=>ev.kind==='crash').length;
    rock = Math.max(rock, Math.abs(c.rock));
  }
  check(alarm === 1 && crash === 1 && rock > 0 && !c.hp, 'spring, alarm, held attacks, break');
  const idle = create(['stick'],1);
  let hats = 0;
  for (let i=0; i<9000 && !idle.end; i++) {
    step(idle,[0]); hats += idle.events.filter(e=>e.kind==='hat').length;
  }
  check(idle.end === 'lose' && !idle.players[0].lives && hats === 0,'three lives, hats, idle loss');
  const seconds = idle.time;
  step(idle, [16]);
  check(!idle.events.length && idle.time===seconds,'terminal step');
  check(create(['stick','fist']).players.map(p=>p.kind).join()==='fist,stick','fixed roles');const normal = campaign(['fist'],1), easy = campaign(['fist'],0);
  const pair = campaign(['fist','stick'],1), hard = campaign(['fist'],2);
  check([normal,easy,pair].every(r=>r.end==='win'),'campaign clear');
  check(normal.seconds>60 && normal.seconds<540,'normal solo pace');
  check(easy.seconds<hard.seconds||hard.end==='lose','difficulty');
  console.log('controls OK');
}

if (typeof process !== 'undefined' && process.versions?.node && process.argv[1] &&
    decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(.:\/)/, '$1') === process.argv[1].replaceAll('\\', '/')) tests();