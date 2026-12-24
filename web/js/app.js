import { t, raw, paint, toggle, inr, dow, lang } from './i18n.js';
import { load, state, today } from './model.js';
import { signalAt, readDay, FS, SCENARIOS, FAIL, END } from './engine/scenario.js';
import { COSTS, repairDays } from './engine/plan.js';
import { optimise, habit, TARIFF, duty, lifeGain } from './engine/process.js';
import { STEPS, offsets } from './engine/repair.js';
import { hear, hush } from './sound.js';
import { checkPage } from './check.js';
import { assistant } from './assistant.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = { get: k => { try { return JSON.parse(localStorage.getItem('sw-' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('sw-' + k, JSON.stringify(v)); } catch {} } };
export const S = { id: 'bearing', day: 17, mode: 'xray', costs: { ...COSTS, ...(store.get('costs') || {}) }, pick: null, run: { perDay: 620, tank: 180, eve: 10.2, sun: 6.6 }, step: -1, ok: false, st: null };
let tw = null, bench, life, playing = false, sound = false;
export const cur = () => S.st = state(S.id, S.day, S.costs);
const toast = m => { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 4200); };
export const when = n => n === 1 ? t('tomorrow') : t('in_days', { n });

/* ---------- machine page ---------- */
const PART = { bearing: 'pt_front', align: 'pt_coupling', suction: 'pt_pump' };
function sideHtml(s) {
  const c = s.cause, live = s.phase === 'ok' || s.phase === 'done' || s.phase === 'early' ? null : readDay(S.id, S.day), f = s.f;
  const title = { ok: 't_ok', done: 't_done', early: 't_early' }[s.phase] || 't_' + c, why = { ok: 'w_ok', done: 'w_done', early: 'w_early', fail: 'w_urgent' }[s.phase] || 'w_' + c;
  let ev = [s.card.vel.toFixed(1), t('ev_ok', { x: '2.8' })];
  if (live) ev = c === 'outer' ? [live.ladders.outer.at.f.toFixed(1), t('ev_outer', { x: live.tones.bpfo.toFixed(1) })] : c === 'misalign' ? [live.v2.toFixed(1), t('ev_misalign', { x: s.base.v2.toFixed(1) })] : ['+' + live.hfUp.toFixed(0), t('ev_cavitation')];
  const left = f.ready && live ? `${Math.max(0, Math.round(f.p10))}–${Math.max(1, Math.round(f.p90))}` : null, b = s.plan?.best;
  return `<div><h1>${t(title)}</h1><p>${t(why)}</p></div>
  <div class="two"><div><strong class="big ${left ? 'hot' : ''}">${left ?? '—'}</strong><span>${left ? t('days_left') : s.phase === 'wear' || s.phase === 'early' ? t('days_wait') : t('days_left').split(',')[0]}</span></div><div><strong class="big">${ev[0]}</strong><span>${ev[1]}</span></div></div>
  <div><div class="ch-h">${t('trend')}<span>${s.card.temp.toFixed(0)} °C</span></div>${trend(s)}</div>
  ${b ? `<div class="best"><div><strong>${t('best', { day: dow(b.dow) + ', ' + when(b.day) })}</strong> ${t('best_c', { a: inr(b.expected), b: inr(s.plan.broken) })}</div><a class="btn" href="#plan">${t('see_plan')}</a></div>` : ''}`;
}
function trend(s) {
  const W = 370, H = 112, x = d => d / END * W, lo = s.all[0].level - 3, hi = s.limit + 3, y = v => H - 22 - (v - lo) / (hi - lo) * (H - 34), seen = s.all.filter(c => c.d <= S.day);
  let fan = ''; if (s.f.ready && s.phase !== 'ok') { const n = S.day, a = s.f.now, e = q => Math.min(END, n + q), v = q => Math.min(s.limit, a + (s.limit - a) * (e(q) - n) / Math.max(q, .01)); fan = `<path d="M${x(n)} ${y(a)}L${x(e(s.f.p10))} ${y(v(s.f.p10))}L${x(e(s.f.p90))} ${y(v(s.f.p90))}Z" fill="#d63c0f" opacity=".2"/><path d="M${x(n)} ${y(a)}L${x(e(s.f.p50))} ${y(v(s.f.p50))}" stroke="#d63c0f" stroke-width="2" stroke-dasharray="4 4"/>`; }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('trend')}"><path d="M0 ${y(s.limit)}H${W}" stroke="#b8320a" stroke-width="1.5" stroke-dasharray="5 5"/><text x="0" y="${y(s.limit) + 17}" style="fill:#b8320a">${t('limit')}</text>${fan}<path d="${seen.map((c, i) => (i ? 'L' : 'M') + x(c.d).toFixed(1) + ' ' + y(c.level).toFixed(1)).join('')}" fill="none" stroke="#16241c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(S.day)}" cy="${y(s.card.level)}" r="5" fill="#16241c"/><text x="0" y="${H - 2}">${t('day', { d: 0 })}</text><text x="${W}" y="${H - 2}" text-anchor="end">${t('day', { d: END })}</text></svg>`;
}
const bounds = () => { const c = S._all[S.id] ??= (() => { let w = 0, f = 0; for (let d = 0; d < FAIL; d += .5) { const p = state(S.id, d, S.costs).phase; if (!w && p === 'wear') w = d; if (!f && p === 'fail') f = d; } return [w, f || FAIL - 4]; })(); return c; }; S._all = {};
function machine() {
  const s = cur(); $('#story').innerHTML = sideHtml(s); $('#day').value = S.day; $('#dayo').textContent = t('day', { d: Math.floor(S.day) }); $('#day').setAttribute('aria-valuetext', t('day', { d: S.day }));
  const [w, f] = bounds(), seg = [[w, '#7fa58b', 'st_ok'], [f - w, '#e6992f', 'st_wear'], [FAIL - f, '#d63c0f', 'st_fail'], [END - FAIL, '#7fa58b', 'st_done']], narrow = innerWidth < 900;
  $('#track').innerHTML = seg.map(q => `<i style="flex:${q[0]};background:${q[1]}"></i>`).join(''); $('#marks').innerHTML = seg.map((q, i) => `<span style="flex:${q[0]} 0 0;${i === 3 ? 'text-align:right;direction:rtl' : ''}">${narrow && i > 1 ? '' : t(q[2])}</span>`).join('');
  $('#sc').innerHTML = Object.keys(SCENARIOS).map(k => `<button data-s="${k}" aria-pressed="${k === S.id}">${t('sc_' + k)}</button>`).join('');
  $$('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === S.mode));
  if (tw && S.step < 0) { const on = s.phase !== 'ok' && s.phase !== 'done'; tw.setFault(SCENARIOS[S.id].part, on ? .25 + .6 * s.sev : 0, S.day < FAIL ? SCENARIOS[S.id].heat(S.day) : 0); tw.rpm = 1; $('#tag').textContent = t(PART[S.id]); $('#tag').classList.toggle('on', on && S.mode !== 'apart'); }
  if (sound) hear(signalAt(S.id, S.day, 24000), FS); ask?.sync();
}
export function setDay(d) { S.day = Math.max(0, Math.min(END, d)); machine(); }
export function setMode(m) { S.mode = m; tw?.mode(m); if (m === 'apart') tw?.goto([1.5, 1.15, 3.3], [.32, .36, 0]); else if (tw && tw.v.explode > .5) home(); machine(); }
const home = () => tw?.goto(innerWidth < 900 ? [.95, .72, 1.75] : [.82, .62, 1.5], [.13, .28, 0]);
export function setScenario(id) { S.id = id; S.ok = false; S.pick = null; const at = { bearing: [.13, .28, 0], align: [0, .28, 0], suction: [.36, .28, 0] }[id]; tw?.goto([at[0] + .68, .6, 1.4], at); machine(); }
export function listen(on = !sound) { sound = on; $('#listen').setAttribute('aria-pressed', on); $('#listen').firstElementChild.textContent = t(on ? 'stop' : 'listen'); if (on) hear(signalAt(S.id, S.day, 24000), FS).catch(() => {}); else hush(); }
function play(on = !playing) { playing = on; $('#play').innerHTML = on ? '<svg width="18" height="20" viewBox="0 0 18 20"><path d="M2 1h5v18H2zM11 1h5v18h-5z" fill="#fff"/></svg>' : '<svg width="20" height="22" viewBox="0 0 20 22"><path d="M4 2l14 9-14 9z" fill="#fff"/></svg>'; $('#play').setAttribute('aria-label', t(on ? 'pause' : 'play')); if (on && S.day >= END) S.day = 0; }
setInterval(() => { if (!playing || document.hidden) return; if (S.day >= END) return play(false); setDay(S.day + .5); }, 420);

/* ---------- guided repair ---------- */
function stepCard(i) { const st = STEPS[i]; return `<div class="pg" style="grid-template-columns:repeat(${STEPS.length},1fr)">${STEPS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><small>${t('step', { i: i + 1, n: STEPS.length })}</small><h2>${t('g_' + st.id)}</h2><p>${t('g_' + st.id + '_p')}</p><div class="r"><button class="btn line" data-g="back">${t(i ? 'back' : 'close')}</button><button class="btn" data-g="next">${t(i === STEPS.length - 1 ? 'finish' : 'next')}</button></div>`; }
export function guide(i) {
  if (i >= STEPS.length) { S.step = -1; S.day = FAIL + 1; S.mode = 'real'; }
  else S.step = i < 0 ? -1 : i;
  const on = S.step >= 0; document.body.classList.toggle('guiding', on); $('#guide').hidden = !on; $('#modes').hidden = on; if (tw) { tw.off = on ? offsets(S.step) : {}; tw.shift = !on ? [0, 0] : innerWidth < 900 ? [0, .17] : [.15, .1]; tw.lens(); }
  if (on) { S.id = 'bearing'; if (S.day < 14 || S.day >= FAIL) S.day = 20; const st = STEPS[S.step]; $('#guide').innerHTML = stepCard(S.step); if (tw) { tw.mode('real'); tw.setFault('brgAOuter', st.fixed ? 0 : .8, 0); tw.rpm = st.home ? 1 : 0; tw.goto(st.cam, st.at); } $('#tag').classList.remove('on'); }
  else { $('#guide').innerHTML = ''; tw?.mode(S.mode); home(); machine(); }
  if (!$('#xrui').hidden) xrPaint();
}
document.addEventListener('click', e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) guide(S.step + (g === 'next' ? 1 : -1)); });

