// Pottukoira — Old Town after midnight. Original tracker score, no sample downloads.
// One character per 16th. c..b = C4..B4, capitals one octave up;
// h = Bb, i = C#, j = F#, k = G#, l = Eb. '-' ties, '.' leaves a gap.
const tunes = {
  chase:{ // Kuuraketju
    bpm:144,swing:.08,lead:'pulse',rain:true,chords:'Bm A G F#m Bm D Em F#m G D A Bm Em D F#m F#m',
    melody:['b--j D-b. .j-a b-D.', 'C--a e-a. .E-- C-a.', 'g.b. D..b .a-g d---','j--- .a-j .i-e j-a.',
    'b--j D-b. J-D. b-a.', 'd.j. a--D .J-E D--a','e-g. b-E. G-E. D-b.', 'a-j. i-e. j--- .b-a',
    'g-b. D-G. --J. D--b','a-d. j-a. .D-- j-a.', 'E--C a-e. C--a .g-e','j--b --.D J--- ..Db',
    'E--. G-E. -D-b g--e','D--a j-a. d--j a-D.', 'i-j. a-I. J-I. a-j.', 'j--- ..aj i--- .e-j']},
  finale:{ // Punainen lamppu
    bpm:164,swing:0,lead:'fang',chords:'Dm Eb Dm A7 Bb C Dm A7 Dm C Bb Gm Dm Bb A7 A7'.replace('Eb','Gm'),
    melody:['d-dD .a-d f-D. a-d.', 'g-hD .g-h D-G. h-g.', 'd-dD .a-d f-D. F-D.', 'i-a. E-i. a-i. g-e.',
    'h--F .D-h f-h. D-F.', 'C--G .E-C g-C. E-G.', 'D-D. a--F .a-D f-a.', 'E-i. a-i. E--- .g-a',
    'F-D. a-d. F-D. --.a','E-C. g-c. E-C. --.g','D-h. f-h. D-F. --.D','g-g. h-D. G--- ..hg',
    'd-a. D-d. F-D. a-d.', 'h-f. h-D. F-D. h-f.', 'a-i. E-a. G-E. i-a.', 'i--e a--i E--- ...a']},
  menu: { // Copper Spires • D minor
    bpm:112, swing:.045, lead:'pulse', rain:true,
    chords:'Dm Bb F C Dm Bb Gm A7  Bb C Am Dm Gm Bb A7 A7',
    melody:[
      'd-.a --.g f-d. ..fa', 'h--a --gf d--- ..df',
      'a-.C --.a g-f. ..ag', 'e--- --.c e-g. a-g.',
      'd-.a --.g f-d. ..fa', 'h--D -.Ca h--- .ahC',
      'D--C .h-a g-.d f-g.', 'e--i .ea- ---- ..ag',
      'f--- .d-f h--a .g-f', 'g--- .e-g C--h .a-g',
      'a-.C --.E --.C a-g.', 'F--- --ED a--- ..fa',
      'h-.D --.h a-g. ..dh', 'f-.h --.D --C. h-a.',
      'g-.e --.i e-.g --.a', 'i--- .e-a ---- ..ef'
    ]
  },
  street: { // Wet Matches • clipped E minor breakbeat
    bpm:134, swing:.075, lead:'wire', rain:true,
    chords:'Em C D B7 Em C Am B7  G D Em C Am C B7 B7',
    melody:[
      'e.e. g--e .b-- .ag.', 'e.e. g--e .C-- .b-g',
      'j.j. a--j .D-- .C-a', 'b--- .j.l --.j a-j.',
      'e.e. g--e .b-- .ag.', 'e.g. C--b .g-e --.g',
      'a--e .C-- .ba. g-a.', 'j--l .j-b ---- ..lj',
      'D--- --.b a-g. .g-b', 'a--j .a-D ---- .D-J',
      'E--b .g-b E--D .b-g', 'C--- --.b g--- ..eg',
      'a-.C --.E --D. C-a.', 'g-.b C--g .e-- .g-e',
      'j-j. .j-a b-a. j-l.', 'b--- ..b. l--- ....'
    ]
  },
  tavern: { // Last Round on Pikk • A harmonic minor, swung reed & offbeat chords
    bpm:123, swing:.27, lead:'reed',
    chords:'Am E7 E7 Am Dm Am E7 Am  C G G C Dm Am E7 E7',
    melody:[
      'a-CE D-C. b-a. .e-a', 'k-b. E--D C-b. ..ek',
      'b-DE F-E. D-b. .k-b', 'C--- a-.e a--- ..ab',
      'D-.C D-EF E-D. ..CD', 'E-.D C-ba e--- ..ea',
      'k-ab D-C. b-.k .e-k', 'a--- .e-a ---- .abC',
      'E-.G --E. D-C. ..CD', 'b-D. G--F E-D. ..ga',
      'b-.D F-ED b-g. .b-D', 'E--- C-.g C--- ..CE',
      'F-.E D-C. a-.D .E-F', 'E-.D C-b. a--e ..ab',
      'k-b. E--F E-D. b-k.', 'e--- ..ek b--D E-..'
    ]
  },
  boss: { // Iron Teeth • F# minor, Phrygian answer and double kick
    bpm:152, swing:0, lead:'fang',
    chords:'F#m G F#m C#7 F#m G D C#7  Bm D A E Bm G C#7 C#7',
    melody:[
      'j-j. .j-g --.j a--j', 'g-g. .g-b --a. g-d.',
      'j-j. .j-a --.I E-I.', 'f--- .i-f --.k b-k.',
      'j-j. .j-g --.j a--j', 'g-g. .g-b --.D b-g.',
      'a--D --.I a--j .a-D', 'I--- --.b k-f. ..if',
      'b--- .j-b D--I .b-a', 'j--- .a-D J--E .D-a',
      'I-.E --.I b-a. .I-E', 'k--- .b-E --.D b-k.',
      'b-b. .b-D J--E .D-b', 'g-g. .g-b D--b .g-d',
      'f.f. k--b .I-- .b-k', 'I--- .k-f i--- ..if'
    ]
  },
  win: { // Dawn over the harbour • the title call in D major
    bpm:126, swing:.04, lead:'pulse',
    chords:'D G A D Bm G A D',
    melody:[
      'd-.a --.g j-d. ..ja', 'b--D --ba g--- .gab',
      'I-.E --.I a--b .I-E', 'J--- --ED a--- .jaD',
      'J--E .D-b j--a .b-D', 'G--J .E-D b--- ..gb',
      'a-.I --.E --.G E-I.', 'D--- ---- ---- ....'
    ]
  },
  lose: { // One More Ferry • title call falling apart
    bpm:78, swing:.09, lead:'bell',
    chords:'Dm Bb Gm A7 Dm C Bb A7',
    melody:[
      'd-.a --.g f--- .d--', '.... .f-a h--- ..a-',
      'g--- .d-- .f-- g--f', 'e--- ---- .i-- ....',
      'a--- --.g f--- ..df', 'g--- --.f e--- ..ce',
      'd--- .f-- .h-- a--f', 'e--- .i-- ---- ....'
    ]
  }
};

