import { t, paint, toggle, inr, dow, lang } from './i18n.js';
import { synth } from './engine/signal.js';
import { hear, hush } from './sound.js';
import { load, state } from './model.js';
import { FAIL } from './engine/scenario.js';
import { Film } from './film.js';
import { HOTS } from './hots.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth <= 760;
/* on wide screens the sound card and the price list sit inside the text panel, so nothing covers anything */
const seat = () => { const w = !phone(), c = $$('.ch'), s = $('.stage'); for (const [q, i] of [['#probe', 1], ['#hint', 1], ['#cal', 4]]) { const e = $(q), to = w ? c[i] : s; if (e.parentElement !== to) to.append(e); } }; seat(); addEventListener('resize', seat);
/* ---- words and figures ---- */
const wave = { knock: x => Math.exp(-(x % 30) / 5) * Math.cos((x % 30) * 1.3) };
const icons = [
  () => { let d = ''; for (let x = 0; x <= 240; x++) d += (x ? 'L' : 'M') + x + ' ' + (42 - 32 * wave.knock(x)).toFixed(1); return `<path d="${d}" fill="none" stroke="#fff" stroke-width="2.4"/>`; },
  () => [1, 2, 3, 4].map(i => `<rect x="${i * 54 - 22}" y="${6 + i * 11}" width="7" height="${74 - i * 11}" fill="#fff"/><path d="M${i * 54 - 18.5} 0V84" stroke="#fff" stroke-dasharray="3 5"/>`).join(''),
  () => '<path d="M0 74C70 72 104 62 132 40L240 2V50L132 46Z" fill="#fff" opacity=".22"/><path d="M0 74C70 72 104 62 132 42L240 24" fill="none" stroke="#fff" stroke-width="3"/><path d="M0 14H240" stroke="#fff" stroke-width="2" stroke-dasharray="6 6"/>',
  () => [62, 58, 18, 50, 60, 72, 80].map((h, i) => `<rect x="${i * 34 + 2}" y="${84 - h}" width="26" height="${h}" rx="3" fill="${i === 2 ? '#f7bd12' : '#fff'}" opacity="${i === 2 ? 1 : .4}"/>`).join('')];
