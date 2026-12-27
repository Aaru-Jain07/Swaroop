// Swar answers only from engine values. Rules pick the topic; no language model, so it cannot invent a number.
import { t, lang, inr, dow } from './i18n.js';
export const INTENTS = [
  ['run', /electric|power|bill|energy|save|cheap(er)? run|tariff|speed|बिजली|बिल|बचत|रफ़्तार|bijli|bachat|kharcha kam/i],
  ['steps', /how (do|to|can).*(repair|fix|change|replace)|steps|guide|कैसे (ठीक|बदल)|कदम|kaise (thik|badl)/i],
  ['plan', /when|which day|cost|price|repair|fix|rupee|कब|खर्च|कितने (पैसे|रुपये)|मरम्मत|kab|kitna paisa/i],
  ['why', /why|proof|sure|evidence|how do you know|क्यों|सबूत|कैसे पता|kyu|kyon|saboot/i],
  ['days', /how (many|long)|days|life|left|last|fail|कितने दिन|दिन|कब तक|टूट|kitne din|kab tak/i],
  ['sound', /hear|listen|sound|noise|आवाज़|सुना|awaaz|suna/i],
  ['look', /show|inside|see|x-?ray|where|दिखा|अंदर|कहाँ|dikha|andar|kahan/i],
  ['what', /wrong|problem|fault|issue|status|health|happen|matter|क्या|खराब|दिक्कत|समस्या|kya|kharab|dikkat/i],
];
export const intent = q => INTENTS.find(([, r]) => r.test(q))?.[0] || null;
export function assistant(el, btn, A) {
  const log = [], face = '<svg class="robot" width="52" height="46" viewBox="0 0 52 46" aria-hidden="true"><path d="M26 9V3" stroke="#16241c" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="3.5" r="3" fill="#d63c0f"/><rect x="5" y="9" width="42" height="29" rx="11" fill="#16241c"/><rect x="0" y="18" width="4" height="11" rx="2" fill="#16241c"/><rect x="48" y="18" width="4" height="11" rx="2" fill="#16241c"/><g class="eye"><circle cx="18" cy="23" r="4.6" fill="#ffc61a"/><circle cx="34" cy="23" r="4.6" fill="#ffc61a"/></g><path d="M20 32.5h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M17 44h18" stroke="#16241c" stroke-width="4" stroke-linecap="round"/></svg>', SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let voice = false; const say = s => { if (!voice || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = lang() === 'hi' ? 'hi-IN' : 'en-IN'; speechSynthesis.speak(u); };
  const paint = () => { const h = log.map(m => { const d = document.createElement('div'); if (m.me) d.className = 'me'; d.textContent = m.s; return d; }), L = el.querySelector('.log'); L.replaceChildren(...h); L.scrollTop = 1e6; };
  const add = (s, me) => { log.push({ s, me }); paint(); if (!me) say(s); };
  function answer(q) {
    const now = A.live?.(), s = A.cur(), k = intent(q), small = innerWidth < 900 ? () => setTimeout(() => close(), 900) : () => {};
    if (now && ['what', 'why', 'days', 'sound'].includes(k)) return add(now + (k === 'days' ? ' ' + t('lv_nodays') : ''));
    if (k === 'what') return add(t({ ok: 't_ok', done: 't_done', early: 't_early' }[s.phase] || 't_' + s.cause) + '. ' + t({ ok: 'w_ok', done: 'w_done', early: 'w_early', fail: 'w_urgent' }[s.phase] || 'w_' + s.cause));
    if (k === 'why') { add(t('sw_why')); A.go('machine'); setTimeout(() => A.why(true), 80); return small(); }
    if (k === 'days') return add(s.plan ? t('sw_days', { a: Math.round(s.f.p10), b: Math.round(s.f.p90), c: Math.round(s.f.p50) }) : t('w_' + (s.phase === 'done' ? 'done' : s.phase === 'ok' ? 'ok' : 'early')));
    if (k === 'plan') { if (!s.plan) return add(t('pl_none') + '. ' + t('pl_none_p')); add(t('best', { day: dow(s.plan.best.dow) + ', ' + A.when(s.plan.best.day) }) + ' ' + t('best_c', { a: inr(s.plan.best.expected), b: inr(s.plan.broken) })); return A.go('plan'), small(); }
    if (k === 'steps') { add(t('sw_steps')); A.go('machine'); setTimeout(() => A.guide(0), 80); return small(); }
    if (k === 'run') { const r = A.runPlan(); add(r.best.feasible ? t('sw_run', { a: inr(r.best.cost), b: inr(r.old.cost) }) : t('r_none')); return A.go('run'), small(); }
    if (k === 'sound') { add(t('sw_play')); A.go('machine'); return setTimeout(() => A.listen(true), 80); }
    if (k === 'look') { add(t('sw_look')); A.go('machine'); setTimeout(() => A.setMode('xray'), 80); return small(); }
    add(t('sw_no'));
  }
  function open() { el.hidden = false; el.innerHTML = `<header>${face}<strong>${lang() === 'hi' ? 'स्वर' : 'Swar'}</strong><button id="aw-x">${t('close')}</button></header><div class="log" role="log" aria-live="polite"></div><div class="qs">${[1, 2, 3, 4].map(i => `<button>${t('sw_q' + i)}</button>`).join('')}</div><form><input aria-label="${t('sw_ph')}" placeholder="${t('sw_ph')}" maxlength="200">${SR ? `<button type="button" class="btn line" id="aw-m">${t('sw_mic')}</button>` : ''}<button class="btn">${t('sw_send')}</button></form>`;
    if (!log.length) log.push({ s: t('sw_hi') }); paint(); el.querySelector('#aw-x').onclick = close; el.querySelectorAll('.qs button').forEach(b => b.onclick = () => { add(b.textContent, 1); answer(b.textContent); });
    el.querySelector('form').onsubmit = e => { e.preventDefault(); const i = el.querySelector('input'), q = i.value.trim(); if (!q) return; i.value = ''; add(q, 1); answer(q); };
    const m = el.querySelector('#aw-m'); if (m) m.onclick = () => { voice = true; const r = new SR(); r.lang = lang() === 'hi' ? 'hi-IN' : 'en-IN'; r.onresult = e => { const q = e.results[0][0].transcript; add(q, 1); answer(q); }; r.onerror = () => add(t('mic_no')); try { r.start(); } catch {} };
    el.onpointermove = e => { const b = el.querySelector('.robot').getBoundingClientRect(), x = e.clientX - b.x - 26, y = e.clientY - b.y - 23, l = Math.hypot(x, y) || 1; el.querySelector('.eye').style.transform = `translate(${x / l * 2.4}px,${y / l * 2}px)`; }; }
  function close() { el.hidden = true; window.speechSynthesis?.cancel(); btn.focus(); }
  btn.onclick = () => el.hidden ? open() : close(); addEventListener('lang', () => { log.length = 0; if (!el.hidden) open(); }); return { sync() {}, answer };
}
