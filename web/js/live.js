// "Connect a real machine": a phone, a sensor or this device's microphone moves the twin while you watch.
import { t } from './i18n.js';
import { qrcode } from '../vendor/qrcode.js';
import { Track, LEARN } from './engine/live.js';
import { BEARINGS } from './engine/bearing.js';
import { host, newCode } from './link.js';
import { all, find, save, rename, strip } from './history.js';
const $ = q => document.querySelector(q), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const PARTS = { outer: 'brgAOuter', inner: 'brgAInner', ball: 'brgABalls', misalign: 'coupling', unbalance: 'coupling', cavitation: 'impeller' };
const qr = s => { const q = qrcode(0, 'M'); q.addData(s); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); };
const free = () => { const n = all().map(m => m.name); for (let i = 1; ; i++) { const s = t('lv_name', { n: i }); if (!n.includes(s)) return s; } };
/** Bearing number and speed, so a knock can be matched to a part. */
export const fields = o => `<div class="two f"><div class="fld"><label for="l-b">${t('bearing')}</label><select id="l-b">${Object.keys(BEARINGS).map(b => `<option ${b === o.bearing ? 'selected' : ''}>${b}</option>`).join('')}</select></div><div class="fld"><label for="l-r">${t('rpm')}</label><input id="l-r" type="number" min="200" max="6000" value="${o.rpm}" inputmode="numeric"></div></div>`;
export const wire = (root, o) => { root.querySelector('#l-b').onchange = e => o.bearing = e.target.value; root.querySelector('#l-r').onchange = e => { o.rpm = Math.min(6000, Math.max(200, +e.target.value || 1440)); e.target.value = o.rpm; }; };
export function live(A) {
  let L = null, src = null, tick = 0, turn = 0; const o = { bearing: '6205', rpm: 1440 }, phone = matchMedia('(pointer:coarse)').matches;
  function begin(name, via) { const old = name && find(name); L = { name: name || free(), via, link: via === 'mic' ? 'mic' : 'wait', track: new Track(old?.normal || null), at: 0, savedAt: 0, savedAs: '' }; clearInterval(tick); tick = setInterval(() => { if (L?.at && Date.now() - L.at > 24000 && !L.late) { L.late = true; A.paint(); } }, 4000); }
  function take(m) {
    if (!L) return; const first = !L.at; L.at = Date.now(); L.late = false; const s = L.track.add(m, L.at); if (L.link === 'left') L.link = 'joined';
    if (first) { const d = $('#dlg'); if (d.open && d.querySelector('.lvd')) d.close(); A.show(); }
    if (['normal', 'changed', 'fault', 'stopped'].includes(s.phase)) { const as = s.phase + (s.part || ''); if (as !== L.savedAs || L.at - L.savedAt > 30000) { L.kept = save(L.name, L.track.normal, { t: L.at, p: s.phase, c: s.part, up: s.up, far: s.far }); L.savedAs = as; L.savedAt = L.at; } } A.paint();
  }
  const shut = () => { src?.stop?.(); src?.close?.(); src = null; };
  function end(quiet) { if (!L) return; turn++; shut(); clearInterval(tick); L = null; if (!quiet) A.ended(); }
  async function mic(name) { const me = ++turn; const { ears } = await import('./mic.js'); try { const e = await ears(take, { opts: () => ({ ...o, kind: 'sound' }) }); if (me !== turn) return e.stop(); shut(); begin(name, 'mic'); src = e; $('#dlg').close(); A.show(); A.paint(); } catch (e) { console.warn(e); A.toast(t('mic_no')); } }
  async function wait(name) { const me = ++turn, code = newCode(), url = new URL('phone.html#' + code, location.href).href; begin(name, 'phone'); paint(url, code); const say = k => { const e = $('#lv-say'); if (e) e.textContent = t(k); };
    try { const h = await host(code, m => me === turn && take(m), s => { if (me !== turn || !L) return; if (s === 'open') say('lv_wait'); else if (s === 'error') { if (!L.at) say('lv_norelay'); } else { L.link = s; if (s !== 'left') say('lv_joined'); if (L.at) A.paint(); } }); if (me !== turn) return h.close(); src = h; } catch (e) { console.warn(e); say('lv_norelay'); } }
  function paint(url, code) {
    const d = $('#dlg'), api = location.origin + '/api/live';
    d.innerHTML = `<div class="in lvd"><h2>${t('lv_title')}</h2><p>${t('lv_p')}</p><div class="lvq"><a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${t('lv_scan')}">${qr(url)}</a><div><ol><li>${t('lv_1')}</li><li>${t('lv_2')}</li><li>${t('lv_3')}</li></ol><p id="lv-say" class="say2" role="status">${t('lv_wait')}</p></div></div><div class="acts"><button class="btn ${phone ? '' : 'line'}" id="lv-mic">${t('lv_mic')}</button><button class="btn line" id="lv-cp">${t('lv_copy')}</button><button class="btn line" id="lv-x">${t('close')}</button></div><details><summary>${t('lv_set')}</summary>${fields(o)}</details><details><summary>${t('lv_sensor')}</summary><p>${t('lv_sensor_p')}</p><pre>POST ${esc(api)}\n{"link": "${esc(code)}",\n "samples": [ ... ], "fs": 12000,\n "bearing": "6205", "rpm": 1440}</pre></details></div>`;
    wire(d, o); const name = L.name; if (!d.open) d.showModal(); $('#lv-mic').onclick = () => mic(name); $('#lv-x').onclick = () => d.close(); $('#lv-cp').onclick = () => navigator.clipboard?.writeText(url).then(() => A.toast(t('copied'))).catch(() => {});
    d.onclose = () => { d.onclose = null; if (L && !L.at && L.via === 'phone') end(true); };
  }
  return {
    get on() { return !!L && (!!L.at || L.via === 'mic'); }, get state() { return L?.track.state; }, end,
    open(name) { A.clear(); end(true); wait(typeof name === 'string' ? name : ''); },
    title() { const s = L.track.state; return L.link === 'left' || L.late ? t('lv_lost') : s.phase === 'learn' ? t('lv_t_learn') : s.phase === 'wait' ? t('lv_t_wait') : s.phase === 'fault' ? t('d_' + s.part) : t('lv_t_' + s.phase); },
    line() { const s = L.track.state; return L.link === 'left' || L.late ? t('lv_lost_p') : s.phase === 'learn' ? t('lv_p_learn', { a: s.got, b: LEARN }) : s.phase === 'wait' ? t('lv_p_wait') : s.phase === 'fault' ? (() => { const q = s.m.l[['outer', 'inner', 'ball'].indexOf(s.part)]; return q ? t('lv_p_fault', { a: q[1].toFixed(1), b: q[2].toFixed(1) }) : t('lv_p_part'); })() : t('lv_p_' + s.phase); },
    side() { const s = L.track.state, ok = s.up != null, h = 90, e = s.m?.e;
      return `<div class="lv"><p class="lvb" data-p="${L.late || L.link === 'left' ? 'lost' : s.phase}"><i></i>${t('lv_now')}, ${esc(L.name)}</p><h1>${this.title()}</h1><p>${this.line()}</p>${ok ? `<div class="two"><div><strong class="big ${s.phase === 'fault' || s.phase === 'changed' ? 'hot' : ''}">${s.far.toFixed(1)}</strong><span>${t('lv_far')}</span></div><div><strong class="big">${s.up > 0 ? '+' : ''}${s.up.toFixed(1)}</strong><span>${t('lv_up')}</span></div></div><div><div class="ch-h">${t('lv_chart')}<span>${t('lv_count', { n: L.track.n })}</span></div>${strip(L.track.last.slice(-60).map((q, i, a) => ({ far: q.far, p: i === a.length - 1 ? s.phase : q.raw === 'fault' && !(a[i - 1]?.raw === 'fault' || a[i + 1]?.raw === 'fault') ? (q.far > s.wide ? 'changed' : 'normal') : q.raw })), s.wide, 370, 84)}</div>` : ''}${e ? `<div><div class="ch-h">${t('spec')}</div><svg viewBox="0 0 370 ${h + 18}" width="100%" role="img" aria-label="${t('spec')}"><path d="M0 ${h}${e.map((v, i) => `L${(i / 59 * 370).toFixed(1)} ${(h - v / 99 * (h - 8)).toFixed(1)}`).join('')}L370 ${h}Z" fill="#1b2422"/><text x="0" y="${h + 15}">0</text><text x="370" y="${h + 15}" text-anchor="end">${s.m.top}</text></svg></div>` : ''}<div class="fld"><label for="lv-n">${t('lv_called')}</label><input id="lv-n" type="text" maxlength="40" value="${esc(L.name)}"></div><div class="acts"><button class="btn" id="lv-stop">${t('lv_stop')}</button><button class="btn line" id="lv-re">${t('lv_re')}</button></div><p class="quiet">${t(L.via === 'mic' ? 'lv_n_mic' : L.link === 'direct' ? 'lv_n_direct' : 'lv_n_relay')} ${t('lv_note')}</p></div>`; },
    wire(el) { const n = el.querySelector('#lv-n'); if (n) n.onchange = () => { const v = n.value.trim(); if (!v || v === L.name) return; if (find(L.name) && !rename(L.name, v)) { n.value = L.name; return A.toast(t('lv_taken')); } if (!find(L.name) && find(v)) { n.value = L.name; return A.toast(t('lv_taken')); } L.name = v; A.paint(); }; el.querySelector('#lv-stop').onclick = () => end(); el.querySelector('#lv-re').onclick = () => { L.track = new Track(); A.paint(); }; },
    /** What the 3D should do: which part lights up, how strongly, whether the shaft turns, and the hall's lamp. */
    pose() { const s = L.track.state, gone = L.late || L.link === 'left', f = !gone && s.phase === 'fault'; return { part: f ? PARTS[s.part] : null, sev: f ? .85 : 0, run: !gone && s.phase !== 'stopped' && s.phase !== 'wait', lamp: s.phase === 'stopped' || gone ? 2 : f || s.phase === 'changed' ? 1 : 0, text: this.title(), board: { level: f ? 2 : s.phase === 'changed' ? 1 : s.phase === 'stopped' || gone ? 3 : 0, text: t('lv_s_' + (gone ? 'stopped' : s.phase)), days: L.track.last.slice(-40).map(q => Math.min(1, Math.max(.02, q.far / (3 * (s.wide || 4.5))))) } }; },
  };
}
