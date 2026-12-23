// Fixed 60 Hz simulation. All mutable data, including pending presses and hit IDs,
// lives in the snapshot. Coordinates and velocities are pixels and pixels/tick.
import {route,routeSetup} from './routes.mjs';
import {entranceX,gateX,routeOpen,floorHeight} from './street.mjs';
const P = 16, K = 32, J = 64, D = 128, H = 256;
export const combos = {
  F:   {move:'jab',       name:'LYÖNTI'},
  G:   {move:'boot',      name:'POTKU'},
  H:   {move:'hook',      name:'RASKAS'},
  FF:  {move:'cross',     name:'SUORA'},
  FG:  {move:'rightboot', name:'OIKEA POTKU'},
  FH:  {move:'uppercut',  name:'ALAKOUKKU'},
  GG:  {move:'rightboot', name:'TUPLAPOTKU'},
  GF:  {move:'cross',     name:'VASTAISKU'},
  GH:  {move:'sweep',     name:'LAKAISU'},
  HF:  {move:'cross',     name:'SUORA'},
  HG:  {move:'sweep',     name:'LAKAISU'},
  HH:  {move:'uppercut',  name:'VOIMAKOUKKU'},
  GGH: {move:'whirlwind', name:'PYÖRREISKU',      bonus:true},
  GGG: {move:'round',     name:'KIERREPOTKU',     bonus:true},
  GGF: {move:'flip',      name:'VOLTTIPOTKU',     bonus:true},
  FFH: {move:'dive',      name:'PÄÄSYÖKSY',       bonus:true},
  FFG: {move:'round',     name:'TUULIMYLLY',      bonus:true},
  FFF: {move:'uppercut',  name:'TALLINN EXPRESS', bonus:true},
  FGH: {move:'flip',      name:'KATTOMYLLY',      bonus:true},
  FGG: {move:'sweep',     name:'LAKAISU',         bonus:true},
  FGF: {move:'uppercut',  name:'ALAKOUKKU',       bonus:true},
  GFH: {move:'smash',     name:'MURSKEISKU',      bonus:true},
  GFG: {move:'round',     name:'KIERREPOTKU',     bonus:true},
  GFF: {move:'dive',      name:'PUSKURI',         bonus:true},
  GHH: {move:'whirlwind', name:'PYÖRREISKU',      bonus:true},
  GHG: {move:'flip',      name:'VOLTTIPOTKU',     bonus:true},
  GHF: {move:'smash',     name:'MURSKEISKU',      bonus:true},
  HFH: {move:'cyclone',   name:'RAIVOPYÖRRE',     bonus:true},
  HFG: {move:'round',     name:'KIERREPOTKU',     bonus:true},
  HFF: {move:'dive',      name:'PÄÄSYÖKSY',       bonus:true},
  HGH: {move:'whirlwind', name:'PYÖRREISKU',      bonus:true},
  HGG: {move:'flip',      name:'VOLTTIPOTKU',     bonus:true},
  HGF: {move:'uppercut',  name:'ALAKOUKKU',       bonus:true},
  HHH: {move:'smash',     name:'MEGAMURSKA',      bonus:true},
  HHG: {move:'round',     name:'KIERREPOTKU',     bonus:true},
  HHF: {move:'dive',      name:'PÄÄSYÖKSY',       bonus:true}
};
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const X = a => (a >> 1 & 1) - (a & 1);
const Z = a => (a >> 3 & 1) - (a >> 2 & 1);
const abs = Math.abs;
function shift(a, x, z = 0) {
  a.x = clamp(a.x + x, 20, 620);
  a.z = clamp(a.z + z, 0, 130);
}
function emit(s, kind, a, height = 0, dir = a.dir || 1) {
  s.events.push({kind, x:a.x, z:a.z, y:(a.y || 0) + height, dir});
}
function pose(a, name, phase = 0) {
  a.pose = name; a.phase = clamp(phase, 0, 1);
}
function walk(a, dx, dz) {
  shift(a, dx, dz);
  a.stride = (a.stride + Math.hypot(dx, dz) / 47) % 1;
  pose(a, dx || dz ? 'walk' : 'idle', a.stride);
}
function actor(s, kind, max, x, z) {
  return {id:s.next++, kind, x, z, y:0, dir:1, hp:max, max, lives:1, score:0, combo:0,
    hat:false, pose:'idle', phase:0, entry:'side', flash:0, inv:0, stride:0,
    move:'', age:0, struck:[], stun:0, push:0, fall:0, boss:false};
}
function resetHero(p, i) {
  Object.assign(p, {x:106 + i*48, z:69 + i*39, y:0, dir:1, hat:p.kind==='stick', roof:false,baseY:0, flash:0, inv:0,
    move:'', age:0, struck:[], stun:0, push:0, fall:0, combo:0, comboTTL:0,
    chain:0, last:0, link:0, seq:'', lastCombo:'', lastComboTTL:0, air:0, kicked:false, roll:0, dodgeCD:0, specialCD:0,
    held:0, attack:0, attackTTL:0, jumpTTL:0, dodgeTTL:0, aim:0, rollX:0, rollZ:0});
  pose(p,'idle');
}
export function create(skins = ['fist'], difficulty = 1) {
  skins=skins.map((_,i)=>i?'stick':'fist');
  const s = {visited:false,bonus:false,bonusClear:false,loot:[],scroll:0, distance:0, travel:false,time:0, frame:0, tick:0, stop:0, difficulty, next:1, stage:0, room:0, rooms:0,
    title:'', wave:1, waves:0, go:false, end:'', players:[], enemies:[], props:[], shots:[], events:[]};
  s.players = skins.map(kind => {
    const p = actor(s, kind, 120, 0, 0);
    p.lives = 3; p.gauge=35;
    return p;
  });
  s.kills = 0; room(s);
  return s;
}

