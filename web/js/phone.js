// The page a phone opens from the QR code. It listens, works out each reading here, and sends only the numbers.
import { t, paint, toggle } from './i18n.js';
import { guest, CODE } from './link.js';
import { ears } from './mic.js';
import { fields, wire } from './live.js';
const $ = q => document.querySelector(q), code = location.hash.slice(1), o = { bearing: '6205', rpm: 1440 }; let mic = null, link = null, state = 'wait', n = 0, err = '';
const bars = new Float32Array(40);
function draw() {
  paint(); if (!CODE.test(code)) { $('#m').innerHTML = `<h1>${t('ph_bad')}</h1><p>${t('ph_bad_p')}</p><a class="btn" href="index.html">${t('open')}</a>`; return; }
  $('#m').innerHTML = mic ? `<h1>${t('ph_on')}</h1><p>${t('ph_on_p')}</p><div class="meter" aria-hidden="true">${'<i></i>'.repeat(40)}</div><p class="st" id="st" data-s="${state}" role="status"><i></i><span></span></p><button class="btn line" id="go">${t('ph_stop')}</button><p class="quiet">${t('ph_priv')}</p>` : `<h1>${t('ph_title')}</h1><ol><li>${t('ph_1')}</li><li>${t('ph_2')}</li><li>${t('ph_3')}</li></ol>${fields(o)}<button class="btn" id="go">${t('ph_go')}</button>${err ? `<p role="alert">${t(err)}</p>` : ''}<p class="quiet">${t('ph_priv')}</p>`;
  if (!mic) wire($('#m'), o); else say(); $('#go').onclick = () => mic ? stop() : start();
}
const say = () => { const e = $('#st'); if (!e) return; e.dataset.s = state; e.lastElementChild.textContent = t('ph_s_' + state, { n }); };
async function start() { err = ''; $('#go').disabled = true; try { mic = await ears(async m => { if (await link?.send(m)) { n++; say(); } }, { opts: () => ({ ...o, kind: 'sound' }), meter: v => { bars.copyWithin(0, 1); bars[39] = v; const k = Math.max(.02, ...bars); document.querySelectorAll('.meter i').forEach((e, i) => { e.style.transform = `scaleY(${Math.max(.03, bars[i] / k * .92)})`; }); } }); } catch { err = 'mic_no'; return draw(); } draw(); try { link = await guest(code, s => { state = s; say(); }); if (!mic) stop(); } catch { state = 'error'; say(); } }
function stop() { mic?.stop(); link?.close(); mic = link = null; state = 'wait'; n = 0; draw(); }
addEventListener('pagehide', () => link?.close()); addEventListener('lang', draw); $('#lang').onclick = toggle; draw();
