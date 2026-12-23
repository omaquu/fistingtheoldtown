// node net-test.mjs — real PeerJS, no public broker, no game UI or files on disk.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { PeerServer } from 'peer';
import { chromium } from 'playwright';

const errors = [], sockets = [], browsers = [];
let web, broker;
async function client() {
  const browser = await chromium.launch({ headless: true }).catch(() =>
    chromium.launch({ headless: true, channel: 'chrome' }));
  browsers.push(browser);
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('websocket', ws => {
    sockets.push(new URL(ws.url()).origin);
    ws.on('socketerror', e => errors.push(String(e)));
  });
  await page.addInitScript(() => {
    // Observe real RTC sends and retain the channel for malformed-packet tests.
    const send = RTCDataChannel.prototype.send;
    window.peak = 0;
    RTCDataChannel.prototype.send = function (data) {
      send.call(this, data);
      if (data !== 'full') window.wire = this;
      window.peak = Math.max(peak, this.bufferedAmount);
    };
  });
  await page.goto(`http://127.0.0.1:${web.address().port}/?peerPort=${broker.address().port}`);
  return page;
}

async function start(page, code, skin) {
  await page.evaluate(({ code, skin }) => {
    window.log = { ready: [], inputs: [], states: [], pauses: 0, closed: [] };
    window.net = Net.connect({ code, skin,
      onCode: value => log.code = value,
      onReady: other => log.ready.push(other),
      onInput: mask => log.inputs.push(mask),
      onState: state => log.states.push(state),
      onPause: () => log.pauses++,
      onClose: reason => log.closed.push(reason),
    });
  }, { code, skin });
}