const semitone = {c:0,i:1,d:2,l:3,e:4,f:5,j:6,g:7,k:8,a:9,h:10,b:11};
const roots = {D:38, Bb:34, F:41, C:36, G:43, A:33, E:40, B:35, 'F#':42, 'C#':37};
const hz = midi => 440 * 2 ** ((midi-69)/12);
for (const tune of Object.values(tunes)) {
  tune.step = 15/tune.bpm;
  tune.bars = tune.chords.trim().split(/\s+/).map((chord,i) => {
    const root = roots[chord.replace(/[m7]$/, '')];
    const notes = tune.melody[i].replaceAll(' ', '');
    const line = Array.from(notes, (ch,n) => {
      if (ch === '.' || ch === '-') return null;
      const lower = ch.toLowerCase();
      let len = 1;
      while (notes[n+len] === '-') len++;
      return [60 + semitone[lower] + (lower===ch ? 0 : 12), len];
    });
    return {root, third:chord.endsWith('m') ? 3 : 4, seventh:chord.endsWith('7'), line};
  });
}

// Soft-edged duty cycles: retain the little chip's nasal bite without a wall of fizz.
const partials = {
  pulse:[1,.49,-.14,-.27,-.11,.07,.12,.06,-.06,-.075],
  wire:[1,.22,.33,.13,.06,.12,.03,.075,.04,.05,.035],
  reed:[1,.51,.17,.07,.26,.055,.04,.09,.04],
  fang:[1,.58,.34,.23,.21,.15,.13,.11,.08,.08,.04,.05],
  bell:[1,.2,-.08,.02,.1], bass:[1,.42,.29,.12,.095,.07,.04,.045,.02],
  pad:[1,.18,.12,.07,.04], pluck:[1,.35,-.18,.1,-.05,.07]
};

