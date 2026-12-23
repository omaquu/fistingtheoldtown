// node audio-test.mjs — real headless Web Audio, no dev server or game imports.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const bundle = await build({entryPoints:[fileURLToPath(new URL('./audio.mjs', import.meta.url))],
  format:'iife', globalName:'score', bundle:true, write:false, minify:true});
async function launch() {
  for (const channel of [undefined, 'msedge', 'chrome']) {
    try {
      return await chromium.launch({channel, headless:true, args:['--autoplay-policy=user-gesture-required']});
    } catch (e) {
      if (channel === 'chrome' || !/doesn't exist|not found/i.test(e.message)) throw e;
    }
  }
}
const browser = await launch();
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setContent('<button>Start</button>');
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(() => {
    const audio = window.audio = score.makeAudio();
    audio.track('menu'); audio.volume(1,0); audio.play('hit');
    if (audio.analyser) throw Error('context opened without a gesture');
    document.querySelector('button').onclick = () => { window.ready = audio.unlock(); };
  });
  await page.click('button');
  const tracks = await page.evaluate(async () => {
    await window.ready;
    const a = audio.analyser, ctx = a.context;
    if (ctx.state !== 'running') throw Error('audio not running');
    await audio.unlock();
    if (audio.analyser !== a) throw Error('duplicate unlock rebuilt graph');
    window.check = (ok, msg) => { if (!ok) throw Error(msg); };
    window.wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    window.level = async (ms, meter = a) => {
      const x = new Float32Array(meter.fftSize);
      let energy = 0, peak = 0, n = 0;
      const start = performance.now();
      do {
        await wait(12);
        meter.getFloatTimeDomainData(x);
        for (const v of x) { energy += v*v; peak = Math.max(peak,Math.abs(v)); }
        n += x.length;
      } while (performance.now()-start < ms);
      check(peak < .9, 'clipped / non-finite master');
      return {rms:Math.sqrt(energy/n), peak};
    };
    window.quiet = async label => {
      await wait(240);
      check((await level(90)).peak < .0001, label+' not silent');
    };
    const report = {};
    for (const track of ['menu','street','chase','tavern','boss','finale','win','lose']) {
      audio.track(track);
      await wait(200);
      const repeat = setInterval(() => audio.track(track), 16);
      const {rms,peak} = await level(800);
      clearInterval(repeat);
      check(rms > .009, track+' too quiet: '+rms);
      report[track] = {rms:+rms.toFixed(4),peak:+peak.toFixed(4)};
    }
    audio.track('street'); await wait(190);
    audio.pause(true); audio.pause(true); await quiet('pause');
    audio.track('boss'); await quiet('track while paused');
    audio.pause(false); check((await level(450)).rms > .009,'resume');
    audio.volume(0,1); await quiet('music mute');
    audio.volume(1,0); audio.track('off'); await quiet('off');
    return report;
  });
  console.log(browser.version(), 'live master',tracks);
  const effects = await page.evaluate(async () => {
    const a=audio.analyser, ctx=a.context;
    const split=ctx.createChannelSplitter(2);
    a.connect(split);
    const sides=[0,1].map(i=>{const meter=ctx.createAnalyser(); split.connect(meter,i); return meter;});
    audio.play('heavy'); await quiet('fx mute');
    audio.volume(0,1); await wait(90);
    const report={};
    for (const kind of 'menu punch kick swing jump dodge hit heavy hurt ko hat alarm crash shatter door glass throw boss clear heal win lose bark engine babble0 babble1 babble2 babble3'.split(' ')) {
      audio.play(kind);
      const {rms,peak}=await level(195);
      check(peak>.017 && rms>.003,kind+' too quiet: '+rms);
      report[kind]=+peak.toFixed(3);
      let elapsed=0;
      while ((await level(75)).peak>.0001 && elapsed<2400) elapsed+=75;
      check(elapsed<2400,kind+' did not release');
    }
    for (const pan of [-1,1]) {
      audio.play('hit',pan);
      const [left,right]=await Promise.all(sides.map(m=>level(220,m)));
      check((left.rms-right.rms)*pan<-.005,'bad pan '+pan);
      await wait(250);
    }
    audio.track('boss'); audio.volume(1,1);
    for(let i=0;i<32;i++) {
      for(const kind of ['kick','hit','heavy','shatter']) audio.play(kind,Math.sin(i));
      await wait(10);
    }
    const stress=await level(190);
    check(stress.rms>.01,'stress silence');
    audio.pause(true); audio.play('win'); await quiet('pause during FX');
    audio.track('off'); audio.pause(false); await quiet('stale FX on resume');
    await ctx.close();
    return {count:Object.keys(report).length,peak:report,stress};
  });
  console.log('live effects',effects);

  // Render the complete arrangements and wraparound in Chromium, not just
  // their intros. Advance the JS scheduler ahead of each native offline block.
  const loops = await page.evaluate(async () => {
    const result={}, rate=22050;
    for (const [track,bpm,bars] of [['menu',112,32],['street',134,32],['tavern',123,32],
      ['chase',144,32],['finale',164,32],['boss',152,32],['win',126,16],['lose',78,16]]) {
      const period=bars*240/bpm, duration=period+1.5;
      const ctx=new OfflineAudioContext(2,Math.ceil(duration*rate),rate);
      let now=0, pump, intervals=0;
      Object.defineProperties(ctx,{currentTime:{get:()=>now},state:{value:'running'}});
      window.AudioContext=function(){return ctx;};
      window.setInterval=fn=>{pump=fn; return ++intervals;};
      const mixer=score.makeAudio();
      mixer.track(track); mixer.volume(1,0); mixer.unlock();
      const schedule=end=>{
        for (;now<end;now+=.04) { mixer.track(track); pump(); }
      };
      const stops=[];
      for(let t=2;t<duration-.01;t+=2) stops.push(ctx.suspend(t));
      schedule(2);
      const done=ctx.startRendering();
      for (const [i,stop] of stops.entries()) {
        await stop; schedule(4+i*2); await ctx.resume();
      }
      const buf=await done;
      check(intervals===1,track+' restarted');
      let peak=0, energy=0, floor=1, variation=0;
      const half=Math.round(period*rate/2);
      for (let side=0;side<2;side++) {
        const x=buf.getChannelData(side);
        let block=0;
        for (let i=0;i<x.length;i++) {
          peak=Math.max(peak,Math.abs(x[i]));
          energy+=x[i]*x[i]; block+=x[i]*x[i];
          if (i<half) variation+=(x[i]-x[i+half])**2;
          if ((i+1)%rate===0) {floor=Math.min(floor,Math.sqrt(block/rate)); block=0;}
        }
      }
      check(peak<.9 && floor>.002 && variation/half>.0002,track+' loop: '+[peak,floor,variation/half]);
      result[track]={seconds:+period.toFixed(2),rms:+Math.sqrt(energy/(2*buf.length)).toFixed(4),
        peak:+peak.toFixed(4),quietestSecond:+floor.toFixed(4)};
    }
    // Compare identical samples before the limiter knee, not two different
    // beats in a live window. Each slider must halve its own bus at 0.5.
    for (const bus of ['music','fx']) {
      const energies=[];
      for (const scale of [1,.5]) {
        const ctx=new OfflineAudioContext(2,rate/2,rate);
        Object.defineProperty(ctx,'state',{value:'running'});
        window.AudioContext=function(){return ctx;};
        const mixer=score.makeAudio();
        mixer.volume(bus==='music'?scale:0,bus==='fx'?scale:0);
        mixer.track('tavern'); mixer.unlock(); mixer.play('menu');
        const data=(await ctx.startRendering()).getChannelData(0);
        energies.push(data.reduce((sum,v)=>sum+v*v,0));
      }
      const ratio=Math.sqrt(energies[1]/energies[0]);
      check(Math.abs(ratio-.5)<.001, bus+' fader ratio '+ratio);
    }
    return result;
  });
  console.log('offline full loops',loops);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }