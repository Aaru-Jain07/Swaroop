// Joins a phone (or a sensor) to the twin on another screen. The two devices find each other through ntfy.sh, a free public
// message relay, then talk directly. Every message is locked with a key that exists only in the QR code, so the relay cannot read it.
import { valid } from './engine/live.js';
const RELAY = () => globalThis.SW_RELAY || 'https://ntfy.sh', C = globalThis.crypto, b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const CODE = /^([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{22})$/;
export const newCode = () => b64(C.getRandomValues(new Uint8Array(12))) + '.' + b64(C.getRandomValues(new Uint8Array(16)));
let around = false;
/** Hands one message to the relay. Some networks refuse to post there directly, so our own server passes it on instead. */
export async function drop(topic, body, headers = {}) {
  if (!around) try { const r = await fetch(`${RELAY()}/${topic}`, { method: 'POST', body, headers, signal: AbortSignal.timeout(6000) }); if (r.ok) return; } catch {}
  const r = await fetch('/api/relay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic, body }), signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error('relay ' + r.status); around = true;
}
export async function pipe(code) {
  const m = CODE.exec(code); if (!m) throw new Error('bad code'); const key = await C.subtle.importKey('raw', un(m[2]), 'AES-GCM', false, ['encrypt', 'decrypt']), url = `${RELAY()}/swaroop-${m[1]}`;
  return { url,
    async seal(o) { const iv = C.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(o)))), a = new Uint8Array(12 + d.length); a.set(iv); a.set(d, 12); return b64(a); },
    async open(s) { try { const a = un(s); return JSON.parse(new TextDecoder().decode(await C.subtle.decrypt({ name: 'AES-GCM', iv: a.subarray(0, 12) }, key, a.subarray(12)))); } catch { return null; } },
    async post(o) { const s = await this.seal(o); if (globalThis.window) return drop('swaroop-' + m[1], s, { Cache: 'no', Firebase: 'no' }); const r = await fetch(url, { method: 'POST', body: s, headers: { Cache: 'no', Firebase: 'no' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('relay ' + r.status); } };
}
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
const listen = (p, on, state) => { const es = new EventSource(p.url + '/sse'); es.onopen = () => state?.('open'); es.onerror = () => state?.('error'); es.onmessage = async e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.event && m.event !== 'message') return; const o = await p.open(m.message || ''); if (o) on(o); }; return es; };
/** The screen with the twin. on(reading), state('open' | 'error' | 'joined' | 'direct' | 'left') */
export async function host(code, on, state = () => {}) {
  const p = await pipe(code); let pc, dead = false; const take = m => { if (!dead && valid(m)) on(m); };
  const es = listen(p, async o => { if (dead) return; try {
    if (o.hello) { state('joined'); if (!globalThis.RTCPeerConnection) return; pc?.close(); const me = pc = new RTCPeerConnection(ICE), ch = me.createDataChannel('r'); ch.onopen = () => state('direct'); ch.onmessage = async e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.bye) return state('left'); take(m); }; await me.setLocalDescription(await me.createOffer()); await gathered(me); if (me === pc && !dead) await p.post({ offer: me.localDescription.sdp, to: o.hello }); }
    else if (o.answer && pc?.signalingState === 'have-local-offer') await pc.setRemoteDescription({ type: 'answer', sdp: o.answer });
    else if (o.bye) state('left'); else take(o.r); } catch (e) { console.warn('link', e.message); } }, state);
  return { close() { dead = true; es.close(); pc?.close(); } };
}
/** The phone. Sends directly when it can; through the relay, less often, when it cannot. state('direct' | 'relay' | 'error') */
export async function guest(code, state = () => {}) {
  const p = await pipe(code), me = newCode().slice(0, 8); let pc, ch, dead = false, tries = 0, sent = 0, timer;
  const hello = async () => { clearTimeout(timer); if (dead || ch?.readyState === 'open') return; try { await p.post({ hello: me }); if (tries) state('relay'); } catch { state('error'); } tries++; timer = setTimeout(hello, Math.min(60000, 7000 * tries)); };
  const es = listen(p, async o => { if (dead || !o.offer || o.to !== me || ch?.readyState === 'open') return; try { pc?.close(); const now = pc = new RTCPeerConnection(ICE); now.ondatachannel = e => { ch = e.channel; const up = () => { tries = 0; state('direct'); }; ch.onopen = up; if (ch.readyState === 'open') up(); ch.onclose = () => { if (!dead && now === pc) { ch = null; hello(); } }; }; await now.setRemoteDescription({ type: 'offer', sdp: o.offer }); await now.setLocalDescription(await now.createAnswer()); await gathered(now); if (now === pc && !dead) await p.post({ answer: now.localDescription.sdp }); } catch (e) { console.warn('link', e.message); } });
  await new Promise(r => { es.addEventListener('open', r, { once: true }); setTimeout(r, 4000); }); hello();
  return { async send(m) { if (dead) return false; if (ch?.readyState === 'open') { ch.send(JSON.stringify(m)); return true; } if (performance.now() - sent < 20000 && sent) return false; sent = performance.now(); try { await p.post({ r: m }); return true; } catch { state('error'); return false; } },
    close() { dead = true; clearTimeout(timer); try { ch?.readyState === 'open' ? ch.send('{"bye":1}') : p.post({ bye: 1 }).catch(() => {}); } catch {} es.close(); setTimeout(() => pc?.close(), 300); } };
}