// A tiny mono sample press. Mix glissandi and filtered noise into one buffer per
// instrument so a multipiece impact costs only one playback voice in the game.
const rate = 22050;
function press(ctx, seconds, compose) {
  const buffer = ctx.createBuffer(1, Math.ceil(rate*seconds), rate);
  const out = buffer.getChannelData(0);
  let seed = 193491;
  const random = () => (seed = Math.imul(seed,1664525)+0x3c6ef35f >>> 0) / 4294967296;
  function layer(start, len, amp, from, to, type='sine', attack=.0015, decay=4) {
    const at = Math.round(start*rate), count = Math.min(out.length-at, Math.floor(len*rate));
    let phase=0, low=0, slow=0;
    for (let i=0; i<count; i++) {
      const p=i/count, f=from*(to/from)**p;
      const env=Math.min(1,i/(attack*rate), (count-i)/100)*Math.exp(-decay*Math.max(0,p-attack/len));
      let v;
      if (type==='noise') {
        low += Math.min(.98, f/rate*4)*(random()*2-1-low);
        slow += Math.min(.85, f/rate*1.35)*(low-slow);
        v = (low-slow)*Math.sqrt(rate/f);
      } else {
        phase += f/rate; phase -= Math.floor(phase);
        const s=Math.sin(phase*Math.PI*2);
        v = type==='buzz' ? Math.round((s+.35*Math.sin(phase*Math.PI*4))*12)/12 :
          type==='chip' ? Math.tanh(3*s) : s;
      }
      out[at+i] += v*env*amp;
    }
  }
  compose(layer, random);
  return buffer;
}

function kit(ctx) {
  return {
    kick:press(ctx,.225, l=>{
      l(0,.034,.59,192,65); l(.004,.219,.92,72,39,'sine',.009,3.8);
      l(0,.018,.32,5200,1100,'noise');
    }),
    snare:press(ctx,.21,l=>{
      l(0,.111,.55,228,133,'buzz'); l(0,.175,.84,5300,2100,'noise');
      l(.017,.168,.34,3100,860,'noise');
    }),
    hat:press(ctx,.065,l=>l(0,.064,.75,8200,5100,'noise',.0006)),
    open:press(ctx,.28,l=>l(0,.277,.66,8400,3900,'noise',.001,3.8)),
    tom:press(ctx,.24,l=>{l(0,.23,.8,191,79,'buzz'); l(0,.052,.25,1800,390,'noise');})
  };
}

