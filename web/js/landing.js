import { t, paint, toggle, inr, dow, lang } from './i18n.js';
import { synth } from './engine/signal.js';
import { hear, hush } from './sound.js';
import { load, state } from './model.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth <= 760;
/* ---- words and figures ---- */
const wave = { knock: x => Math.exp(-(x % 30) / 5) * Math.cos((x % 30) * 1.3) };
const icons = [
  () => { let d = ''; for (let x = 0; x <= 240; x++) d += (x ? 'L' : 'M') + x + ' ' + (42 - 32 * wave.knock(x)).toFixed(1); return `<path d="${d}" fill="none" stroke="#16241c" stroke-width="2.4"/>`; },
  () => [1, 2, 3, 4].map(i => `<rect x="${i * 54 - 22}" y="${6 + i * 11}" width="7" height="${74 - i * 11}" fill="#16241c"/><path d="M${i * 54 - 18.5} 0V84" stroke="#16241c" stroke-dasharray="3 5"/>`).join(''),
  () => '<path d="M0 74C70 72 104 62 132 40L240 2V50L132 46Z" fill="#16241c" opacity=".22"/><path d="M0 74C70 72 104 62 132 42L240 24" fill="none" stroke="#16241c" stroke-width="3"/><path d="M0 14H240" stroke="#16241c" stroke-width="2" stroke-dasharray="6 6"/>',
  () => [62, 58, 18, 50, 60, 72, 80].map((h, i) => `<rect x="${i * 34 + 2}" y="${84 - h}" width="26" height="${h}" rx="3" fill="#16241c" opacity="${i === 2 ? 1 : .28}"/>`).join('')];
let bench, st;
async function words() {
  paint(); $('#p1').textContent = t('p1', { d: 20 });
  $('#steps').innerHTML = icons.map((f, i) => `<li><svg viewBox="0 0 240 84" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${f()}</svg><h3>${t('hw' + (i + 1))}</h3><p>${t('hw' + (i + 1) + 'p')}</p></li>`).join('');
  if (bench) { const h = bench.heldOut, b = h.byType.ball; $('#nums').innerHTML = [[`${h.detected}/${h.faulty}`, t('pr1')], [`${h.typeRight}/${h.faulty}`, t('pr2')], [h.falseAlarms, t('pr3', { n: h.healthy })]].map(([n, s]) => `<div><dt>${s}</dt><dd>${n}</dd></div>`).join(''); $('#weak').textContent = t('pr_weak', { a: b.right, b: b.n }); }
  if (st?.plan) { const D = st.plan.days.slice(0, 11), m = Math.max(...D.map(d => d.expected)); $('#cal ol').innerHTML = D.map(d => `<li class="${d.day === st.plan.best.day ? 'best' : d.risk > .1 ? 'hot' : ''}"><span>${dow(d.dow)}</span><i style="scale:${Math.max(.02, d.expected / m)} 1"></i><span>${inr(d.expected)}</span></li>`).join(''); }
}
addEventListener('lang', words); $('#lang').onclick = toggle; words();
Promise.all([fetch('data/cwru-result.json').then(r => r.json()), load()]).then(([b]) => { bench = b; st = state('bearing', 20); words(); });
addEventListener('scroll', () => $('#top').classList.toggle('solid', scrollY > $('#home').offsetHeight - 80), { passive: true });

