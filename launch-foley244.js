import {launchFoleySamples} from './launch-foley-samples233.js';

// Independent transfer-only sound layer. Neither the lift nor the existing
// launch/speech audio is routed through these gains.
export const STEP_METRES = .80;
// World navigation is accelerated (4 m/s). Keep audible human walking cadence
// independent of that acceleration, without changing the player movement.
export const MIN_STEP_INTERVAL = .53;
export function windGainAtHeight(height) {
  if (!Number.isFinite(height) || height <= 50) return 0;
  const fade = Math.min(1, (height - 50) / 3);
  const rise = Math.min(1, (height - 50) / 75);
  return fade * fade * (3 - 2 * fade) * (.10 + .15 * rise);
}

function makeBuffer(ctx, sample) {
  const [sampleRate, channels, encoded] = sample;
  const raw = atob(encoded);
  const frames = raw.length / (2 * channels);
  if (!Number.isInteger(frames) || frames < 1) throw new Error('Ungültige PCM-Audiodaten');
  const buffer = ctx.createBuffer(channels, frames, sampleRate);
  for (let c = 0; c < channels; c++) {
    const out = buffer.getChannelData(c);
    for (let i = 0, p = c * 2; i < frames; i++, p += 2 * channels) {
      const v = raw.charCodeAt(p) | (raw.charCodeAt(p + 1) << 8);
      out[i] = (v >= 32768 ? v - 65536 : v) / 32768;
    }
  }
  return buffer;
}

export function createTransferFoley(engine) {
  let ctx = null, buffers = null, windBuffer = null, windSource = null, windGain = null;
  let distance = 0, closed = false, windTarget = 0, requestedWind = 0, failedContext = null;
  let resumePending = false, lastStepTime = -Infinity;
  const sources = new Map();
  const last = {concrete: -1, plate: -1, grate: -1};
  const counts = {concrete: 0, plate: 0, grate: 0};
  const gainBySurface = {concrete: .56, plate: .65, grate: .56};

  function clearNodes() {
    for (const [source, gain] of sources) {
      source.onended = null;
      try { source.stop(); } catch {}
      source.disconnect();
      gain.disconnect();
    }
    sources.clear();
    if (windSource) {
      try { windSource.stop(); } catch {}
      windSource.disconnect();
      windGain.disconnect();
      windSource = windGain = null;
    }
    windTarget = 0;
  }

  function ensureAudio() {
    if (closed) return false;
    const candidate = engine.audio?.ctx;
    if (!candidate || candidate.state === 'closed') return false;
    if (candidate === ctx && buffers) return true;
    if (candidate === failedContext) return false;
    clearNodes();
    ctx = candidate;
    lastStepTime = -Infinity;
    buffers = windBuffer = null;
    try {
      const bank = {};
      for (const kind of Object.keys(last)) bank[kind] = launchFoleySamples[kind].map(sample => makeBuffer(ctx, sample));
      windBuffer = makeBuffer(ctx, launchFoleySamples.wind);
      buffers = bank;
      console.info('[Raketen-Zwischenlevel] Schritt- und Windgeräusche v2.44 bereit.');
      return true;
    } catch (error) {
      failedContext = candidate;
      console.warn('[Raketen-Zwischenlevel] Audiodaten konnten nicht initialisiert werden:', error);
      return false;
    }
  }

  // Browser activation may be granted after the asynchronous level import.
  // Reuse the lab's own AudioContext, but never capture a permanently null one.
  function onGesture() {
    if (closed) return;
    try {
      if (!engine.audio?.ctx) engine.audio?.unlock?.();
      if (!ensureAudio()) return;
      if (ctx.state !== 'running' && typeof ctx.resume === 'function' && !resumePending) {
        resumePending = true;
        Promise.resolve(ctx.resume()).then(() => {
          resumePending = false;
          if (!closed) syncWind();
        }, error => {
          resumePending = false;
          console.warn('[Raketen-Zwischenlevel] Audio noch nicht freigegeben:', error);
        });
      } else syncWind();
    } catch (error) {
      console.warn('[Raketen-Zwischenlevel] Audio-Aktivierung:', error);
    }
  }

  const eventTarget = typeof window !== 'undefined' ? window : null;
  eventTarget?.addEventListener('pointerdown', onGesture, true);
  eventTarget?.addEventListener('keydown', onGesture, true);
  eventTarget?.addEventListener('touchstart', onGesture, true);
  ensureAudio();

  function play(kind) {
    if (!ensureAudio() || ctx.state !== 'running' || !buffers[kind]?.length) return false;
    if (ctx.currentTime - lastStepTime + 1e-9 < MIN_STEP_INTERVAL) return false;
    const pool = buffers[kind];
    let i = Math.floor(Math.random() * pool.length);
    if (i === last[kind]) i = (i + 1) % pool.length;
    last[kind] = i;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = pool[i];
    source.playbackRate.value = .97 + .06 * Math.random();
    gain.gain.value = gainBySurface[kind] * (.91 + .18 * Math.random());
    source.connect(gain);
    gain.connect(ctx.destination);
    sources.set(source, gain);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    lastStepTime = ctx.currentTime;
    counts[kind]++;
    return true;
  }

  // Resolve each actual footfall position, including when crossing two surfaces.
  // No steps from lift travel, a vehicle ride, jumping or blocked movement.
  function walkSegment(x0, z0, x1, z1, surfaceAt) {
    if (closed) return;
    const dx = x1 - x0, dz = z1 - z0;
    const metres = Math.hypot(dx, dz);
    if (!Number.isFinite(metres) || metres > 2) { distance = 0; return; }
    if (metres <= 0) return;
    const needed = Math.max(0, STEP_METRES - distance);
    const total = distance + metres;
    if (total + 1e-9 < STEP_METRES) { distance = total; return; }
    // Never queue missed footfalls. At accelerated speed hold just one due
    // step until the cadence allows it, then choose the CURRENT surface.
    const k = needed > 0 ? Math.min(1, needed / metres) : 1;
    if (play(surfaceAt(x0 + dx * k, z0 + dz * k))) {
      distance = needed > 0 ? Math.min(STEP_METRES, Math.max(0, total - STEP_METRES)) : 0;
    } else distance = STEP_METRES;
  }

  function syncWind() {
    if (closed) return;
    if (requestedWind > 0 && (!ensureAudio() || ctx.state !== 'running')) return;
    if (!windSource && requestedWind > 0) {
      windSource = ctx.createBufferSource();
      windGain = ctx.createGain();
      windSource.buffer = windBuffer;
      windSource.loop = true;
      windGain.gain.value = 0;
      windSource.connect(windGain);
      windGain.connect(ctx.destination);
      windSource.start();
      windTarget = 0;
    }
    if (windGain && ((requestedWind === 0) !== (windTarget === 0) || Math.abs(requestedWind - windTarget) > .0001)) {
      windTarget = requestedWind;
      windGain.gain.setTargetAtTime(windTarget, ctx.currentTime, .25);
    }
  }

  return {
    walkSegment,
    wind(height) { requestedWind = windGainAtHeight(height); syncWind(); },
    reset() { distance = 0; },
    get status() { return {audioState: ctx?.state ?? 'unavailable', ready: !!buffers, stepCounts: {...counts}, windTarget}; },
    dispose() {
      if (closed) return;
      closed = true;
      eventTarget?.removeEventListener('pointerdown', onGesture, true);
      eventTarget?.removeEventListener('keydown', onGesture, true);
      eventTarget?.removeEventListener('touchstart', onGesture, true);
      clearNodes();
      buffers = windBuffer = ctx = null;
    }
  };
}
