// Keeps the last four seconds from the microphone and hands a fresh reading to the engine every few seconds.
import { session } from './sound.js';
export async function ears(on, { opts = () => ({}), meter = () => {}, every = 2000 } = {}) {
  session('play-and-record'); let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { session('auto'); throw e; }
  const ac = new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
  const src = ac.createMediaStreamSource(st), ring = new Float32Array(Math.ceil(ac.sampleRate * 4)); let at = 0, full = 0, busy = false, dead = false;
  const take = x => { let s = 0; for (const v of x) { ring[at] = v; at = (at + 1) % ring.length; s += v * v; } full += x.length; meter(Math.sqrt(s / x.length)); };
  try { await ac.audioWorklet.addModule(new URL('./tap.js', import.meta.url)); const n = new AudioWorkletNode(ac, 'tap', { numberOfOutputs: 1 }); n.port.onmessage = e => take(e.data); src.connect(n); n.connect(ac.destination); }
  catch { const p = ac.createScriptProcessor(4096, 1, 1); p.onaudioprocess = e => take(e.inputBuffer.getChannelData(0)); src.connect(p); p.connect(ac.destination); }
  const w = new Worker(new URL('./reader.js', import.meta.url), { type: 'module' }); w.onmessage = e => { busy = false; if (!dead && e.data.live) on(e.data.live); }; w.onerror = () => { busy = false; };
  const iv = setInterval(() => { if (busy || full < ring.length) return; busy = true; const x = new Float32Array(ring.length); x.set(ring.subarray(at)); x.set(ring.subarray(0, at), ring.length - at); w.postMessage({ x, fs: ac.sampleRate, opts: opts() }, [x.buffer]); }, every);
  let lock; const wake = () => navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}), back = () => { if (!document.hidden && !dead) { wake(); ac.resume(); } }; wake(); document.addEventListener('visibilitychange', back);
  return { stop() { dead = true; clearInterval(iv); document.removeEventListener('visibilitychange', back); lock?.release?.(); st.getTracks().forEach(t => t.stop()); w.terminate(); ac.close(); session('auto'); } };
}