// A fresh tap wins over the held auto-repeat. The buffers age on game ticks,
// not wall frames, so even a press released within hitstop survives the freeze.
function sample(p, mask) {
  const edge = mask & ~p.held;
  if (edge & 16384) p.call = 12;
  if (p.gauge >= 100 && (mask & (P|H)) === (P|H) && (edge & (P|H))) p.call = 12;
  p.held = mask;
  p.use=(edge&2048)?9:(p.use||0);
  if (edge & (P|K|H)) {
    p.attack = mask & (P|K|H); p.attackTTL = 12; p.aim = X(mask);
  }
  if (edge & J) p.jumpTTL = 9;
  if (edge & D) {
    p.dodgeTTL = 10; p.rollX = X(mask); p.rollZ = Z(mask);
  }
}
// One space-separated encounter per wave. Street: teach the rush, then pincer.
// Kitchen: split lanes to counter plate volleys. Bosses get their own finales.
const street = [
 ['Virun portti','mu hsu grm'], ['Kattoreitti','-'], ['Raatihuoneentori','sgu d'],
 ['Kolmen lyhdyn piha','-'], ['Mersu Madness','-'], ['Satamakuja','rrs hum sghr']
];
const restaurant=[['Kultainen tuoppi','wwu cmws gcr'],['Keittiö','ccw wrcg gwwh'],['Yökerho','srm gsur grhc'],['Suora lähetys','mgr b']];
const campaign=[...street,...restaurant].map(([title,waves])=>({title,waves:waves.split(' ')}));
const cast = {s:'skater',g:'guard',r:'dealer',m:'mob', h:'hockey', c:'chef', w:'waiter', d:'dj', b:'cam', u:'granny', a:'autoboss'};
const health = {skater:108,guard:212,dealer:132,mob:116, hockey:152, waiter:106, chef:166, granny:124, dj:1120, cam:1350, autoboss:860};
function spawn(s) {
  const wave = s.bonus?(s.room%2?'hhm':'mhm'):campaign[s.room].waves[s.wave-1];
  let roster = wave;
  if (s.players.every(p=>p.lives) && s.players.length === 2 && wave.length > 1) roster += s.stage ? 'w' : 'm';
  // The slot determines the approach vector, not the kind of enemy.
  const offset = (s.room*3 + s.wave-1) % 4;
  const entries = ['R','W','L','D','R','L'];
  s.enemies = [...roster].map((letter,i) => {
    const kind = cast[letter], boss = kind === 'dj' || kind === 'cam' || kind === 'autoboss';
    const slot = !s.stage&&!s.bonus&&s.wave===1&&i===2?'A':boss ? 'W' : entries[i < 4 ? (i+offset)%4 : i];
    const x = {A:400,D:entranceX(s,false), W:entranceX(s,true), L:0, R:640}[slot];
    const side = !x || x === 640;
    const scale = [.70,.94,1.18][s.difficulty] * (s.players.filter(p=>p.lives).length > 1 ? (boss ? 1.75 : 1.29) : 1);
    const e = actor(s,kind,Math.round(health[kind]*scale),x,side ? (i>=4 ? 113 : 27+(s.room*21+s.wave*15+i*11)%48) : 0);
    Object.assign(e,{boss, name:boss ? (kind === 'dj' ? 'DJ Kaiku' : kind === 'autoboss' ? 'AUTOBOSSI' : 'Linssi-Lasse') : '',
      originX:x,dir:x>320 ? -1 : 1, entry:side ? 'side' : slot === 'D'||slot==='A' ? 'door' : 'window',
      y:side ? 0 : 55, landing:28 + ((s.room*23+s.wave*33+i*49)%85),
      slot:i, cooldown:i*6, flank:!boss && i%3 === 2 ? 80 : 0,
      turn:0, target:i%s.players.length, rage:false, aimZ:0, guard:0, evade:0, escaped:false, sidestep:0});
    pose(e,'enter');
    return e;
  });

}
function room(s) {
  const r = campaign[s.room];
  s.rooms = campaign.length; s.title = r.title; s.stage = Number(s.room >= street.length);
  if(s.room===5)s.distance=5*1920;s.scroll=0;s.travel=false; s.wave = 1; s.waves = r.waves.length; s.go = false; s.shots = [];
  s.players.forEach((p,i) => { if (p.lives) resetHero(p,i); });
  const layout = s.stage ? [['table',260,32],['chair',181,52],['table',485,90],['chair',564,106]] : [['car',488,33]];
  s.props = layout.map(([kind,x,z]) => ({id:s.next++, kind, x, z:s.stage && s.room%2 ? 130-z : z,
    hp:{car:96,table:55,chair:27}[kind], rock:0, spring:0, flash:0, alarm:false}));
  s.visited=false;s.loot=[];routeSetup(s);s.route=[1,3,4].includes(s.room);if(s.route){s.props=[];s.enemies=[];return}if(!s.stage&&s.room!==2)dress(s,0);else if(s.stage&&s.room%3===2)s.loot.push({x:290,z:68});
  if(s.room===2)s.props=[];if(!s.stage)s.packs.push({x:322,z:100});spawn(s);
}
function entrance(s,e) {
  const side = e.entry === 'side';
  if (!e.age) {
    if (!side) emit(s, e.entry === 'door' ? 'door' : 'glass', e);
    if (e.boss) emit(s,'boss',e);
  }
  const t = ++e.age / (side ? 22 : 32);
  if (side) e.x += e.dir*2.35;
  else {
    e.y = Math.max(0,55*(1-t*t)+56*t*(1-t)); e.z = e.landing*t;
    e.x += e.dir*1.25;
  }
  pose(e,'enter',t);
  if (t >= 1) { e.age = 0; pose(e,'idle'); }
}
function heal(s,p,n) {
  if (!p.hp || p.hp === p.max) return;
  p.hp = Math.min(p.max,p.hp+n);
  emit(s,'heal',p,72);
}
function scenery(s,p,q,damage) {
  if (q.kind === 'car' && !q.alarm) { q.alarm = true; emit(s,'alarm',q,38,p.dir); }
  let before=q.hp;q.hp = Math.max(0,q.hp-damage);
  if(q.kind==='car'&&before>48&&q.hp<=48)emit(s,'glass',q,53,p.dir);
  if(q.kind==='car'&&!q.hp)emit(s,'glass',q,49,p.dir);
  q.flash = .1; q.spring += p.dir*(q.kind === 'car' ? .019 : .046);
  s.stop = Math.max(s.stop, q.hp ? 3 : 6);
  emit(s, q.hp ? 'hit' : q.kind === 'car' ? 'crash' : 'shatter', q, 29, p.dir);
  if (!q.hp) { p.score += 150; heal(s,p,q.kind === 'car' ? 18 : 8); }
}
function spring(q) {
  q.flash = Math.max(0,q.flash-1/60);
  q.spring = (q.spring-q.rock*.102)*.89;
  q.rock += q.spring;
  if (abs(q.rock)+abs(q.spring) < .0001) q.rock = q.spring = 0;
}
// [pose, startup, active, recovery, damage, reach, half lane, impulse]
const moves = {
  flip:['kick',5,18,19,33,78,33,7],
  dive:['punch',7,19,24,39,59,25,8],
  rightboot:['kick',8,7,19,27,79,24,5.1],
  left:['punch',3,5,12,15,62,24,1.3],
  mallet: ['punch',11,7,25,61,92,32,8.5],
  whirlwind: ['punch',6,42,19,37,106,44,4.6],
  jab:      ['punch', 4, 4,12, 12,55,22,1.3],
  cross:    ['punch', 5, 4,13, 16,60,23,1.5],
  hook:     ['punch', 6, 5,19, 25,64,26,5.4],
  uppercut: ['punch', 6, 5,17, 29,61,23,6.8],
  boot:     ['kick',  7, 6,17, 19,73,23,2.7],
  sweep:    ['kick',  6, 6,16, 21,71,30,3.8],
  round:    ['kick',  8, 6,21, 32,81,29,8.2],
  cyclone:  ['punch', 6,10,26, 38,86,37,8.5],
  smash:    ['punch', 5, 9,24, 46,81,35,9.5],
  flying:   ['kick',  3,24,11, 30,72,26,6.5]
};
function start(s,p,button,dir) {
  if (dir) p.dir = dir;
  if (p.hammer > 0 && (button & (P|H))) {
    const spin = (button === (P|K) || (p.seq === 'GG' && (button & H))) && !p.specialCD;
    p.move = spin ? 'whirlwind' : 'mallet'; p.hammer--; p.chain = 0; p.seq = '';
    if (spin) { p.inv = Math.max(p.inv, .81); p.specialCD = 146; p.lastCombo = 'G·G·H  PYÖRREISKU!'; p.lastComboTTL = 55; }
  } else if (button === (P|K) && !p.specialCD) {
    p.move = p.kind === 'stick' ? 'cyclone' : 'smash';
    p.specialCD = 135; p.inv = Math.max(p.inv,.27); p.chain = 0; p.seq = '';
  } else {
    const key = (button & H) ? 'H' : (button & K) ? 'G' : 'F';
    const nextSeq = ((p.link ? p.seq || '' : '') + key).slice(-3);
    const entry = combos[nextSeq] || combos[key];
    p.move = entry.move;
    if (p.move === 'whirlwind') p.inv = Math.max(p.inv, .45);
    if (p.move === 'flip') p.inv = Math.max(p.inv, .31);
    p.bonusHit = !!entry.bonus;
    p.chainText = entry.bonus ? entry.name : '';
    if (nextSeq.length >= 3) {
      p.lastCombo = nextSeq.split('').join('·') + '  ' + entry.name + '!';
      p.lastComboTTL = 58;
      p.seq = ''; p.chain = 0;
    } else {
      p.seq = nextSeq;
      p.chain = nextSeq.length;
    }
    p.last = button & (P|K|H);
  }
  p.link = 64; p.attackTTL = 0; p.age = 0; p.struck = [];
  emit(s, moves[p.move][0] === 'kick' ? 'kick' : p.kind === 'stick' ? 'swing' : 'punch',p,46);
}
function impact(s,p,e,damage,impulse,dir,spuke=false) {
  if(!spuke){p.gauge=Math.min(100,p.gauge+6);if(p.bonusHit){p.bonusHit=false;p.reward=75;p.label=p.chainText;p.score+=500;p.gauge=Math.min(100,p.gauge+19);damage+=29;emit(s,'collect',e,50)}}
  const heavy = impulse >= 5;
  e.hp = Math.max(0,e.hp-damage); e.flash = .1;
  p.combo++; p.comboTTL = 90;
  p.score += 10*Math.min(p.combo,10);
  emit(s,heavy ? 'heavy' : 'hit',e,54,dir);
  s.stop = Math.max(s.stop, !e.hp ? 9 : heavy ? 7 : 4);
  if (!e.hp) {
    p.score += e.boss ? 2500 : 200;
    e.move = ''; e.push = dir*7; e.fall = 32;
    pose(e,'down'); emit(s,'ko',e,44,dir);
    s.kills++;
    if (e.boss || s.kills % 5 === 0) heal(s,p,e.boss ? 32 : 6);
    return;
  }
  // Once, at half health, skaters break through the line and servers slip to
  // the other lane. A readable dodge, not a random chance to ignore a hit.
  if (!e.escaped && e.hp<=e.max*.5 && (e.kind==='hockey' || e.kind==='waiter')) {
    e.escaped = true; e.evade = 17; e.sidestep = e.z<65 ? 1 : -1;
    e.dir = -dir; e.inv = 14/60; e.push = e.stun = 0; e.move = '';
    pose(e,'dodge'); emit(s,'dodge',e); return;
  }
  // Bosses keep their committed tells; stagger them between attacks with a heavy.
  if (e.boss && (e.move || !heavy || e.guard)) return;
  if (e.boss) e.guard = 85;
  e.push = dir*impulse*(e.boss ? .48 : 1);
  e.move = ''; e.evade = 0; e.stun = e.boss ? 12 : heavy ? 22 : 14;
  pose(e,'hurt');
}
function strike(s,p) {
  const [,,,,power,reach,width,impulse] = moves[p.move];
  const special = p.move === 'cyclone' || p.move === 'smash'||p.move==='whirlwind'||p.move==='flip';
  const range = reach + (p.kind === 'stick' && ['jab','hook','cyclone'].includes(p.move) ? 16 : 0);
  const damage = power + (p.kind === 'fist' && !special ? 2 : 0);
  function inside(a, radius=0) {
    const x = (a.x-p.x)*p.dir;
    if (x > range+radius || x < -(special ? range : 14)-radius || abs(a.z-p.z)>width || p.struck.includes(a.id)) return false;
    p.struck.push(a.id); return true;
  }
  for (const e of s.enemies) {
    if (!e.hp || e.inv || e.pose === 'enter' || !inside(e)) continue;
    impact(s,p,e,damage,impulse,special ? Math.sign(e.x-p.x)||p.dir : p.dir);
  }
  for (const q of s.props) {
    if (q.hp && p.y < 38 && inside(q,{car:82,barrel:16,crate:20,table:45,chair:19}[q.kind])) scenery(s,p,q,damage);
  }
  for (const q of s.shots) {
    if (!q.broken && inside(q)) { q.broken = true; emit(s,'shatter',q,0,p.dir); p.score += 50; }
  }
}
function platform(s,p){return s.props.find(q=>floorHeight(q)&&abs(q.x-(q.kind==='car'?7:0)-p.x)<=(q.kind==='car'?47:20)&&abs(q.z-p.z)<=(q.kind==='car'?21:15))}
function hero(s,p) {
  if (!p.hp) return;
  if(p.reward)p.reward--;
  if(p.lastComboTTL)p.lastComboTTL--;
  if (p.dodgeCD) p.dodgeCD--;
  if (p.specialCD) p.specialCD--;
  if (p.link && !--p.link) { p.chain = 0; p.seq = ''; }
  if (p.comboTTL && !--p.comboTTL) p.combo = 0;
  if (p.stun) return;
  const x = X(p.held), z = Z(p.held), scale = x && z ? Math.SQRT1_2 : 1;
  const button = p.attackTTL ? p.attack : p.held & (P|K|H);
  if(button===48&&!p.specialCD&&p.age<=5&&(p.move==='mallet'||(p.hammer>0&&['boot','round','sweep'].includes(p.move)))){
    if(p.move==='mallet')p.hammer++;
    start(s,p,48,x);
  }
  const before = moves[p.move];
  const endActive = before ? before[1]+before[2] : 0;
  const canLink = !before || p.age >= endActive+Math.floor(before[3]/2);
  if (!p.air && !p.roll && p.dodgeTTL && !p.dodgeCD && p.age >= endActive) {
    p.move = ''; p.roll = 17; p.dodgeCD = 41; p.dodgeTTL = p.attackTTL = p.jumpTTL = 0;
    if (!p.rollX && !p.rollZ) p.rollX = -p.dir;
    p.inv = Math.max(p.inv,14/60); emit(s,'dodge',p);
  }
  if (p.roll) {
    const v = (p.rollX && p.rollZ ? Math.SQRT1_2 : 1) * (2+p.roll*.36);
    shift(p,p.rollX*v,p.rollZ*v*.74);
    pose(p,'dodge',1- --p.roll/17); return;
  }
  if (p.jumpTTL && !p.air && canLink) {
    p.baseY=p.y;p.roof=false;
    p.air = 38; p.kicked = false; p.jumpTTL = 0; p.move = ''; p.age = 0;
    emit(s,'jump',p);
  }
  if (p.air) {
    if (x && !p.kicked) p.dir = x;
    if ((button & K) && !p.kicked && p.air > 4) {
      p.kicked = true; p.attackTTL = 0; p.move = 'flying'; p.struck = []; p.age = 0;
      emit(s,'kick',p,40);
    }
    const t = 1 - --p.air / 38;
    const prior=p.y;p.y = p.baseY*(1-t)+312*t*(1-t);
    shift(p,x*scale*3.25,z*scale*2.15);
    const support=platform(s,p),level=support?floorHeight(support):0;if(level&&prior>=level&&p.y<=level){p.air=0;p.roof=true;p.y=level;}if(!p.air)emit(s,'land',p);
    if (p.kicked && ++p.age > moves.flying[1] && p.age <= moves.flying[1]+moves.flying[2]) strike(s,p);
    pose(p,p.kicked ? 'kick' : 'jump',p.kicked ? Math.min(.95,p.age/28) : t);
    if (!p.air) { p.move = ''; p.age = 0; }
    return;
  }
  if (button && canLink) start(s,p,button,(p.attackTTL && p.aim) || x);
  if (!p.move) {
    if (x) p.dir = x;
    walk(p,x*scale*3.1,z*scale*2.15); return;
  }
  const [name,wind,active,recover] = moves[p.move];
  const total = wind+active+recover;
  pose(p,name,++p.age/total);
  if (p.age <= wind) shift(p,p.dir*(p.move === 'smash' ? 4 : 1),z*.7);
  else if (p.age <= wind+active) {
    if(p.move==='dive')shift(p,p.dir*5.2,z*.85);if(p.move==='flip')shift(p,-p.dir*2.35,z*.4);
    if(p.move==='whirlwind'){shift(p,x*1.35,z*.86);if((p.age-wind-1)%14===0){p.struck=[];emit(s,'whirlwind',p,0)}}
    if(p.age===wind+1&&['round','uppercut','mallet','cross','flip','dive','rightboot','left'].includes(p.move))emit(s,p.move,p,0);
    strike(s,p);
  }
  else shift(p,x*.68,z*.9);
  if (p.age >= total) { p.move = ''; p.age = 0; }
}
function tickActor(a) {
  a.flash = Math.max(0,a.flash-1/60); a.inv = Math.max(0,a.inv-1/60);
  if (a.push) { shift(a,a.push); a.push *= .87; if (abs(a.push)<.1) a.push = 0; }
  if (a.stun) pose(a,'hurt',1- --a.stun/22);
  if (a.fall) pose(a,'down',1- --a.fall/32);
}
// [telegraph, active, recovery, damage, reach, half lane, forward speed]
const threats = {
  jab:    [24, 5,22, 8, 56,17,1.3],
  boot:   [28, 7,26,10, 64,18,1.5],
  check:  [33,18,34,13, 46,20,5.8],
  slash:  [25, 9,30,12, 72,22,1.1],
  handbag:[21, 7,24,13, 74,22,1.9],
  crowbar:[24, 8,26,16, 86,25,2.4],
  plate:  [36, 1,29, 9,  0, 0,0],
  mix:    [39, 1,32,12,  0, 0,0],
  bass:   [33, 9,42,16,101,36,0],
  rush:   [32,24,34,15, 58,21,6.8],
  flash:  [28, 6,36,17, 91,28,2.2],
  shutter:[38,19,38,12,  0, 0,0]
};
function damage(s,p,power,dir) {
  if (!p.hp || p.inv) return;
  if (p.hat) { emit(s,'hat',p,87,dir); p.hat = false; }
  emit(s,'hurt',p,47,dir);
  p.hp = Math.max(0,p.hp-Math.round(power*[.72,1,1.22][s.difficulty]));
  p.move = ''; p.age = p.combo = p.chain = p.air = p.roll = p.y = 0; p.seq = '';
  p.jumpTTL = p.attackTTL = p.dodgeTTL = 0;
  p.push = dir*(power>=13 ? 6 : 3.8); p.flash = .13; p.inv = .9;
  p.stun = 17; pose(p,'hurt'); s.stop = Math.max(s.stop,5);
  if (!p.hp) {
    p.lives--; p.stun = 0; p.fall = 32; pose(p,'down');
    s.stop = Math.max(s.stop,10); emit(s,'ko',p,35,dir);
  }
}
function throwShot(s,e,kind,drift) {
  const speed = (kind === 'plate' ? 3.6 : 4.3) + .25*s.difficulty;
  s.shots.push({id:s.next++, x:e.x+e.dir*19, z:e.z, y:42, kind,
    vx:e.dir*speed, vz:drift, dir:e.dir, broken:false});
}
function volley(s,e,frame) {
  const drift = clamp((e.aimZ-e.z)*4/Math.max(72,e.range),-1.6,1.6);
  if (e.move === 'plate') throwShot(s,e,e.kind==='dealer'?'card':'plate',drift);
  if (e.move === 'mix') {
    for (const spread of e.rage ? [-1.6,-.8,0,.8,1.6] : [-1,0,1]) throwShot(s,e,'disc',drift+spread);
  }
  if (e.move === 'shutter') throwShot(s,e,'disc',drift+(frame===0 ? 0 : frame===9 ? .6 : -.6));
  emit(s,'throw',e,42);
}
function shots(s) {
  s.shots = s.shots.filter(q => {
    if (q.broken) return false;
    q.x += q.vx; q.z += q.vz;
    if (q.x<0 || q.x>640 || q.z<0 || q.z>130) return false;
    for (const p of s.players) {
      if (!p.hp || p.inv || p.y>q.y+4 || abs(p.x-q.x)>20 || abs(p.z-q.z)>14) continue;
      damage(s,p,q.kind==='plate'?9:12,q.dir); emit(s,'shatter',q); return false;
    }
    return true;
  });
}
function windTime(s,e) { return threats[e.move][0] + (1-s.difficulty)*4 - (e.rage ? 4 : 0); }
function committed(s,e) {
  const m = e.move, wind = windTime(s,e);
  const [,active,recovery,power,reach,lane,speed] = threats[m];
  if (++e.age<=wind) { pose(e,'wind',e.age/wind); return; }
  const f = e.age-wind-1;
  pose(e,['boot','check','rush','bass'].includes(m) ? 'kick' : 'punch',(f+1)/(active+recovery));
  if (f<active) {
    if (!reach) {
      if (f%9 === 0) volley(s,e,f);
    } else {
      if (!f) emit(s,m==='check'||m==='slash'||m==='handbag'||m==='crowbar' ? 'swing' : e.pose,e,48);
      shift(e,speed*e.dir);
      for (const p of s.players) {
        const x = e.dir*(p.x-e.x);
        if (!p.hp || p.inv || p.y>43 || x>reach || x<(m==='bass' ? -reach : -12) || abs(p.z-e.z)>lane || e.struck.includes(p.id)) continue;
        e.struck.push(p.id);
        damage(s,p,power,Math.sign(p.x-e.x)||e.dir);
      }
    }
  }
  if (f+1>=active+recovery) {
    e.move = ''; e.age = 0;
    e.cooldown = e.boss ? (e.rage?6:14) : 25+(e.id*13+e.turn*7)%29;
    if (m==='check' || m==='rush') e.flank = 19;
  }
}
function choose(e,x,z) {
  if (e.boss) {
    if (e.kind === 'dj') {
      if (e.turn%3===0 || x>200) return 'mix';
      if (e.rage && e.turn%3===2 && z<18) return 'rush';
      if (x<96 && z<34) return 'bass';
      if (z<18) return 'rush';
    } else if (e.kind === 'autoboss') {
      if (e.turn%3===0 && x>95 && z<20) return 'rush';
      if (x<92 && z<26) return e.turn%2===0 ? 'crowbar' : 'bass';
      if (e.rage && x<160 && z<18) return 'rush';
    } else {
      if (e.turn%3===1 || x>206) return 'shutter';
      if (e.turn%3===0 && z<17) return 'rush';
      if (x<88 && z<25) return 'flash';
    }
  } else {
    if(e.kind==='granny'&&x<76&&z<20)return 'handbag';
    if(e.kind==='dealer'&&x>76&&x<420)return 'plate';
    if(e.kind==='skater'&&x<152&&z<17)return 'check';
    if(e.kind==='guard'&&x<81&&z<26)return 'bass';
    if ((e.kind==='waiter'||e.kind==='chef') && x>94 && x<340 && z<48) return 'plate';
    if (e.kind==='hockey' && x<143 && z<16) return 'check';
    if (e.kind==='chef' && x<71 && z<19) return 'slash';
    if (x<55 && z<15) return (e.turn+e.id)%3===0 ? 'boot' : 'jab';
  }
  return '';
}
function pursue(s,e) {
  if (!e.hp || e.pose==='enter' || e.stun) return;
  if (e.evade) {
    const skater = e.kind==='hockey';
    shift(e,skater ? e.dir*6.2 : -e.dir*3.4,e.sidestep*(skater ? 1.2 : 2.8));
    pose(e,'dodge',1- --e.evade/17); return;
  }
  if (e.guard) e.guard--;
  if (e.move) { committed(s,e); return; }
  if (e.cooldown) e.cooldown--;
  if (e.boss && e.hp<=e.max/2) e.rage = true;
  // Prefer one opponent, but reacquire a closer target at a limited rate.
  let p = s.players[e.target];
  if (s.players.length===2 && (!p.hp || (s.tick+e.id)%23===0)) {
    const other = s.players[1-e.target];
    if (other.hp && (!p.hp || abs(p.x-e.x)>abs(other.x-e.x)+125)) {
      e.target = 1-e.target; p = other;
    }
  }
  if (!p.hp) { pose(e,'idle'); return; }
  const dx = p.x-e.x, dz = p.z-e.z, x = abs(dx), z = abs(dz);
  e.dir = Math.sign(dx)||e.dir;
  const next = !e.cooldown && choose(e,x,z);
  const limit = s.players.filter(p=>p.hp).length + (s.difficulty ? 1 : 0);
  const busy = s.enemies.filter(a=>a.move && a.age<=windTime(s,a)+threats[a.move][1]).length;
  if (next && busy<limit) {
    e.move = next; e.age = 0; e.aimZ = p.z; e.range = x; e.struck = []; e.turn++;
    e.flank = 0; committed(s,e); return;
  }
  let tx = p.x-e.dir*(e.kind==='chef' ? 56 : 42), tz = p.z;
  if (e.flank) {
    e.flank--;
    tx = clamp(p.x+(e.slot%2 ? -84 : 84),30,610); tz = p.z>65 ? p.z-40 : p.z+40;
  } else if (e.cooldown>12 || busy>=limit) {
    tx = clamp(p.x-e.dir*(98+e.slot*10),30,610);
    tz = clamp(p.z+(e.id%2 ? 35 : -35),0,130);
  }
  // Spread followers without blocking the leading attacker's line.
  for (const a of s.enemies) {
    if (a===e || !a.hp || a.pose==='enter' || abs(a.x-e.x)>35 || abs(a.z-e.z)>18 || a.slot>e.slot) continue;
    tz += (e.z>a.z ? 1 : -1)*19;
  }
  const vx = tx-e.x, vz = clamp(tz,0,130)-e.z;
  const speed = ({guard:1.2,skater:2.6,dealer:1.85,mob:1.55,hockey:1.8,chef:1.34,waiter:1.72,granny:1.78,dj:1.95,cam:2.2,autoboss:2.05}[e.kind] + .10*(s.difficulty-1))*(e.rage ? 1.18 : 1);
  const k = Math.min(1,speed/Math.max(.01,Math.hypot(vx,vz*1.35)));
  walk(e,vx*k,vz*k);
}
// Camera scrolls across a connected street. Until this patrol falls, keep
// its last fighters on screen. Positions and particles are camera-local.
function dress(s,x){
  const prop=(kind,dx,z)=>s.props.push({id:s.next++,kind,x:x+dx,z,hp:kind==='barrel'?29:46,rock:0,flash:0,spring:0});
  prop('crate',242,17);prop('barrel',562,105);
  if(s.wave===1||s.room%3===1)s.loot.push({x:x+183,z:78});
}
function interact(s){for(let p of s.players){if(!p.use||!p.hp||p.air||p.stun)continue;
 if(s.bonus&&s.bonusClear){
  const b=s.back;Object.assign(s,b);delete s.back;s.bonus=false;s.visited=true;s.bonusClear=false;s.shots=[];s.enemies=[];
  s.players.forEach((a,i)=>{if(!a.lives)return;resetHero(a,i);Object.assign(a,{x:clamp(gateX(s)+i*46,29,610),z:33,inv:1.6,hat:b.hats[i]})});delete s.hats;emit(s,'door',p);return true;
 }
 if(routeOpen(s)&&abs(p.x-gateX(s))<=54&&p.z<38){
  s.back={props:s.props,scroll:s.scroll,loot:s.loot,title:s.title,travel:true,hats:s.players.map(a=>a.hat)};s.title=['Salapiha','Kellarin kehä','Kultakuja'][s.room%3];s.scroll=0;s.bonus=true;s.travel=false;s.loot=[{x:212,z:78}];s.props=[];s.shots=[];
  s.players.forEach((a,i)=>{if(a.lives){resetHero(a,i);a.hat=s.back.hats[i];a.inv=1}});spawn(s);emit(s,'door',p);return true;
 }
 const j=s.loot.findIndex(q=>abs(q.x-p.x)<49&&abs(q.z-p.z)<=32);if(j>=0){s.loot.splice(j,1);p.hammer=8;p.use=0;emit(s,'collect',p,40)}
 }return false}