// Swing cues arrive on input; only the separate hit events carry the crack and
// sub. Windows scatter bright shards, furniture breaks into hollow wooden knocks.
function cue(ctx, kind) {
  const jingle=(notes,spacing,voice='chip')=>press(ctx,spacing*(notes.length-1)+.37, l=>{
    notes.forEach((midi,i)=>{
      const t=i*spacing, f=hz(midi), end=i===notes.length-1;
      l(t,end?.35:spacing*.96,.135,f,f,voice,.003,end?4:1.55);
      l(t,end?.33:spacing,.067,f*2.005,f*2,'sine',.002,4);
      if (end) l(t,.32,.12,f/2,f/2,'buzz',.007,3.8);
    });
  });
  if(kind.startsWith('babble')){
    const line=Number(kind.at(-1)),vowels=[[640,1090,2410],[310,2130,2750],[410,780,2310],[760,1430,2720],[390,1710,2110]],pattern=[[2,0,1,1,3,2,4,0],[3,4,1,2,0,1],[0,2,4,0,0,3,2],[4,2,0,1,3,0]][line];
    const rate=ctx.sampleRate,b=ctx.createBuffer(1,rate*2,rate),out=b.getChannelData(0);let t=0;
    for(let i=0;i<pattern.length;i++){let len=.125+.04*((i+line)%3),v=vowels[pattern[i]],base=[113,184,134,126][line]+(i*17)%47,ph=0;
      for(let j=0;j<len*rate;j++){const f=j/(rate*len),pitch=base*(1+.14*Math.sin(f*4)+.04*Math.sin(f*19));ph+=2*Math.PI*pitch/rate;let sum=.27*Math.sin(ph);for(let h=2;h<=24;h++){let freq=h*pitch;sum+=Math.sin(ph*h)*v.reduce((n,m,k)=>n+Math.exp(-((freq-m)**2)/(k?42000:23000))*(.45/(k+1)),0)}out[Math.floor(t*rate)+j]=.29*Math.tanh(sum*1.6)*Math.sin(f*Math.PI)**.45}t+=len+(i===2?.18:.018)}return b;
  }
  switch (kind) {
    case 'bark':return press(ctx,.48,l=>{for(let a of [0,.23]){l(a,.16,.32,257,82,'buzz');l(a,.12,.19,620,194,'chip');l(a,.15,.22,2950,430,'noise')}});
    case 'engine':return press(ctx,.31,l=>{l(0,.3,.25,63,97,'buzz');l(0,.3,.13,127,185,'chip');l(0,.28,.09,500,1300,'noise')});
    case 'menu': return jingle([74,81],.043,'sine');
    case 'heal': return jingle([76,79,83,88],.055,'sine');
    case 'clear': return jingle([62,69,74,78,81],.09,'buzz');
    case 'win': return jingle([62,69,74,78,76,81,86],.092);
    case 'lose': return jingle([69,65,64,61,50],.158,'buzz');
    case 'punch': return press(ctx,.13,l=>{
      l(0,.12,.28,3100,380,'noise',.024,5); l(.006,.074,.115,330,106,'buzz',.016);
    });
    case 'kick': return press(ctx,.21,l=>{
      l(0,.196,.32,1680,195,'noise',.046,5); l(.007,.16,.169,196,59,'buzz',.035);
      l(.054,.096,.076,4250,720,'noise');
    });
    case 'swing': return press(ctx,.195,l=>{
      l(0,.166,.28,4400,490,'noise',.039); l(.006,.141,.096,1070,178,'sine',.037);
      l(.021,.116,.067,600,117,'buzz',.025);
    });
    case 'jump': return press(ctx,.237,l=>{
      l(0,.102,.146,900,320,'noise'); l(.012,.211,.119,182,739,'chip',.013,3.1);
      l(.024,.158,.057,365,1370);
    });
    case 'dodge': return press(ctx,.265,l=>{
      l(0,.156,.286,320,3500,'noise',.03); l(.061,.191,.216,3600,240,'noise',.052);
      l(.12,.133,.107,231,53,'sine',.018);
    });
    case 'throw': return press(ctx,.325,l=>{
      l(0,.138,.26,720,3850,'noise',.024); l(.021,.162,.109,844,227,'buzz',.029);
      l(.041,.276,.122,570,146,'sine',.012); l(.138,.168,.136,2390,205,'noise',.023);
    });
    case 'hit': return press(ctx,.187,l=>{
      l(0,.047,.55,4520,840,'noise'); l(.002,.106,.47,210,76,'buzz');
      l(.012,.169,.31,111,53); l(.017,.108,.223,1680,420,'noise');
    });
    case 'heavy': return press(ctx,.338,l=>{
      l(0,.046,.64,5100,1730,'noise'); l(.002,.124,.54,218,50,'buzz');
      l(.016,.313,.46,87,37,'sine',.017); l(.029,.17,.361,1730,180,'noise');
      l(.059,.136,.099,205,61,'chip');
    });
    case 'hurt': return press(ctx,.29,l=>{
      l(0,.12,.4,1800,300,'noise'); l(0,.145,.32,190,57,'buzz');
      l(.009,.233,.181,310,95,'chip',.014,2.7); l(.019,.26,.106,463,131,'buzz',.013);
    });
    case 'ko': return press(ctx,.526,l=>{
      [246,196,146,92].forEach((f,i)=>l(i*.062,.135,.156,f,f*.78,'chip',.003,2.8));
      l(.23,.292,.35,103,34); l(.23,.194,.267,1510,132,'noise');
    });
    case 'hat': return press(ctx,.392,l=>{
      l(0,.108,.16,2200,4300,'noise',.017); l(0,.131,.126,384,1160,'sine',.007,1.9);
      l(.117,.269,.119,1100,328,'buzz',.012,4.2);
    });
    case 'alarm': return press(ctx,1.185,l=>{
      for (let i=0;i<4;i++) {
        const t=i*.303;
        l(t,.157,.105,710,1110,'chip',.006,.6); l(t+.151,.119,.098,1110,710,'chip',.005,.9);
        l(t,.254,.067,365,540,'sine',.014,1.4);
      }
    });
    case 'door': return press(ctx,.42,l=>{
      l(0,.079,.26,3190,560,'noise'); l(.013,.149,.227,223,108,'buzz');
      l(.048,.186,.154,620,382,'buzz',.024); l(.088,.315,.38,96,47);
      l(.087,.27,.249,2000,235,'noise'); l(.15,.128,.169,165,108);
    });
    case 'shatter': return press(ctx,.51,(l,r)=>{
      l(0,.166,.52,3210,432,'noise'); l(.005,.241,.326,163,61,'buzz');
      for (let i=0;i<9;i++) {
        const t=.015+r()**2*.328, f=210+r()*560;
        l(t,.123,.16,f,f*.71,'buzz'); l(t,.092,.17,f*3,380,'noise');
      }
    });
    case 'glass': case 'crash': return press(ctx,.713,(l,r)=>{
      const car=kind==='crash';
      l(0,.331,.56,5770,car?330:1930,'noise'); l(.005,.226,.237,car?172:386,66,'buzz');
      if (car) {
        l(0,.525,.481,100,34); l(.034,.449,.25,1390,148,'noise');
        l(.049,.31,.168,505,224,'chip'); l(.144,.209,.148,322,135,'buzz');
      }
      for (let i=0;i<21;i++) {
        const t=r()**2*.527, f=(1300+3660*r())*(car?.47:1);
        l(t,.053+.124*r(),.05+r()*.053,f,f*(1-.07*r()));
        l(t,.053,.085,5290,2280,'noise');
      }
    });
    case 'boss': return press(ctx,.96,l=>{
      for (const t of [0,.24]) {
        l(t,.704,.205,117,86,'chip',.015,2.4); l(t,.634,.169,175,129,'buzz',.021,3);
        l(t,.441,.31,78,42); l(t,.345,.169,2250,396,'noise');
      }
    });
  }
}