/* ---- the machine ---- */
const K = [
  { cam: [1.0, .74, 2.1], at: [.06, .36, 0], xray: 0, explode: 0, sketch: 0, glow: .25, room: 1, bg: '#cfd8d4', shift: [-.19, -.04] },
  { cam: [4.9, 1.75, 4.3], at: [-1.5, .5, -3.6], xray: 0, explode: 0, sketch: 0, glow: .5, room: 1, bg: '#cfd8d4', shift: [-.17, -.05] },
  { cam: [.95, .62, 1.55], at: [.14, .28, 0], xray: 1, explode: 0, sketch: 0, glow: .75, room: .36, bg: '#c4cfca', shift: [-.24, -.06] },
  { cam: [1.5, 1.1, 3.95], at: [.2, .36, 0], xray: 0, explode: .92, sketch: .47, glow: .5, room: 0, bg: '#ffb300', shift: [-.11, -.15] },
  { cam: [-.75, .8, 2.7], at: [.25, .3, 0], xray: 0, explode: 0, sketch: 0, glow: .2, room: .6, bg: '#cfd8d4', shift: [-.03, -.17] },
  { cam: [-1.9, 1.2, 3.3], at: [1.6, .55, -1.6], xray: 0, explode: 0, sketch: 0, glow: 0, room: 1, bg: '#cfd8d4', shift: [-.1, -.06] },
];
const chs = $$('.ch'), story = $('#home'), N = K.length; $('#dots').innerHTML = K.map((_, i) => `<a href="#" tabindex="-1" data-i="${i}"></a>`).join('');
$('#dots').onclick = e => { const i = e.target.dataset?.i; if (i == null) return; e.preventDefault(); scrollTo({ top: story.offsetTop + (story.offsetHeight - innerHeight) * i / (N - 1), behavior: still ? 'auto' : 'smooth' }); };
let ch = -1; const prog = () => Math.min(1, Math.max(0, (scrollY - story.offsetTop) / (story.offsetHeight - innerHeight))) * (N - 1);
function chapter(x) { const i = Math.round(x); if (i === ch) return; ch = i; chs.forEach((c, k) => c.classList.toggle('on', k === i)); $$('#dots a').forEach((a, k) => a.classList.toggle('on', k === i)); $('#cal').classList.toggle('on', i === 4); $('.stage').classList.toggle('clear', i === 3); $('#hint').style.visibility = i === 0 ? '' : 'hidden'; if (i !== 0) { quiet(); } }
addEventListener('scroll', () => chapter(prog()), { passive: true });