function travel(s){
  const live=s.players.filter(p=>p.hp);if(!live.length)return;
  const leader=live.reduce((a,b)=>a.x>b.x?a:b), advance=X(leader.held)>0;
  const limit=s.travel?640:s.go?(s.room===2?0:640):(s.room===2?(s.wave===1?165:0):s.room===9?0:165);
  let dx=advance?Math.min(limit-s.scroll,Math.max(0,leader.x-348),leader.roll?9:3.25):0;
  if(!s.travel&&!s.go&&s.enemies.some(e=>e.pose==='enter'))dx=0;
  if(dx>0){s.scroll+=dx;s.distance+=dx;
    for(const a of [...s.players,...s.enemies])a.x=Math.max(20,a.x-dx);
    for(const a of [...s.props,...s.shots,...s.events,...s.loot,...s.dogs,...s.packs])a.x-=dx;
  }
  if(s.travel&&s.scroll>=639.99){s.travel=false;s.wave++;s.scroll=0;
    s.props=s.props.filter(q=>q.x>0);
    s.loot=s.loot.filter(q=>q.x>0);if(!s.stage&&s.room!==2){dress(s,0);s.packs=[{x:313,z:s.wave===2?54:114}]}spawn(s);
  }
}
function progress(s) {
  if (!s.players.some(p=>p.lives)) {
    s.end = 'lose'; emit(s,'lose',s.players[0]); return;
  }
  if(s.bonus){s.enemies=s.enemies.filter(e=>e.hp||e.fall);if(!s.enemies.length&&!s.bonusClear){s.bonusClear=true;s.shots=[];for(let p of s.players)if(p.lives){p.score+=2500;heal(s,p,52);p.hammer=Math.max(8,p.hammer||0);emit(s,'collect',p,45)}}return}
  travel(s);if(s.travel)return;
  if (s.go) {
    if(!s.stage&&s.room<street.length-1&&s.room!==2){
      if(s.scroll>=639.99){s.room++;room(s)}
    }else if (s.players.some(p=>p.hp && p.x>=598 && X(p.held)>0)) {s.room++;room(s)}
    return;
  }
  s.enemies = s.enemies.filter(e=>e.hp || e.fall);
  if (s.enemies.some(e=>e.hp)) return;
  s.shots = [];
  if (s.enemies.length) return;
  for (const p of s.players) heal(s,p,[10,6,4][s.difficulty]);
  if (s.wave<s.waves) {
    s.travel=true;
    const layout=s.stage?[['table',485,27],['chair',570,38],['table',85,94]]:[['car',488,33]];
    if(s.room!==2)for (let [kind,x,z] of layout)s.props.push({id:s.next++,kind,x:x+640-s.scroll,z,hp:{car:96,table:55,chair:27}[kind],rock:0,spring:0,flash:0,alarm:false});
    return;
  }
  const leader = s.players.find(p=>p.hp) || s.players[0];
  emit(s,'clear',leader);
  for (const p of s.players) heal(s,p,[26,16,12][s.difficulty]);
  if (s.room===s.rooms-1) { s.end = 'win'; emit(s,'win',leader); }
  else s.go = true;
}
function dogs(s){
 for(let [i,p] of s.players.entries()){
  if(!p.hp)continue;
  if(!s.bonus)for(let q of s.packs)if(!q.used&&p.hp<p.max&&Math.abs(p.x-q.x)<25&&Math.abs(p.z-q.z)<20&&p.y<20){q.used=true;heal(s,p,25)}
  if(p.call>0){p.call--;if(p.gauge>=100&&!s.dogs.some(d=>d.owner===i)&&s.enemies.some(e=>e.hp)){p.gauge=0;p.call=0;const dog={owner:i,x:p.x,z:p.z,y:0,dir:p.dir,age:0,hits:0,target:0,wait:0};s.dogs.push(dog);emit(s,'bark',dog,34)}}
 }
 for(let d of s.dogs){d.age++;if(d.wait){d.wait--;d.y=14*Math.sin(Math.PI*d.wait/16);continue}
 const target=s.enemies.filter(e=>e.hp&&e.pose!=='enter').sort((a,b)=>(a.id===d.target?600:0)+abs(a.x-d.x)-(b.id===d.target?600:0)-abs(b.x-d.x))[0];if(!target){if(d.age>45)d.age=240;continue}
 let dx=target.x-d.x,dz=target.z-d.z;d.dir=Math.sign(dx)||d.dir;d.x+=clamp(dx,-10,10);d.z+=clamp(dz,-5,5);d.y=abs(dx)<72?15:Math.abs(Math.sin(d.age*.34))*5;
 if(abs(dx)<30&&abs(dz)<20){d.wait=16;d.hits++;d.target=target.id;emit(s,'bark',d,34);impact(s,s.players[d.owner],target,target.boss?55:82,6,d.dir,true)}
 }
 s.dogs=s.dogs.filter(d=>d.age<240&&(d.hits<5||d.wait));
}
export function step(s, inputs = []) {
  s.events = [];
  if (s.end) return;
  s.time = ++s.frame / 60;
  s.players.forEach((p,i) => sample(p, inputs[i] | 0));
  if (s.stop) { s.stop--; return; }
  s.tick++;
  if(s.route){
    if(s.room===4&&s.car?.phase==='fight'){
      dogs(s);for(let p of s.players)p.use=0;
      for(const e of s.enemies){tickActor(e);if(e.pose==='enter')entrance(s,e)}
      for(const p of s.players){
        tickActor(p);
        if(!p.hp&&p.lives&&!p.fall){resetHero(p,s.players.indexOf(p));p.x=195+s.players.indexOf(p)*36;p.z=88;p.hp=p.max;p.inv=2;emit(s,'heal',p,62)}
        hero(s,p);
        if(p.attackTTL)p.attackTTL--;if(p.dodgeTTL)p.dodgeTTL--;if(p.jumpTTL)p.jumpTTL--;
      }
      for(const e of s.enemies)pursue(s,e);
      shots(s);
      if(!s.players.some(p=>p.lives)){s.end='lose';emit(s,'lose',s.players[0]);return}
      s.enemies=s.enemies.filter(e=>e.hp||e.fall);
      if(!s.enemies.length){emit(s,'clear',s.players[0]);for(let p of s.players)if(p.hp){p.score+=1500;heal(s,p,28);p.gauge=Math.min(100,p.gauge+25)}s.room++;room(s)}
      return
    }
    if(s.room!==1&&!(s.car?.phase==='drive'||s.car?.phase==='crash'||s.car?.phase==='exit'||s.car?.phase==='failed'))for(let p of s.players)if(p.hp){let x=X(p.held),z=Z(p.held);if(x)p.dir=x;walk(p,x*3.1,z*2.15)}
    const done=route(s,emit,(kind,x,z)=>{
      const scale=[.70,.94,1.18][s.difficulty]*(s.players.filter(p=>p.lives).length>1?1.75:1);
      const e=actor(s,kind,Math.round(health[kind]*scale),x,z);
      Object.assign(e,{boss:true,name:'AUTOBOSSI',originX:x,dir:-1,entry:'side',y:0,landing:z,slot:0,cooldown:18,flank:0,turn:0,target:0,rage:false,aimZ:0,guard:0,evade:0,escaped:false,sidestep:0});
      pose(e,'idle');emit(s,'boss',e);s.enemies.push(e);
    });for(let p of s.players)p.use=0;
    if(done){emit(s,'clear',s.players[0]);for(let p of s.players)if(p.hp){p.score+=750;p.gauge=Math.min(100,p.gauge+20)}s.room++;room(s)}return
  }
  dogs(s);const used=interact(s);for(let p of s.players)p.use=used?0:Math.max(0,p.use-1);if(used)return;
  for (const q of s.props) spring(q);
  for (const e of s.enemies) {
    tickActor(e);
    if (e.pose === 'enter') entrance(s,e);
  }
  for (const p of s.players) {
    tickActor(p);
    if (!p.hp && p.lives && !p.fall) {
      resetHero(p,s.players.indexOf(p)); p.hp = p.max; p.inv = 2;
      emit(s,'heal',p,62);
    }
    hero(s,p);
    if(!p.air&&p.y>0){const q=platform(s,p);if(!q)p.roof=false;else if(p.roof)p.y=floorHeight(q);if(!p.roof)p.y=Math.max(0,p.y-4.5)}
    if (p.attackTTL) p.attackTTL--;
    if (p.dodgeTTL) p.dodgeTTL--;
    if (p.jumpTTL) p.jumpTTL--;
  }
  for (const e of s.enemies) pursue(s,e);
  shots(s);
  s.props = s.props.filter(q=>q.hp||q.kind==='car');
  progress(s);
}