// Bass gates on a sixteenth grid: R=root O=octave F=fifth T=third N=approach.
const grooves = {
  chase:['R.O. R..F O.R. F.TN','0 4 7 10 14','4 12'],
  finale:['RR.O .R.F RR.O F.RN','0 1 4 6 8 9 10 14','4 12'],
  menu:   ['R--. ..O. R-.F ..ON','0 6 8 11','4 12'],
  street: ['R-.R .O.F R-.R .OFN','0 3 6 8 11 14','4 12'],
  tavern: ['R--. ..O. F--. ..TN','0 8 11','4 12'],
  boss:   ['R.RR .R.F R.RR .OFN','0 2 3 6 8 10 11 14','4 12'],
  win:    ['R-.F ..O. R--. F-ON','0 3 8 10','4 12'],
  lose:   ['R--- ---- ..F- ....','0','8']
};
for (const groove of Object.values(grooves)) {
  groove[0] = groove[0].replaceAll(' ','');
  for (const i of [1,2]) groove[i] = groove[i].split(' ').map(Number);
}

const clamp = (x, min=0) => Math.min(1,Math.max(min,Number.isFinite(x)?x:0));
function fade(param, target, time, tau=.009) {
  param.setTargetAtTime(target, time, tau);
}

export function makeAudio() {
  let ctx, analyser, music, effects, duck, waves, drums, rain;
  let name='off', paused=false, musicLevel=.72, fxLevel=.85;
  let scene, timer, tick=0, next=0;
  const library=new Map(), voices=new Set();
  function gain(dest, level=1) {
    const node=ctx.createGain(); node.gain.value=level; node.connect(dest); return node;
  }
  function stereo(dest, pan) {
    const node=ctx.createStereoPanner(); node.pan.value=pan; node.connect(dest); return node;
  }
  function sample(dest, buffer, t, level, speed=1) {
    const player=ctx.createBufferSource(); player.buffer=buffer;
    player.playbackRate.value=speed; player.connect(gain(dest,level)); player.start(t); return player;
  }
  function note(dest, voice, midi, t, duration, level, bend=0) {
    const osc=ctx.createOscillator(), env=gain(dest,0);
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.value=hz(midi);
    if (bend) {
      osc.detune.setValueAtTime(bend,t);
      osc.detune.linearRampToValueAtTime(0,t+Math.min(.045,duration*.3));
    }
    const pad=voice==='pad', short=voice==='pluck' || voice==='bell';
    const attack=pad ? .022 : .0025;
    const sustain=short ? .08 : voice==='bass' ? .52 : .72;
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level,t+attack);
    env.gain.exponentialRampToValueAtTime(level*sustain,t+duration);
    const end=t+duration+(pad ? .078 : .019);
    env.gain.linearRampToValueAtTime(0,end);
    osc.connect(env); osc.start(t); osc.stop(end+.002);
  }

  function row(index, time) {
    const tune=tunes[name], {step,bars}=tune;
    const bar=Math.floor(index/16) % (bars.length*2), n=index%16;
    const {root,third,seventh,line}=bars[bar%bars.length];
    const nextRoot=bars[(bar+1)%bars.length].root;
    const {mid,left,right,echo}=scene;
    const t=time+(n%2 ? tune.swing*step : 0);
    const fight=name==='boss'||name==='finale', pub=name==='tavern', sad=name==='lose';
    const repeat=bar>=bars.length, bridge=bar%16>=8;
    const breakDown=repeat && bar%bars.length<4;
    const fill=bar%4===3 && n>=12;
    const [bass,kick,snare]=grooves[name];
    const hit=(key,level,speed=1,bus=mid)=>sample(bus,drums[key],t,level,speed);
    if (!breakDown || n===0 || n===8) {
      if (kick.includes(n) || (bridge && !sad && n===7 && bar%2)) hit('kick',sad?.17:.285,fight?1.09:1);
      if (snare.includes(n)) hit('snare',sad?.085:pub?.135:.19,pub?1.19:sad?.79:1);
    }
    if (!sad && !breakDown && (n%2===0 || (bridge && n%4===3))) {
      const open=n===14 || (fight && n===6);
      hit(open?'open':'hat', open?.093:n%4===2?.091:n%2?.037:.06,n%4===2?1.07:.96,right);
    }
    if (fill && !sad && (n===14 || bar%8===7 && n%2)) hit('tom',.18,1.4-(n-12)*.21,left);
    if (!n && bar%8===0 && !sad) hit('open',.16,.65,left);

    const key=bass[n];
    if (breakDown || (bridge && bar%4===0)) {
      if (n===0 || n===8) note(mid,'bass',root+(n && !sad?7:0),t,step*6,.168);
    } else if (key!=='.' && key!=='-') {
      let len=1; while (bass[n+len]==='-') len++;
      const pitch={R:root,T:root+third,F:root+7,O:root+12,N:nextRoot+(root>nextRoot?1:-1)}[key];
      note(mid,'bass',pitch,t,step*(len-.24), key==='O'?.122:.176, key==='R'?48:0);
    }
    const chord=[root+12,root+12+third,root+19,root+(seventh?22:24)];
    if (pub || (fight && !bridge)) {
      if ((pub ? n%4===2 : n===0 || n===6 || n===10) && !breakDown) {
        note(left,pub?'reed':'fang',chord[pub?1:0],t,1.35*step,.06);
        note(right,pub?'reed':'fang',chord[2],t,1.28*step,.05);
      }
    } else if (!n || (bridge && n===10)) {
      const len=(bridge ? n===0?8:5 : 14)*step;
      note(left,'pad',chord[1],t,len,.045);
      note(right,'pad',chord[seventh?3:2],t,len,.048);
    }
    if ((repeat || bridge || name==='menu') && (!sad || n%4===2) && (n%2 || breakDown || n%4===2)) {
      const arp=chord[[0,2,1,3,2,1,2,3][(n+bar%2*4)%8]];
      note(n%4<2?left:right,'pluck',arp+12,t,step*1.36,breakDown?.059:.038);
    }
    const lead=line[n];
    if (lead) {
      const [midi,len]=lead, dur=step*(len-(n%2?tune.swing:0))*(len===1?.79:.94);
      const voice=breakDown?'bell':bridge && !pub?'pulse':tune.lead;
      note(mid,voice,midi,t,dur,sad?.103:.116,len>=3?-63:0);
      note(echo,'bell',midi,t+3*step,dur,.025);
      if (repeat && !breakDown && len>1) note(left,'wire',midi-12,t+.009,dur,.039);
    }
    if (tune.rain && Math.random()<.23) {
      const f=540+Math.random()*1240;
      sample(Math.random()<.5?left:right,drums.hat,t+Math.random()*step,.013,f/3700);
    }
  }

  // The audio clock, not the render loop, is authoritative. Never replay a
  // background tab's backlog. Each departing scene owns all its pending tails.
  function pump() {
    const now=ctx.currentTime, step=tunes[name].step;
    if (next<now) {
      const missed=Math.ceil((now-next)/step);
      tick+=missed; next+=missed*step;
    }
    while (next < now+.21) { row(tick++,next); next+=step; }
  }
  function stopScene() {
    if (!scene) return;
    clearInterval(timer);
    const old=scene, now=ctx.currentTime;
    fade(old.bus.gain,0,now,.014);
    old.rain?.stop(now+.12);
    setTimeout(()=>old.bus.disconnect(),180);
    scene=null;
  }
  function startScene() {
    if (!ctx || paused || name==='off' || scene) return;
    const bus=gain(duck,0);
    scene={bus,mid:stereo(bus,0),left:stereo(bus,-.46),right:stereo(bus,.46),echo:stereo(bus,.61)};
    if (tunes[name].rain) {
      if (!rain) {
        rain=ctx.createBuffer(2,rate*4,rate);
        for (let k=0;k<2;k++) {
          const x=rain.getChannelData(k);
          let lp=0, slow=0;
          for (let i=0;i<x.length;i++) {
            lp+=.64*(Math.random()*2-1-lp); slow+=.064*(lp-slow);
            x[i]=(lp-slow)*Math.min(1,i/96,(x.length-i)/96);
          }
        }
      }
      scene.rain=sample(bus,rain,ctx.currentTime,.009);
      scene.rain.loop=true;
    }
    next=ctx.currentTime+.019;
    fade(bus.gain,1,ctx.currentTime,.015);
    pump(); timer=setInterval(pump,40);
  }
  function unlock() {
    const AC=globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx=new AC({latencyHint:'interactive'});
      analyser=ctx.createAnalyser(); analyser.fftSize=2048; analyser.connect(ctx.destination);
      const limiter=ctx.createWaveShaper();
      limiter.curve=Float32Array.from({length:4097},(_,i)=>{
        const x=i/2048-1;
        return Math.abs(x)<.55 ? x : Math.sign(x)*(.55+.26*Math.tanh((Math.abs(x)-.55)/.26));
      });
      limiter.connect(analyser);
      music=gain(limiter,musicLevel); duck=gain(music); effects=gain(limiter,paused?0:fxLevel);
      waves={};
      for (const [voice,amps] of Object.entries(partials)) {
        waves[voice]=ctx.createPeriodicWave(new Float32Array(amps.length+1),Float32Array.of(0,...amps));
      }
      drums=kit(ctx);
      startScene();
    }
    if (ctx.state!=='running') return ctx.resume();
  }
  function track(id) {
    if (id===name || (id!=='off' && !Object.hasOwn(tunes,id))) return;
    stopScene(); name=id; tick=0; startScene();
  }
  function volume(m,s) {
    const prevM=musicLevel, prevS=fxLevel;
    musicLevel=clamp(m); fxLevel=clamp(s);
    if (!ctx) return;
    if (musicLevel!==prevM) fade(music.gain,musicLevel,ctx.currentTime);
    if (fxLevel!==prevS && !paused) fade(effects.gain,fxLevel,ctx.currentTime);
  }
  function pause(value) {
    if (paused===!!value) return;
    paused=!!value;
    if (!ctx) return;
    fade(effects.gain,paused?0:fxLevel,ctx.currentTime);
    if (paused) {
      if (scene) tick=Math.max(0,tick-Math.max(0,Math.floor((next-ctx.currentTime)/tunes[name].step)));
      stopScene();
      for (const voice of voices) voice.stop(ctx.currentTime+.065);
      voices.clear();
    } else startScene();
  }
  let voiceLine;function stopVoice(){if(voiceLine){voiceLine.stop();voiceLine=null}}
  function play(kind,pan=0) {
    if (!ctx || paused || !fxLevel || ctx.state==='closed') return;
    let entry=library.get(kind);
    if (!entry) {
      const buffer=cue(ctx,kind);
      if (!buffer) return;
      entry={buffer,index:0,last:-1}; library.set(kind,entry);
    }
    const now=ctx.currentTime;
    // Cleaving a group in one frame should read as one solid contact, not
    // six phase-aligned copies. Reserve two voices for important game states.
    const important=/^(hurt|ko|boss|clear|win|lose|heal)$/.test(kind);
    if (now-entry.last<.025 || voices.size>=(important?12:10)) return;
    entry.last=now;
    const pitched=/^(menu|boss|heal|clear|win|lose|alarm)$/.test(kind);
    const speed=pitched?1:[1,.946,1.034,.982,1.061,.958][entry.index++%6];
    const panner=stereo(effects,clamp(pan,-1));
    const voice=sample(panner,entry.buffer,now,.94,speed);
    if(kind.startsWith('babble')){stopVoice();voiceLine=voice}voices.add(voice);
    voice.onended=()=>{ voices.delete(voice); panner.disconnect(); };
    if (important || kind==='heavy' || kind==='crash') {
      duck.gain.cancelScheduledValues(now);
      fade(duck.gain,important?.69:.79,now,.011);
      fade(duck.gain,1,now+.071,.108);
    }
  }
  return {unlock,track,volume,pause,play,stopVoice,get analyser(){return analyser;}};
}