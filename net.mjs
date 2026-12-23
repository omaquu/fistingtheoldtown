const LABEL = 'pottukoira-v2';
const LOST = 'Yhteys pelikaveriin katkesi.';
const SERVER = 'Yhteys pelipalvelimeen katkesi. Yritä uudelleen.';
const TIMEOUT = 'Yhteys aikakatkaistiin. Yritä uudelleen.';
const validSkin = s => s === 'fist'||s==='stick';
const MAX_STATE = 1024 * 1024;
const CHUNK = 12 * 1024;
const HIGH_WATER = 32 * 1024;

function validState(p) {
  return typeof p?.paused === 'boolean' && Array.isArray(p.events) &&
    Number.isFinite(p.s?.time) && Array.isArray(p.s.players) &&
    p.s.players.length === 2 && Array.isArray(p.s.enemies);
}

function peerOptions() {
  const port = new URLSearchParams(location.search).get('peerPort');
  if (location.protocol === 'http:' && location.hostname === '127.0.0.1' &&
      /^[1-9]\d{0,4}$/.test(port) && Number(port) <= 65535) {
    return { host: '127.0.0.1', port: Number(port), path: '/', secure: false, config: { iceServers: [] } };
  }
  return {}; // Secure PeerJS Cloud and its default ICE servers.
}

function randomLetters(length) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from(crypto.getRandomValues(new Uint32Array(length)), n => alphabet[n % alphabet.length]).join('');
}