async function run() {
  const bundle = await build({ entryPoints: [fileURLToPath(new URL('./net.mjs', import.meta.url))],
    bundle: true, write: false, format: 'iife', globalName: 'Net', minify: true });
  broker = await new Promise(resolve => PeerServer({ host: '127.0.0.1', port: 0, path: '/' }, resolve));
  web = createServer((req, res) => {
    if (req.url === '/net.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      res.end(bundle.outputFiles[0].contents);
    } else {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><link rel="icon" href="data:,"><script src="/net.js"></script>');
    }
  });
  web.listen(0, '127.0.0.1');
  await once(web, 'listening');
  const [host, guest, extra] = await Promise.all([client(), client(), client()]);
  await start(extra, 'bad-code', 'stick');
  assert.deepEqual(await extra.evaluate(() => log.closed), ['Tarkista pelikoodi.']);
  await start(extra, '', 'stick');
  assert.deepEqual(await extra.evaluate(() => log.closed), ['Virheellinen hahmo.']);
  await extra.evaluate(() => Net.connect({ code: '', skin: 'fist' }).close());
  assert.deepEqual(sockets, []);
  await start(host, '', 'fist');
  await host.waitForFunction(() => log.code || log.closed.length);
  const code = await host.evaluate(() => log.code);
  assert.match(code, /^[A-Z]{6}$/);
  await start(guest, code.toLowerCase(), 'stick');
  await Promise.all([host, guest].map(p => p.waitForFunction(() => log.ready.length || log.closed.length)));
  assert.deepEqual(await host.evaluate(() => log.ready), ['stick']);
  assert.deepEqual(await guest.evaluate(() => log.ready), ['fist']);
  assert.deepEqual(sockets, Array(2).fill(`ws://127.0.0.1:${broker.address().port}`));
  assert.deepEqual(errors, []);
  console.log('PASS: isolated Chromium processes, lazy signaling, host code and skin handshake');

  await start(extra, code, 'stick');
  await extra.waitForFunction(() => log.closed.length || log.ready.length);
  assert.deepEqual(await extra.evaluate(() => [log.ready, log.closed]), [[], ['Peli on jo täynnä.']]);
  await guest.evaluate(() => {
    for (const msg of ['i131072', 'i-1', 'i1.2', 's4', 'ack', 'welcome:fist']) wire.send(msg);
    for (const mask of [false, '4', -1, 0.1, 131072, NaN, 0, 64, 255, 65536, 16384, 0]) net.sendInput(mask);
    net.sendPause();
  });
  await host.waitForFunction(() => log.pauses === 1);
  assert.deepEqual(await host.evaluate(() => log.inputs), [0, 64, 255, 65536, 16384, 0]);
  console.log('PASS: third client denied; original guest retains input edges and pause');

  const big = { s: { time: 7, players: [{ kind: 'fist' }, { kind: 'fist' }],
    enemies: [{ name: 'Ää🐕'.repeat(67000) }] }, events: [{ kind: 'jump' }], paused: true };
  await host.evaluate(payload => {
    const invalid = new TextEncoder().encode('{"paused":true,"events":[],"s":{"players":[]}}');
    wire.send('s' + invalid.length);
    wire.send(invalid);
    net.sendState(null);
    net.sendState({ ...payload, paused: 1 });
    net.sendState({ ...payload, s: { ...payload.s, time: Infinity } });
    net.sendState({ ...payload, s: { ...payload.s, players: [] } });
    net.sendState({ ...payload, events: false });
    net.sendPause();
    net.sendInput(42);
    net.sendState(payload);
  }, big);
  await guest.waitForFunction(() => log.states.length);
  assert.deepEqual(await guest.evaluate(() => log.states), [big]);
  assert.deepEqual(await guest.evaluate(() => [log.inputs, log.pauses]), [[], 0]);
  console.log(`PASS: ${Buffer.byteLength(JSON.stringify(big))} byte UTF-8 snapshot and validation`);

  await Promise.all([
    host.evaluate(async () => {
      const s = { time: 0, players: [{}, {}], enemies: [{ data: 'x'.repeat(24000) }] };
      for (let i = 1; i <= 20; i++) {
        s.time = i;
        net.sendState({ s, events: [i], paused: i === 20 });
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }),
    guest.evaluate(async () => {
      for (let i = 0; i < 30; i++) {
        net.sendInput(i);
        await new Promise(resolve => setTimeout(resolve, 33));
      }
    }),
  ]);
  await guest.waitForFunction(() => log.states.at(-1)?.s.time === 20);
  await host.waitForFunction(() => log.inputs.at(-1) === 29);
  assert.deepEqual(await host.evaluate(() => log.inputs.slice(6)), Array.from({ length: 30 }, (_, i) => i));
  assert.deepEqual(await guest.evaluate(() => log.states.slice(1).map(p => [p.s.time, p.events[0], p.paused])),
    Array.from({ length: 20 }, (_, i) => [i + 1, i + 1, i === 19]));
  console.log('PASS: simultaneous 20 Hz snapshots and 30 Hz inputs');

  await host.evaluate(() => {
    const s = { time: 0, players: [{}, {}], enemies: [{ data: 'x'.repeat(100000) }] };
    for (let i = 21; i <= 70; i++) {
      s.time = i;
      net.sendState({ s, events: [], paused: false });
    }
  });
  await guest.waitForFunction(() => log.states.at(-1)?.s.time === 70);
  assert.deepEqual(await guest.evaluate(() => log.states.slice(21).map(p => p.s.time)), [21, 70]);
  const peak = await host.evaluate(() => peak);
  assert.ok(peak > 0 && peak <= 44 * 1024);
  console.log(`PASS: 50-frame burst coalesced to first and latest; peak ${peak} RTC bytes`);

  await guest.evaluate(() => { net.close(); net.close(); net.sendPause(); });
  await host.waitForFunction(() => log.closed.length);
  assert.deepEqual(await host.evaluate(() => [log.closed, log.ready, log.pauses]), [['Yhteys pelikaveriin katkesi.'], ['stick'], 1]);
  assert.deepEqual(await guest.evaluate(() => log.closed), []);
  assert.deepEqual(errors, []);
  console.log('PASS: idempotent local close and single remote disconnect');

  await host.clock.install();
  await start(host, '', 'fist');
  await host.waitForFunction(() => log.code);
  await host.clock.fastForward(181000);
  assert.deepEqual(await host.evaluate(() => log.closed), ['Yhteys aikakatkaistiin. Yritä uudelleen.']);
  assert.deepEqual(errors, []);
  console.log('PASS: new lobby after disconnect and accelerated idle timeout');
}

try {
  await run();
} catch (error) {
  console.error(error, errors);
  process.exitCode = 1;
} finally {
  await Promise.all(browsers.map(b => b.close()));
  await Promise.all([web, broker].filter(Boolean).map(s => new Promise(resolve => s.close(resolve))));
}
// peer 1.0.2 keeps maintenance timers alive after the HTTP listener closes.
process.exit(process.exitCode ?? 0);