let bench, st, ONSET = 9;
async function words() {
  paint(); $('#p1').textContent = t('p1', { d: 20 });
  $('#steps').innerHTML = icons.map((f, i) => `<li><svg viewBox="0 0 240 84" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${f()}</svg><h3>${t('hw' + (i + 1))}</h3><p>${t('hw' + (i + 1) + 'p')}</p></li>`).join('');
  if (bench) { const h = bench.heldOut, b = h.byType.ball; $('#nums').innerHTML = [[`${h.detected}/${h.faulty}`, t('pr1')], [`${h.typeRight}/${h.faulty}`, t('pr2')], [h.falseAlarms, t('pr3', { n: h.healthy })]].map(([n, s]) => `<div><dt>${s}</dt><dd>${n}</dd></div>`).join(''); $('#weak').textContent = t('pr_weak', { a: b.right, b: b.n }); }
  if (st?.plan) { const D = st.plan.days.slice(0, 11), m = Math.max(...D.map(d => d.expected)); months(); $('#cal ol').innerHTML = D.map(d => `<li class="${d.day === st.plan.best.day ? 'best' : d.risk > .1 ? 'hot' : ''}"><span>${dow(d.dow)}</span><i style="scale:${Math.max(.02, d.expected / m)} 1"></i><span>${inr(d.expected)}</span></li>`).join(''); }
}
/** One worn bearing, two endings. Days and prices come from the same engine as the app. */
function months() {
  const b = st.plan.best, now = 20, fix = Math.min(FAIL - 1, now + b.day), wear = ONSET, W = 30, seg = (a, z, c, l) => `<i class="${c}" style="flex:${z - a} 0 0"><span>${l}</span></i>`;
  const row = (name, cost, c, bar) => `<div class="mr ${c}"><h3>${name}</h3><strong>${inr(cost)}</strong><div class="mb">${bar}</div></div>`;
  $('#months').innerHTML = row(t('m_a'), st.plan.broken, 'bad', seg(0, wear, 'run', t('m_run')) + seg(wear, FAIL, 'wear', t('m_wear')) + seg(FAIL, W + 2, 'stop', t('m_stop'))) + row(t('m_b'), b.expected, 'good', seg(0, wear, 'run', t('m_run')) + seg(wear, fix, 'known', t('m_known')) + seg(fix, fix + .8, 'fix', '') + seg(fix + .8, W + 2, 'run after', t('m_fix', { d: dow(b.dow) }))) + `<p class="ms">${t('m_save', { a: inr(st.plan.broken - b.expected) })}</p>`;
}
addEventListener('lang', words); $('#lang').onclick = toggle; words();
const menu = $('#menu'); addEventListener('click', e => { if (menu.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
Promise.all([fetch('data/cwru-result.json').then(r => r.json()), load()]).then(([b]) => { bench = b; st = state('bearing', 20); if (st.f.onset) ONSET = Math.round(st.f.onset); words(); });
let S0 = 0, SH = 1, solid = false; const measure = () => { const s = $('#home'); S0 = s.offsetTop; SH = s.offsetHeight; }; measure(); addEventListener('resize', measure); addEventListener('scroll', () => { const on = scrollY > SH - 80; if (on !== solid) $('#top').classList.toggle('solid', solid = on); }, { passive: true });

/* ---- the scroll film ---- */
const N = 6, chs = $$('.ch'), story = $('#home'); $('#dots').innerHTML = chs.map((_, i) => `<a href="#" tabindex="-1" data-i="${i}"></a>`).join('');
$('#dots').onclick = e => { const i = e.target.dataset?.i; if (i == null) return; e.preventDefault(); scrollTo({ top: story.offsetTop + (story.offsetHeight - innerHeight) * i / (N - 1), behavior: still ? 'auto' : 'smooth' }); };
const film = window.film = new Film($('#gl'), { phone: phone() }), hold = u => { u = Math.min(1, Math.max(0, (u - .2) / .6)); return u; };
let ch = -1, x = 0, raf = 0, last = 0; const prog = () => Math.min(1, Math.max(0, (scrollY - S0) / (SH - innerHeight))) * (N - 1);
function chapter(v) { const i = Math.round(v); if (i === ch) return; ch = i; chs.forEach((c, k) => c.classList.toggle('on', k === i)); $$('#dots a').forEach((a, k) => a.classList.toggle('on', k === i)); $('#cal').classList.toggle('on', i === 4); $('.stage').classList.toggle('clear', i === 3); $('#hint').style.visibility = i === 1 ? '' : 'hidden'; if (i !== 1) quiet(); else setTimeout(() => { if (ch === 1 && !cur) show('front'); }, 500); }
/** Runs only while the picture is catching up with the scroll, then stops. */
function run(now) { const t = prog(), dt = Math.max(.004, Math.min(.05, (now - last) / 1000)); last = now; x = still ? Math.round(t) : x + (t - x) * (1 - Math.exp(-dt * 9)); if (Math.abs(t - x) < .002) x = t; const i = Math.min(N - 2, Math.floor(x)); film.to(i + hold(x - i)); film.life(t); if (x !== t) raf = requestAnimationFrame(run); else raf = film.settle() ? requestAnimationFrame(run) : 0; }
const kick = () => { chapter(prog()); if (!raf) { last = performance.now(); raf = requestAnimationFrame(run); } }; addEventListener('scroll', kick, { passive: true }); addEventListener('resize', () => { place(); }); 

/* ---- touch a part, hear it ---- */
const FS = 12000, sig = {}; const signal = r => sig[r] ??= (() => { const o = { front: { outer: .3 }, motor: { noise: .02 }, coupling: { noise: .03, unbalance: .04 }, pump: { cavitation: .05, noise: .05 } }[r] || {}, y = synth({ fs: FS, n: 24000, seed: 9, ...o }); if (r === 'motor') for (let i = 0; i < y.length; i++) y[i] += .16 * Math.sin(2 * Math.PI * 100 * i / FS) + .05 * Math.sin(2 * Math.PI * 200 * i / FS); return y; })();
let cur = null, held = false, wave1 = 0; const probe = $('#probe'), cv = probe.querySelector('canvas'), g = cv.getContext('2d'), lead = $('#leader');
function quiet() { held = false; cur = null; probe.classList.remove('on'); lead.style.opacity = 0; hush(); $('#hush').hidden = true; }
$('#hush').onclick = () => { quiet(); show('front'); };
/** Picture coordinates (0..1) to the screen, the way the film is cropped to fill it. */
const spot = r => { const p = HOT[r], W = $('#gl').clientWidth, H = $('#gl').clientHeight, s = Math.max(W / film.iw, H / film.ih); return { x: (W - film.iw * s) / 2 + p[0] * film.iw * s, y: (H - film.ih * s) * film.top + p[1] * film.ih * s, k: film.ih * s }; };
const HOT = phone() ? HOTS.p : HOTS.d;
function show(r) { if (r === cur) return; cur = r; if (!r) return quiet(); probe.querySelector('b').textContent = t('pt_' + r); probe.querySelector('span').textContent = t('s_' + r) + ' ' + t('sim') + '.'; probe.classList.toggle('bad', r === 'front'); probe.classList.add('on'); lead.style.opacity = 1; place(); if (!wave1) { wave1 = 1; requestAnimationFrame(trace); } }
function place() { if (!cur) return; const a = spot(cur), b = $('#gl').getBoundingClientRect(); if (phone()) probe.style.transform = 'translate(14px,112px)'; else probe.style.transform = ''; const r = (phone() ? probe : chs[1]).getBoundingClientRect(), k = probe.getBoundingClientRect(), sx = phone() ? Math.min(r.right - b.left - 20, Math.max(r.left - b.left + 20, a.x)) : r.right - b.left, sy = phone() ? r.bottom - b.top : k.top - b.top + k.height / 2, col = cur === 'front' ? '#d63c0f' : '#1b2422', [l, c] = lead.children; l.setAttribute('d', `M${sx} ${sy}L${a.x} ${a.y}`); l.setAttribute('stroke', col); c.setAttribute('cx', a.x); c.setAttribute('cy', a.y); c.setAttribute('fill', col); }
let tick = 0; function trace(now) { if (!cur || ch !== 1 || document.hidden) { wave1 = 0; return; } requestAnimationFrame(trace); if (now - tick < 32) return; tick = now; const s = signal(cur), n = 1100, o = still ? 0 : Math.floor(now * 1.6) % (s.length - n); g.clearRect(0, 0, 576, 108); g.beginPath(); for (let i = 0; i < 576; i += 2) g.lineTo(i, 54 - Math.max(-52, Math.min(52, s[o + Math.floor(i / 576 * n)] * 62))); g.strokeStyle = cur === 'front' ? '#d63c0f' : '#1b2422'; g.lineWidth = 2.4; g.stroke(); }
const gl = $('#gl'), hit = e => { if (ch !== 1) return null; const b = gl.getBoundingClientRect(); let r = null, m = .17; for (const k in HOT) { const a = spot(k), d = Math.hypot(e.clientX - b.left - a.x, (e.clientY - b.top - a.y) * 1.1) / a.k / (HOT[k][2] || 1); if (d < m) { m = d; r = k; } } return r; };
gl.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || held) return; const r = hit(e); gl.style.cursor = r ? 'pointer' : ''; if (r) show(r); });
gl.addEventListener('click', e => { const r = hit(e); if (!r) return; show(r); held = true; $('#hush').hidden = false; hear(signal(r), FS).catch(() => {}); });
addEventListener('lang', () => { const r = cur; cur = null; if (r) show(r); });
kick(); window.ready = true;
