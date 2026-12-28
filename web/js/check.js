// "Check a real machine": microphone, WAV or CSV in, the same engine out. Nothing leaves the device.
import { session } from './sound.js';
import { t } from './i18n.js';
import { diagnose } from './engine/diagnose.js';
import { BEARINGS } from './engine/bearing.js';
import { rms } from './engine/dsp.js';
import { to12k } from './engine/live.js';
import { panel } from './history.js';
const o = { bearing: '6205', rpm: 1440, rate: 12000 }; let last = null, src = null;
const REAL = [['real-outer', 'sm1', 3.1013], ['real-inner', 'sm2', 1.5076], ['real-healthy', 'sm3', .2408]];
export { to12k };
export function parseCsv(txt) { const v = []; for (const line of txt.split(/\r?\n/)) { const c = line.split(/[,;\t ]+/).filter(Boolean).map(Number).filter(Number.isFinite); if (c.length) v.push(c[c.length - 1]); } return Float32Array.from(v); }
/** A sound file has no units, so the size-based checks (mm/s) are switched off by scaling it to a quiet machine. */
function read(x, fs, kind) { const q = to12k(x, fs); if (q.x.length < 8192) return { err: 'short' }; let y = q.x; if (kind === 'sound') { const r = rms(y) || 1; y = y.map(v => v / r * .04); } const d = diagnose(y.subarray(0, 60000), q.fs, { bearing: o.bearing, rpm: o.rpm, rpmTol: .03 }); return { d, kind, fs: q.fs }; }
export function checkPage(v, toast, live) {
  v.innerHTML = `<header><h1>${t('c_title')}</h1><p>${t('c_sub')}</p></header><div class="cols"><div class="stack" id="out"></div><div class="box"><div class="fld"><label for="k-b">${t('bearing')}</label><select id="k-b">${Object.keys(BEARINGS).map(b => `<option ${b === o.bearing ? 'selected' : ''}>${b}</option>`).join('')}</select></div><div class="fld"><label for="k-r">${t('rpm')}</label><input id="k-r" type="number" min="200" max="6000" value="${o.rpm}" inputmode="numeric"></div><button class="btn" id="k-rec">${t('rec')}</button><button class="btn line" id="k-f">${t('file')}</button><input id="k-file" type="file" accept=".wav,.mp3,.m4a,.ogg,.webm,.csv,.txt,audio/*" hidden><div class="fld"><label for="k-h">${t('rate')}</label><input id="k-h" type="number" min="1000" max="100000" value="${o.rate}" inputmode="numeric"></div><strong>${t('samples')}</strong><div class="acts">${REAL.map(r => `<button class="btn line" data-r="${r[0]}">${t(r[1])}</button>`).join('')}</div><p class="quiet">${t('cwru')}</p></div></div><section class="hist" id="hist"></section>`; panel(v.querySelector('#hist'), live);
  const q = s => v.querySelector(s), show = r => { last = r; q('#out').innerHTML = r.err ? `<p>${t(r.err)}</p>` : result(r); }, redo = () => { if (src) show(read(...src)); };
  q('#k-b').onchange = e => { o.bearing = e.target.value; redo(); }; q('#k-r').onchange = e => { o.rpm = Math.min(6000, Math.max(200, +e.target.value || 1440)); redo(); }; q('#k-h').onchange = e => { o.rate = +e.target.value || 12000; };
  const real = async (id, set = true) => { const r = REAL.find(z => z[0] === id), b = new Int16Array((await fetch('../data/' + id + '.wav').then(z => z.arrayBuffer())).slice(44)), x = Float32Array.from(b, z => z / 32767 * r[2]); if (set) { o.bearing = '6205'; o.rpm = 1750; q('#k-b').value = '6205'; q('#k-r').value = 1750; } src = [x, 12000, 'accel']; show(read(...src)); };
  v.querySelectorAll('[data-r]').forEach(b => b.onclick = () => real(b.dataset.r));
  const decode = async buf => { const ac = new (window.AudioContext || window.webkitAudioContext)(); try { const a = await ac.decodeAudioData(buf); return [a.getChannelData(0), a.sampleRate]; } finally { ac.close(); } };
  q('#k-f').onclick = () => q('#k-file').click(); q('#k-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { if (/\.(csv|txt)$/i.test(f.name)) { const x = parseCsv(await f.text()); if (!x.length) throw 0; src = [x, o.rate, 'accel']; } else src = [...await decode(await f.arrayBuffer()), 'sound']; show(read(...src)); } catch { show({ err: 'bad_file' }); } e.target.value = ''; };
  q('#k-rec').onclick = async () => { let st; session('play-and-record'); try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { session('auto'); return toast(t('mic_no')); }
    const ac = new AudioContext(), n = ac.createMediaStreamSource(st), p = ac.createScriptProcessor(4096, 1, 1), buf = [], b = q('#k-rec'); let left = 5; b.disabled = true; b.textContent = t('recing', { n: left }); p.onaudioprocess = e => buf.push(new Float32Array(e.inputBuffer.getChannelData(0))); n.connect(p); p.connect(ac.destination);
    const iv = setInterval(() => { if (--left > 0) { b.textContent = t('recing', { n: left }); return; } clearInterval(iv); st.getTracks().forEach(z => z.stop()); const x = new Float32Array(buf.length * 4096); buf.forEach((c, i) => x.set(c, i * 4096)); const fs = ac.sampleRate; ac.close(); session('auto'); b.disabled = false; b.textContent = t('rec'); src = [x, fs, 'sound']; show(read(...src)); }, 1000); };
  if (last) show(last); else real('real-outer');
}
function result({ d, kind }) {
  const B = { outer: ['t_out', d.tones.bpfo], inner: ['t_in', d.tones.bpfi], ball: ['t_ball', 2 * d.tones.bsf] }, win = d.ladders[d.cause] ? d.cause : null, best = Object.keys(B).sort((a, b) => d.ladders[b].s - d.ladders[a].s)[0], sp = d.analysis.env[d.ladders[win || best].band];
  const W = innerWidth < 900 ? 360 : 720, H = innerWidth < 900 ? 170 : 210, fm = d.tones.bpfi * 3.25, n = Math.min(sp.amp.length, Math.ceil(fm / sp.df)); let m = 0; for (let k = 6; k < n; k++) m = Math.max(m, sp.amp[k]); const X = f => f / fm * W, P = []; for (let px = 0; px < W; px += 1.5) { let v = 0; for (let k = Math.max(6, Math.floor(px / W * n)); k <= Math.ceil((px + 1.5) / W * n) && k < n; k++) v = Math.max(v, sp.amp[k]); P.push(`${px.toFixed(1)} ${(H - v / m * (H - 30)).toFixed(1)}`); }
  const marks = win ? [1, 2, 3].map(k => `<path d="M${X(B[win][1] * k)} 20V${H}" stroke="#d63c0f" stroke-width="9" opacity=".2"/><text x="${X(B[win][1] * k)}" y="14" text-anchor="middle" style="fill:#b8320a">${t(B[win][0])} ×${k}</text>`).join('') : '';
  const title = d.sure ? t('d_' + d.cause) : t('d_unsure'), f = win && d.ladders[win];
  return `<div><h2 style="font-size:34px">${title}</h2><p style="margin-top:10px;color:var(--soft)">${!d.sure ? t('d_unsure_p', { x: t('d_' + d.ranked.find(r => r.cause !== 'healthy').cause) }) : win ? t('found', { a: f.at.f.toFixed(1), b: B[win][1].toFixed(1) }) : ''}</p></div>
  <div><div class="ch-h" style="margin-bottom:8px">${t('spec')}</div><svg viewBox="0 0 ${W} ${H + 22}" width="100%" role="img" aria-label="${t('spec')}">${marks}<path d="M0 ${H}L${P.join('L')}L${W} ${H}Z" fill="#16241c"/><text x="0" y="${H + 18}">0</text><text x="${W}" y="${H + 18}" text-anchor="end">${Math.round(fm)} ${t('spec_x')}</text></svg></div>
  <div class="ladder">${Object.keys(B).map(k => `<div class="${k === win ? 'win' : ''}"><b>${t(B[k][0])}</b><i style="width:${Math.max(3, d.ladders[k].s / 30 * 100)}%"></i><small>${t('above', { n: d.ladders[k].s.toFixed(0) })}</small></div>`).join('')}</div>${kind === 'sound' ? `<p class="quiet">${t('d_mic')}</p>` : ''}`;
}
