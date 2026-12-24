// "Why it thinks so": the readings behind today's answer, and why each other cause was turned down.
import { t } from './i18n.js';
const n1 = x => x.toFixed(1);
/** A slice of a spectrum with the rates we expect marked on it. */
function lines(sp, to, marks, label) {
  const W = 370, H = 104, B = H - 20, n = Math.floor(to / sp.df), a = Array.from(sp.amp.slice(2, n)), m = Math.max(...a) || 1; let d = '';
  a.forEach((v, i) => { d += `${i ? 'L' : 'M'}${((i + 2) / n * W).toFixed(1)} ${(B - v / m * (B - 16)).toFixed(1)}`; });
  return `<figure><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${label}">${marks.map(([f, s]) => `<path d="M${f / to * W} 14V${B}" stroke="#b8320a" stroke-width="7" opacity=".17"/><text x="${f / to * W}" y="${H - 4}" text-anchor="middle">${s}</text>`).join('')}<path d="M0 ${B}H${W}" stroke="#8b9a91"/><path d="${d}" fill="none" stroke="#16241c" stroke-width="1.7" stroke-linejoin="round"/></svg><figcaption>${label}</figcaption></figure>`;
}
const bands = (r, base) => { const W = 370, H = 104, B = H - 20, up = r.analysis.bandE.map((e, i) => Math.max(0, e - base.bandE[i])), m = Math.max(12, ...up); return `<figure><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('wy_g3')}">${up.map((v, i) => `<rect x="${i * W / 8 + 3}" y="${B - v / m * (B - 8)}" width="${W / 8 - 6}" height="${Math.max(1.5, v / m * (B - 8))}" rx="2" fill="${i > 1 ? '#b8320a' : '#16241c'}"/>`).join('')}<path d="M0 ${B}H${W}" stroke="#8b9a91"/><text x="0" y="${H - 4}">0 kHz</text><text x="${W}" y="${H - 4}" text-anchor="end">${r.analysis.fs / 2000} kHz</text></svg><figcaption>${t('wy_g3')}</figcaption></figure>`; };
/** s = the machine's state, r = that day's diagnosis, base = the healthy baseline. */
export function whyHtml(s, r, base) {
  const c = r.cause, L = r.ladders, T = r.tones, fr = r.rpm / 60;
  const graph = c === 'misalign' || c === 'unbalance' ? lines(r.analysis.raw, 100, [[fr, t('wy_1x')], [2 * fr, t('wy_2x')]], t('wy_g2')) : c === 'cavitation' ? bands(r, base) : lines(r.analysis.env[L.outer.band], 300, [1, 2, 3].map(k => [T.bpfo * k, n1(T.bpfo * k)]), t(c === 'healthy' ? 'wy_g0' : 'wy_g1'));
  const main = { outer: t('wy_outer', { a: n1(L.outer.at.f), b: n1(T.bpfo) }), misalign: t('wy_mis', { a: n1(r.v2), b: n1(base.v2) }), cavitation: t('wy_cav', { a: Math.round(r.hfUp) }), healthy: t('wy_ok') }[c] || '';
  const grown = s.card.level - s.all[0].level, facts = [main, c !== 'healthy' && grown > 3 ? t('wy_grow', { x: Math.round(10 ** (grown / 20)) }) : '', t(s.card.temp - 41 > 4 ? 'wy_hot' : 'wy_cool', { a: Math.round(s.card.temp) })].filter(Boolean);
  const said = { healthy: t('wy_c_ok', { a: n1(r.shift) }), outer: t('wy_c_rate', { a: n1(T.bpfo), b: Math.max(0, Math.round(L.outer.s)) }), inner: t('wy_c_rate', { a: n1(T.bpfi), b: Math.max(0, Math.round(L.inner.s)) }), ball: t('wy_c_rate', { a: n1(2 * T.bsf), b: Math.max(0, Math.round(L.ball.s)) }), misalign: t('wy_c_mm', { a: n1(r.v2) }), unbalance: t('wy_c_mm1', { a: n1(r.v1) }), cavitation: t('wy_c_hiss', { a: Math.max(0, Math.round(r.hfUp)) }) };
  return `<div class="why"><button class="btn line" id="whyx">${t('back')}</button><h1>${t('wy_title')}</h1>${graph}<ul>${facts.map(f => `<li>${f}</li>`).join('')}</ul><h2>${t('wy_fit')}</h2><ol>${r.ranked.map((q, i) => `<li class="${i ? '' : 'top'}"><span>${t('wy_n_' + q.cause)}</span><i style="--w:${Math.min(1, Math.max(.015, q.score / 30)).toFixed(3)}"></i><small>${said[q.cause]}</small></li>`).join('')}</ol>${r.sure ? '' : `<p>${t('wy_unsure')}</p>`}<p class="quiet">${t('wy_note')}</p></div>`;
}