const FS = 12000, REG = { front: ['brgAOuter', 'brgABalls', 'brgAInner', 'housing', 'sensor'], coupling: ['coupling', 'guard'], pump: ['casing', 'impeller', 'cover', 'seal', 'brgBOuter', 'brgBBalls', 'brgBInner', 'pumpShaft'], pipe: ['pipes', 'riser'], base: ['base'] };
const region = p => Object.keys(REG).find(k => REG[k].includes(p)) || 'motor', anchor = { front: ['housing', .07], motor: ['frame', .1], coupling: ['guard', .06], pump: ['casing', .02] };
const sig = {}; const signal = r => sig[r] ??= (() => { const o = { front: { outer: .3 }, motor: { noise: .02 }, coupling: { noise: .03, unbalance: .04 }, pump: { cavitation: .05, noise: .05 } }[r] || {}, x = synth({ fs: FS, n: 24000, seed: 9, ...o }); if (r === 'motor') for (let i = 0; i < x.length; i++) x[i] += .16 * Math.sin(2 * Math.PI * 100 * i / FS) + .05 * Math.sin(2 * Math.PI * 200 * i / FS); return x; })();
let tw, cur = null, held = false, want = null; const probe = $('#probe'), cv = probe.querySelector('canvas'), g = cv.getContext('2d'), lead = $('#leader');
function quiet() { held = false; cur = null; probe.classList.remove('on'); lead.style.opacity = 0; hush(); $('#hush').hidden = true; }
$('#hush').onclick = () => { quiet(); };
function show(r) { if (r === cur) return; cur = r; if (!r) { probe.classList.remove('on'); lead.style.opacity = 0; return; } probe.querySelector('b').textContent = t('pt_' + r); probe.querySelector('span').textContent = t('s_' + r) + ' ' + t('sim') + '.'; probe.classList.toggle('bad', r === 'front'); probe.classList.add('on'); lead.style.opacity = 1; tw.needs = 3; }
function place(now) {
  if (!cur || ch !== 0) return; const [p, up] = anchor[cur], a = tw.project(p, up), W = tw.w, w = probe.offsetWidth, h = probe.offsetHeight; let x = phone() ? 14 : Math.min(W - w - 60, Math.max(W * .42, a.x - w - 30)), y = phone() ? 112 : Math.max(92, Math.min(a.y - h - 90, 130));
  probe.style.transform = `translate(${x}px,${y}px)`; const sx = Math.min(x + w - 20, Math.max(x + 20, a.x)), col = cur === 'front' ? '#d63c0f' : '#16241c'; lead.firstElementChild.setAttribute('d', `M${sx} ${y + h}L${a.x} ${a.y}`); lead.firstElementChild.setAttribute('stroke', col); lead.lastElementChild.setAttribute('cx', a.x); lead.lastElementChild.setAttribute('cy', a.y); lead.lastElementChild.setAttribute('fill', col);
  const s = signal(cur), n = 1100, o = still ? 0 : Math.floor(now * 1.6) % (s.length - n); g.clearRect(0, 0, 576, 108); g.beginPath(); for (let i = 0; i < 576; i++) { const v = s[o + Math.floor(i / 576 * n)]; g.lineTo(i, 54 - Math.max(-52, Math.min(52, v * 62))); } g.strokeStyle = col; g.lineWidth = 2.4; g.stroke();
}
import('./twin/twin.js').then(async ({ Twin }) => {
  const THREE = await import('three'); tw = window.tw = new Twin($('#gl')); tw.sketch(); tw.v.room = 1; const c1 = new THREE.Color(), c2 = new THREE.Color(), sm = u => { u = Math.min(1, Math.max(0, (u - .22) / .56)); return u * u * (3 - 2 * u); }, L = (a, b, f) => a + (b - a) * f, V = (a, b, f) => a.map((v, i) => L(v, b[i], f));
  tw.setFault('brgAOuter', 0); let x = prog(), last = -1; chapter(x);
  const apply = (dt) => {
    const target = prog(); x = still ? Math.round(target) : x + (target - x) * (1 - Math.exp(-dt * 7)); if (Math.abs(target - x) < .0008) x = target; const i = Math.min(N - 2, Math.floor(x)), f = sm(x - i), A = K[i], B = K[i + 1];
    const ph = phone(), key = x + '|' + ph + tw.w; if (key === last) return; last = key; const out = ph ? 1.16 : 1;
    const at = V(A.at, B.at, f), cam = V(A.cam, B.cam, f).map((v, k) => at[k] + (v - at[k]) * out); tw.cam.position.set(...cam); tw.at.set(...at); tw.shift = ph ? [0, .17] : V(A.shift, B.shift, f); tw.lens();
    let sk = L(A.sketch, B.sketch, f); if (i === 2) sk = Math.min(1, f * 1.6) - Math.max(0, f - .62) * 1.4; for (const k of ['xray', 'explode', 'glow', 'room']) { tw.t[k] = tw.v[k] = L(A[k], B[k], f); } tw.t.sketch = tw.v.sketch = Math.max(0, Math.min(1, sk));
    c1.set(A.bg).lerp(c2.set(B.bg), f); tw.tint(c1); tw.rpm = Math.max(0, 1 - 1.6 * tw.v.explode); tw.room.status(x > .45 && x < 1.5 ? (x > 1.02 ? 2 : 1) : 0); tw.r.shadowMap.needsUpdate = true; tw.needs = 3;
  };
  tw.on.frame = (dt, now) => { apply(dt); place(now); };
  const gl = $('#gl'), hit = e => { const h = ch === 0 && tw.pick(e.clientX, e.clientY); const r = h && region(h.part); return r && anchor[r] ? r : null; }; let busy = 0;
  gl.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || held || performance.now() - busy < 60) return; busy = performance.now(); const r = hit(e); if (r) show(r); });
  gl.addEventListener('click', e => { const r = hit(e); if (!r) return quiet(); show(r); held = true; $('#hush').hidden = false; hear(signal(r), FS).catch(() => {}); });
  addEventListener('lang', () => { const r = cur; cur = null; if (r) show(r); });
  setTimeout(() => { if (!cur && ch === 0) show('front'); }, 700); window.ready = true;
}).catch(e => { console.error(e); $('#gl').innerHTML = '<img src="img/hero.webp" alt="" style="width:100%;height:100%;object-fit:cover">'; window.ready = 'no3d'; });