/* ---------- repair plan ---------- */
const slider = (id, label, v, min, max, step, show) => `<div class="fld"><label for="${id}">${label}<b id="${id}-o">${show}</b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const job = (s, d) => { const date = new Date(); date.setDate(date.getDate() + d.day); const n = date.toLocaleDateString(lang() === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long' }); return `${t('sc_' + S.id)}\n${t('t_' + s.cause)}\n${dow(d.dow)}, ${n}\n${t('part')}: ${S.id === 'bearing' ? '6205' : S.id === 'align' ? t('pt_coupling') : t('pt_pump')}, ${inr(S.costs.part)}\n${t('days_left')}: ${Math.round(s.f.p10)}–${Math.round(s.f.p90)}`; };
function plan() {
  const v = $('#v-plan'), s = cur(); if (!s.plan) { v.innerHTML = `<header><h1>${t('pl_none')}</h1><p>${t('pl_none_p')}</p></header><a class="btn" href="#machine">${t('a_machine')}</a>`; return; }
  const d = s.plan.days.find(x => x.day === S.pick) || s.plan.best, D = s.plan.days.slice(0, innerWidth < 900 ? 10 : 14), m = Math.max(...D.map(x => x.expected)), c = S.costs;
  v.innerHTML = `<header><h1>${t('pl_title', { day: dow(d.dow), when: when(d.day) })}</h1><p>${t('pl_sub', { a: inr(d.expected), b: inr(s.plan.broken) })}</p></header><div class="cols"><div class="stack">
  <div><h2 style="margin-bottom:18px">${t('pl_chart')}</h2><div class="days">${D.map(x => `<button data-d="${x.day}" class="${x.day === d.day ? 'sel' : x.risk > .1 ? 'hot' : ''}" aria-pressed="${x.day === d.day}" aria-label="${dow(x.dow)}, ${when(x.day)}, ${inr(x.expected)}, ${t('risk', { p: Math.round(x.risk * 100) })}" title="${t('risk', { p: Math.round(x.risk * 100) })}"><em>${x.expected >= 1000 ? '₹' + (x.expected / 1000).toFixed(x.expected < 9950 ? 1 : 0) + 'k' : inr(x.expected)}</em><i style="height:${Math.max(2, x.expected / m * 66)}%"></i><span>${dow(x.dow).slice(0, lang() === 'hi' ? 9 : 3).replace('वार', '')}</span></button>`).join('')}</div><p class="quiet" style="margin-top:14px">${dow(d.dow)}: ${t('risk', { p: Math.round(d.risk * 100) })}${d.cut ? '. ' + t('cut') : ''}</p></div>
  <div class="box leaf"><h2>${t('job')}</h2><div class="note" id="note">${esc(job(s, d))}</div>${S.ok ? `<strong>${t('approved')}</strong><div class="acts"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(job(s, d))}">${t('wa')}</a><button class="btn line" id="pushb">${t('push')}</button><button class="btn line" id="copyb">${t('copy')}</button></div>` : `<div class="acts"><button class="btn" id="okb">${t('approve')}</button></div>`}${S.id === 'bearing' ? `<div><button class="btn line" id="gb">${t('guide')}</button></div>` : ''}</div></div>
  <div class="box"><h2>${t('your')}</h2>${slider('c-loss', t('loss'), c.lossPerHour, 0, 20000, 500, inr(c.lossPerHour))}${slider('c-part', t('part'), c.part, 200, 12000, 50, inr(c.part))}${slider('c-lab', t('labour'), c.labour, 300, 8000, 100, inr(c.labour))}<div class="fld"><label for="c-cut">${t('cutday')}</label><select id="c-cut"><option value="-1">${t('none')}</option>${[1, 2, 3, 4, 5, 6].map(i => `<option value="${i}" ${c.powerCutDay === i ? 'selected' : ''}>${dow(i)}</option>`).join('')}</select></div><label class="tick"><input type="checkbox" id="c-sun" ${c.sundayOff ? 'checked' : ''}>${t('sunoff')}</label><p class="quiet">${t('samp')}</p></div></div>`;
  const upd = (k, val) => { S.costs[k] = val; store.set('costs', S.costs); S.pick = null; S.ok = false; S._all = {}; const id = document.activeElement?.id; plan(); if (id) document.getElementById(id)?.focus(); };
  for (const [id, k] of [['c-loss', 'lossPerHour'], ['c-part', 'part'], ['c-lab', 'labour']]) { $('#' + id).oninput = e => $('#' + id + '-o').textContent = inr(+e.target.value); $('#' + id).onchange = e => upd(k, +e.target.value); } $('#c-cut').onchange = e => upd('powerCutDay', +e.target.value); $('#c-sun').onchange = e => upd('sundayOff', e.target.checked);
  v.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { S.pick = +b.dataset.d; S.ok = false; plan(); v.querySelector(`[data-d="${S.pick}"]`).focus(); });
  if ($('#okb')) $('#okb').onclick = () => { S.ok = true; plan(); }; if ($('#gb')) $('#gb').onclick = () => { location.hash = 'machine'; setTimeout(() => guide(0), 60); };
  if ($('#copyb')) $('#copyb').onclick = () => navigator.clipboard?.writeText($('#note').textContent).then(() => toast(t('copied'))).catch(() => {}); if ($('#pushb')) $('#pushb').onclick = () => pushDlg(job(s, d));
}
function pushDlg(text) {
  const d = $('#dlg'); d.innerHTML = `<form class="in" method="dialog"><h2>${t('push')}</h2><p class="quiet">${t('push_h')}</p><div class="fld"><label for="topic">ntfy</label><input id="topic" type="text" autocomplete="off" pattern="[A-Za-z0-9_\\-]{6,64}" required value="${esc(store.get('topic') || '')}" placeholder="pump-alert-7391"></div><div class="acts"><button class="btn" id="sendp" type="submit">${t('sw_send')}</button><button class="btn line" type="button" id="cx">${t('close')}</button></div></form>`; d.showModal(); $('#cx').onclick = () => d.close();
  d.querySelector('form').onsubmit = async e => { e.preventDefault(); const T = $('#topic').value.trim(); store.set('topic', T); try { const r = await fetch('https://ntfy.sh/' + encodeURIComponent(T), { method: 'POST', body: text, headers: { Priority: 'high', Tags: 'wrench' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0; toast(t('push_ok', { t: T })); d.close(); } catch { toast(t('push_no')); } };
}

/* ---------- run cheaper ---------- */
const tariff = () => TARIFF.map((v, h) => h >= 9 && h < 17 ? S.run.sun : h >= 17 ? S.run.eve : v);
export const runPlan = () => { const o = { perDay: S.run.perDay, tank: S.run.tank, tariff: tariff() }; return { best: optimise(o), old: habit(o) }; };
function run() {
  const v = $('#v-run'), { best, old } = runPlan(), R = S.run, save = best.feasible ? (old.cost - best.cost) : 0, s = cur();
  const bars = (p, k) => { const W = innerWidth < 900 ? 370 : 720, H = innerWidth < 900 ? 170 : 210, bw = W / 24, mr = Math.max(...p.map(q => q.rate)); return `<svg viewBox="0 0 ${W} ${H + 24}" width="100%" role="img" aria-label="${t('plan24')}">${p.map(q => `<rect x="${q.h * bw}" y="0" width="${bw}" height="${H}" fill="#ffc61a" opacity="${(.06 + .5 * (q.rate / mr) ** 3).toFixed(2)}"/>`).join('')}${p.map(q => `<g><title>${q.h}:00, ${q.s ? Math.round(q.s * 100) + '%' : t('off')}, ₹${q.rate}</title><rect x="${q.h * bw + bw * .1}" y="${H - q.s * (H - 34)}" width="${bw * .8}" height="${q.s * (H - 34)}" rx="3" fill="#1f4a34"/></g>`).join('')}<path d="${p.map((q, i) => (i ? 'L' : 'M') + (q.h * bw + bw / 2) + ' ' + (H - q.level * (H - 34)).toFixed(1)).join('')}" fill="none" stroke="#16241c" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/>${[0, 6, 12, 18, 23].map(h => `<text x="${h === 23 ? W : h ? h * bw + bw / 2 : 0}" y="${H + 19}" text-anchor="${h === 23 ? 'end' : h ? 'middle' : 'start'}">${h}:00</text>`).join('')}</svg>`; };
  const g = .84, ready = s.plan && S.id === 'bearing';
  v.innerHTML = `<header><h1>${best.feasible ? t('r_title', { a: inr(Math.max(0, save) * 30) }) : t('r_none')}</h1><p>${best.feasible ? t('r_sub', { p: Math.max(0, Math.round(save / old.cost * 100)) }) : t('r_none_p')}</p></header><div class="cols"><div class="stack">${best.feasible ? `<div><h2 style="margin-bottom:14px">${t('plan24')}</h2>${bars(best.plan)}<p class="quiet" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px 22px"><span><b style="color:#1f4a34">■</b> ${t('bestp')}</span><span><b>····</b> ${t('tank24')}</span><span><b style="color:#d9a200">■</b> ${t('price24')}</span></p></div>
  <div class="two">${[[t('now'), old], [t('bestp'), best]].map(([n, q], i) => `<div><span style="margin:0 0 6px;font-weight:600">${n}</span><strong class="big" ${i ? 'style="color:#1f4a34"' : ''}>${inr(q.cost)}</strong><span>${t('perday')}, ${Math.round(q.kwh)} ${t('units')}</span></div>`).join('')}</div>` : ''}${ready ? `<div class="box leaf"><h2>${t('gentle')}</h2><p>${t('gentle_p', { s: g * 100, a: Math.round(s.f.p50), b: Math.round(s.f.p50 * lifeGain(g)) })}</p></div>` : ''}</div>
  <div class="box"><h2>${t('your')}</h2>${slider('r-w', t('water'), R.perDay, 200, 1300, 20, R.perDay + ' m³')}${slider('r-t', t('tank'), R.tank, 60, 400, 10, R.tank + ' m³')}${slider('r-s', t('solar'), R.sun, 3, 12, .1, '₹' + R.sun)}${slider('r-e', t('eve'), R.eve, 5, 16, .1, '₹' + R.eve)}<p class="quiet">${t('samp')}</p></div></div>`;
  for (const [id, k, f] of [['r-w', 'perDay', x => x + ' m³'], ['r-t', 'tank', x => x + ' m³'], ['r-s', 'sun', x => '₹' + x], ['r-e', 'eve', x => '₹' + x]]) { const e = $('#' + id); e.oninput = () => { S.run[k] = +e.value; $('#' + id + '-o').textContent = f(+e.value); }; e.onchange = () => { run(); $('#' + id).focus(); }; }
}
/* ---------- proof ---------- */
function proof() {
  if (!bench) return; const h = bench.heldOut, b = h.byType.ball; $('#v-proof').innerHTML = `<header><h1>${t('p_title')}</h1><p>${t('pr_p')}</p></header><h2 style="margin-bottom:20px">${t('p_held')}</h2><div class="trio">${[[`${h.detected}/${h.faulty}`, t('p_caught')], [`${h.typeRight}/${h.faulty}`, t('p_named')], [`${h.falseAlarms}/${h.healthy}`, t('p_false')], [Math.round(life.coverage * 100) + '%', t('p_life') + '. ' + t('p_life_p', { a: life.inside, b: life.forecasts })]].map(([n, x]) => `<div><b>${n}</b>${x}</div>`).join('')}</div><p class="quiet" style="margin:22px 0 40px">${t('pr_weak', { a: b.right, b: b.n })} ${t('cwru')}</p><table>${raw('rl').map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
}
/* ---------- routing ---------- */
const pages = { machine, plan, run, check: () => checkPage($('#v-check'), toast), proof };
export function go(n) { if (location.hash.slice(1) !== n) location.hash = n; }
function route() { let n = location.hash.slice(1); if (n === 'ar') { n = 'machine'; setTimeout(arDlg, 300); } if (!pages[n]) n = 'machine'; S.view = n; if (n !== 'machine') { play(false); if (sound) listen(false); if (S.step >= 0) guide(-1); } $$('.view').forEach(v => v.hidden = v.id !== 'v-' + n); $$('#nav a').forEach(a => a.hash === '#' + n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); pages[n](); scrollTo(0, 0); if (n === 'machine') tw?.resize(); }
addEventListener('hashchange', route);
/* ---------- AR and VR ---------- */
let xr = null; const xrText = () => S.step >= 0 ? { small: t('step', { i: S.step + 1, n: STEPS.length }), title: t('g_' + STEPS[S.step].id), body: t('g_' + STEPS[S.step].id + '_p'), buttons: [{ id: 'back', label: t('back') }, { id: 'next', label: t(S.step === STEPS.length - 1 ? 'finish' : 'next'), main: 1 }] } : { small: t('day', { d: Math.floor(S.day) }) + ', ' + t('sim'), title: $('#story h1')?.textContent || '', body: S.st?.f.ready ? `${Math.round(S.st.f.p10)}–${Math.round(S.st.f.p90)} ${t('days_left')}` : t('w_ok'), buttons: [{ id: 'xray', label: t(S.mode === 'xray' ? 'v_real' : 'v_xray') }, { id: 'apart', label: t(S.mode === 'apart' ? 'v_real' : 'v_apart') }, { id: 'guide', label: t('f3'), main: 1 }, { id: 'exit', label: t('close') }] };
function xrPress(b) { if (b === 'back' || b === 'next') guide(S.step + (b === 'next' ? 1 : -1)); else if (b === 'guide') guide(0); else if (b === 'exit') xr?.session.end(); else if (b === 'size') { const s = xr.ui.resize(); $('#xrs').textContent = t(s === 1 ? 'x_size' : 'x_full'); } else setMode(S.mode === b ? 'real' : b); xrPaint(); }
function xrPaint(first) { const u = $('#xrui'); if (u.hidden) return; const p = xrText(); if (!xr?.placed) { u.innerHTML = `<div class="x"><button class="btn line" data-x="exit">${t('close')}</button></div><div class="msg">${t('x_place')}</div>`; } else u.innerHTML = `<div class="x"><button class="btn line" data-x="exit">${t('close')}</button><button class="btn line" id="xrs" data-x="size">${t('x_size')}</button></div><div class="steps"><small>${p.small}</small><h2>${p.title}</h2><p>${p.body}</p><div class="acts">${p.buttons.filter(b => b.id !== 'exit').map(b => `<button class="btn ${b.main ? '' : 'line'}" data-x="${b.id}">${b.label}</button>`).join('')}</div></div>`; xr?.ui.redraw?.(); }
$('#xrui').addEventListener('beforexrselect', e => e.preventDefault()); $('#xrui').addEventListener('click', e => { const b = e.target.closest('[data-x]')?.dataset.x; if (b) xrPress(b); });
async function xrGo(kind) { const { start } = await import('./xr.js'), u = $('#xrui'); u.hidden = false; const ui = { overlay: u, text: xrText, press: xrPress, part: p => { listen(true); setTimeout(() => listen(false), 2500); }, placed: () => { xr.placed = true; xrPaint(); }, ended: () => { u.hidden = true; xr = null; guide(-1); } }; xr = { ui, placed: kind === 'vr' }; try { Object.assign(xr, await start(tw, kind, ui)); $('#dlg').close(); xrPaint(); return true; } catch (e) { u.hidden = true; xr = null; toast(t('x_fail', { e: e.message || e })); return false; } }
async function arDlg() { const { support } = await import('./xr.js'), s = tw ? await support() : {}, d = $('#dlg'); d.innerHTML = `<div class="in"><h2>${t('x_title')}</h2>${s.ar || s.vr ? `<p>${t('p4')}</p>` : `<p>${t('x_no')}</p>`}<div class="acts">${s.ar ? `<button class="btn" id="xa">${t('x_ar')}</button>` : ''}${s.vr ? `<button class="btn" id="xv">${t('x_vr')}</button>` : ''}<button class="btn line" id="cx">${t('close')}</button></div></div>`; if (!d.open) d.showModal(); $('#cx').onclick = () => d.close(); if ($('#xa')) $('#xa').onclick = () => xrGo('ar'); if ($('#xv')) $('#xv').onclick = () => xrGo('vr'); }
window.xrGo = xrGo;
/* ---------- first visit ---------- */
function tour(i = 0) { const T = raw('tour'), d = $('#dlg'); if (i >= T.length) { store.set('seen', 1); return d.close(); } d.innerHTML = `<div class="in"><h2>${T[i][0]}</h2><p>${T[i][1]}</p><div class="acts"><button class="btn" id="tn">${t(i === T.length - 1 ? 'start' : 'go')}</button><button class="btn line" id="ts">${t('skip')}</button></div></div>`; if (!d.open) d.showModal(); $('#tn').onclick = () => tour(i + 1); $('#ts').onclick = () => tour(99); if (i === 1) { S.day = 8; play(true); } }
/* ---------- start ---------- */
let ask; $('#lang').onclick = toggle; $('#arb').onclick = arDlg; $('#listen').onclick = () => listen(); $('#play').onclick = () => play();
$('#day').oninput = e => { play(false); setDay(+e.target.value); }; $('#modes').onclick = e => { const m = e.target.dataset.m; if (m) setMode(m); }; $('#sc').onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) setScenario(s); };
addEventListener('lang', () => { route(); listen(sound); if (S.step >= 0) guide(S.step); });
paint(); play(false);
Promise.all([load('../'), fetch('../data/cwru-result.json').then(r => r.json()), fetch('../data/life-result.json').then(r => r.json())]).then(async ([, b, l]) => {
  bench = b; life = l; ask = assistant($('#ask'), $('#askb'), { S, cur, go, setMode, listen, guide, runPlan, when, setDay }); route();
  try {
    const { Twin } = await import('./twin/twin.js'); tw = window.tw = new Twin($('#gl'), { controls: true, bg: '#dbe2de', fov: 30 }); tw.cam.position.set(1.4, .95, 2.6); tw.oc.target.set(.13, .28, 0); tw.mode(S.mode); tw.v.xray = 1; machine(); home();
    const REG = { pt_front: /^brgA|housing|^sensor$/, pt_coupling: /coupling|guard/, pt_pump: /casing|impeller|cover|seal|brgB|pumpShaft/, pt_pipe: /pipes|riser/, pt_base: /base/ }, tag = $('#ptag'), T = $('#tag'); let hit = null, last = 0;
    tw.on.frame = () => { const p = tw.project(SCENARIOS[S.id].part), w = T.offsetWidth; T.style.transform = `translate(${Math.max(8, Math.min(tw.w - w - 8, p.x - w / 2))}px,${Math.min(tw.h - (innerWidth < 900 ? 112 : 50), p.y + 76)}px)`; if (hit) { const q = tw.project(hit); tag.style.transform = `translate(${q.x - tag.offsetWidth / 2}px,${q.y + 26}px)`; } };
    const el = $('#gl'); el.addEventListener('pointermove', e => { if (e.buttons || performance.now() - last < 70) return; last = performance.now(); const h = tw.pick(e.clientX, e.clientY); hit = h?.part || null; if (hit) { tag.textContent = t(Object.keys(REG).find(k => REG[k].test(hit)) || 'pt_motor'); tw.needs = 3; } tag.classList.toggle('on', !!hit && hit !== SCENARIOS[S.id].part); }); el.addEventListener('pointerleave', () => tag.classList.remove('on'));
    let dn; el.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); el.addEventListener('click', e => { if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6 && tw.pick(e.clientX, e.clientY)) listen(); });
  } catch (e) { console.error(e); $('#gl').innerHTML = `<p class="no3d">${t('no3d')}</p>`; }
  if (!store.get('seen') && !location.hash) tour(); window.ready = true;
});