export function connect({ code, skin, onCode, onReady, onInput, onState, onPause, onClose }) {
  const host = code === '';
  const pending = new Map();
  let peer, link, closed = false, ready = false, timer;
  let heartbeat, lastSeen, queuedInput;
  let outgoing, latest, received, offset = 0;
  const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', { fatal: true });

  function finish(reason) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    clearInterval(heartbeat);
    link?.dataChannel?.removeEventListener('bufferedamountlow', flush);
    received = outgoing = latest = null;
    for (const [c, t] of pending) { clearTimeout(t); c.close(); }
    pending.clear();
    peer?.destroy();
    if (reason) onClose?.(reason);
  }

  function deadline(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => finish(TIMEOUT), ms);
  }

  function begin(otherSkin) {
    clearTimeout(timer);
    ready = true;
    link.on('data', receive);
    link.dataChannel.bufferedAmountLowThreshold = host ? 8192 : 128;
    link.dataChannel.addEventListener('bufferedamountlow', flush);
    lastSeen = performance.now();
    heartbeat = setInterval(() => {
      if (performance.now() - lastSeen > 15000) return finish(TIMEOUT);
      if (link.dataChannel.bufferedAmount < HIGH_WATER) link.send('ping');
    }, 2000);
    onReady?.(otherSkin);
  }

  // PeerJS's JSON serializer rejects large messages. Use raw, ordered WebRTC:
  // a byte count and small binary chunks, with control strings kept separate.
  function receive(msg) {
    if (closed) return;
    if (msg === 'ping') { lastSeen = performance.now(); return; }
    if (host) {
      if (msg === 'pause') onPause?.();
      else if (typeof msg === 'string' && /^i\d{1,6}$/.test(msg) && +msg.slice(1) <= 131071) {
        onInput?.(+msg.slice(1));
      } else return;
    } else if (typeof msg === 'string' && /^s[1-9]\d{0,6}$/.test(msg)) {
      const length = Number(msg.slice(1));
      if (length > MAX_STATE || received) return finish(LOST);
      received = new Uint8Array(length);
      offset = 0;
    } else if (msg instanceof ArrayBuffer) {
      if (!received || msg.byteLength !== Math.min(CHUNK, received.length - offset)) return finish(LOST);
      received.set(new Uint8Array(msg), offset);
      offset += msg.byteLength;
      if (offset === received.length) {
        let payload;
        try { payload = JSON.parse(decoder.decode(received)); }
        catch { return finish(LOST); }
        received = null;
        if (validState(payload)) onState?.(payload);
      }
    } else return;
    lastSeen = performance.now();
  }

  // Finish the in-flight snapshot, but replace any waiting one with the newest.
  // Never enqueue a whole backlog of stale frames in PeerJS or the RTC channel.
  function flush() {
    if (closed || !ready) return;
    const channel = link.dataChannel;
    if (!host) {
      if (queuedInput != null && channel.bufferedAmount < 512) {
        link.send('i' + queuedInput);
        queuedInput = null;
      }
      return;
    }
    while (!closed && channel.bufferedAmount < HIGH_WATER && (outgoing || latest)) {
      if (!outgoing) {
        outgoing = latest;
        latest = null;
        link.send('s' + outgoing.length);
      } else {
        const chunk = outgoing.subarray(0, CHUNK);
        outgoing = chunk.length === outgoing.length ? null : outgoing.subarray(CHUNK);
        link.send(chunk);
      }
    }
  }

  function sendState(payload) {
    if (!host || !ready || closed || !validState(payload)) return;
    let bytes;
    try { bytes = encoder.encode(JSON.stringify(payload)); }
    catch { return; }
    if (!bytes.length || bytes.length > MAX_STATE) return;
    latest = bytes;
    flush();
  }

  function sendInput(mask) {
    if (host || !ready || closed || !Number.isInteger(mask) || mask < 0 || mask > 131071) return;
    queuedInput = mask;
    flush();
  }

  function sendPause() {
    if (!host && ready && !closed && link.dataChannel.bufferedAmount < 1024) link.send('pause');
  }

  // Only a valid hello can claim the second seat. Unrelated connections never
  // install game callbacks or close the playing connection, even on failure.
  function incoming(c) {
    if (!host || closed || c.label !== LABEL || c.serialization !== 'raw' || !c.reliable || pending.size >= 4) {
      c.close();
      return;
    }
    function forget() {
      clearTimeout(pending.get(c));
      pending.delete(c);
    }
    pending.set(c, setTimeout(() => { forget(); c.close(); }, 12000));
    c.on('error', () => { forget(); c.close(); });
    c.on('close', forget);
    c.once('data', msg => {
      if (closed || !pending.has(c)) return;
      if (link) { c.send('full'); return; }
      forget();
      if (msg !== 'hello:stick') { c.close(); return; }
      link = c;
      deadline(12000);
      watchLink(c);
      c.once('data', ack => {
        if (closed) return;
        if (ack === 'ack') begin(msg.slice(6));
        else finish(LOST);
      });
      c.send('welcome:' + skin);
    });
  }

  function watchLink(c) {
    c.on('close', () => finish(LOST));
    c.on('error', () => finish(LOST));
  }

  function join(roomId) {
    link = peer.connect(roomId, { label: LABEL, serialization: 'raw', reliable: true });
    watchLink(link);
    link.once('open', () => link.send('hello:' + skin));
    link.once('data', msg => {
      if (closed) return;
      if (msg === 'full') return finish('Peli on jo täynnä.');
      if (msg !== 'welcome:fist') return finish(LOST);
      link.send('ack');
      if (!closed) begin(msg.slice(8));
    });
  }

  async function start() {
    if (!validSkin(skin)||skin!==(host?'fist':'stick')) return finish('Virheellinen hahmo.');
    if (!host && (typeof code !== 'string' || !/^[a-zA-Z]{6}$/.test(code.trim()))) {
      return finish('Tarkista pelikoodi.');
    }
    deadline(20000);
    const { Peer } = await import('peerjs');
    if (closed) return;
    const room = host ? randomLetters(6) : code.trim().toUpperCase();
    const roomId = `${LABEL}-${room}`;
    peer = new Peer(host ? roomId : `${LABEL}-guest-${randomLetters(16)}`, peerOptions());
    peer.on('error', error => {
      if (error.type === 'peer-unavailable') {
        if (!host && !ready) finish('Peliä ei löytynyt. Tarkista pelikoodi.');
      } else if (error.type === 'unavailable-id') finish('Pelikoodi on varattu. Yritä uudelleen.');
      else if (error.type === 'browser-incompatible') finish('Selain ei tue verkkopeliä.');
      else if (error.type !== 'webrtc' || !host) finish(SERVER);
    });
    peer.on('disconnected', () => finish(SERVER));
    peer.on('close', () => finish(SERVER));
    peer.on('call', call => call.close());
    peer.on('connection', incoming);
    peer.once('open', () => {
      if (closed) return;
      if (host) {
        deadline(180000);
        onCode?.(room);
      } else join(roomId);
    });
  }

  // Even validation errors are asynchronous so the caller owns the handle first.
  queueMicrotask(() => { if (!closed) start().catch(() => finish(SERVER)); });
  return { sendState, sendInput, sendPause, close: () => finish() };
}