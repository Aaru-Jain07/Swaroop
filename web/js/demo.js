// The demo that plays itself. It presses the real controls of the real app, with a caption for each step.
import { t, lang, inr, dow } from './i18n.js';
import { STEPS } from './engine/repair.js';
import { FAIL } from './engine/scenario.js';
/** A = the app's own controls. Any click on the page itself hands control back to the viewer. */
export function demo(A) {
  let run = 0, held = false, at = 0, voice = false, el = null; const { S } = A, tell = s => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); if (!voice) return; const u = new SpeechSynthesisUtterance(s); u.lang = lang() === 'hi' ? 'hi-IN' : 'en-IN'; speechSynthesis.speak(u); };
  const wait = async (ms, me) => { let left = ms, last = performance.now(); while (left > 0 || voice && window.speechSynthesis?.speaking && left > -9000) { await new Promise(r => setTimeout(r, 60)); if (me !== run) throw stop; const now = performance.now(); if (!held && !document.hidden) left -= Math.min(1500, now - last); last = now; } }, stop = {};
  const slide = async (to, ms, me) => { const a = S.day; let gone = 0, last = performance.now(); while (S.day < to) { await wait(50, me); const now = performance.now(); gone += Math.min(1500, now - last); last = now; const d = Math.min(to, Math.round((a + (to - a) * gone / ms) * 2) / 2); if (d > S.day) A.setDay(d); } };
  const calm = () => { A.listen(false); A.why(false); if (S.step >= 0) A.guide(-1); A.go('machine'); };
  const cost = () => A.cur().plan;
  /** Each scene sets up everything it needs, so Back and Next can land on any of them. */
  const scenes = [
    { say: () => t('dm_1'), go: async me => { calm(); A.setScenario('bearing'); A.setDay(2); A.setMode('factory'); await wait(6000, me); } },
    { say: () => t('dm_2'), go: async me => { calm(); A.setDay(4); A.setMode('factory'); await wait(700, me); await slide(17, 5200, me); await wait(1500, me); } },
    { say: () => t('dm_3'), go: async me => { calm(); A.setDay(17); A.setMode('real'); await wait(1300, me); A.listen(true); await wait(5700, me); } },
    { say: () => t('dm_4'), go: async me => { calm(); A.setDay(19); A.setMode('shake'); await wait(8500, me); } },
    { say: () => t('dm_5'), go: async me => { calm(); A.setDay(19); A.setMode('xray'); await wait(6000, me); } },
    { say: () => t('dm_6'), go: async me => { calm(); A.setDay(19); A.setMode('xray'); A.why(true); await wait(7500, me); } },
    { say: () => { const p = cost(); return t('dm_7', { d: dow(p.best.dow), a: inr(p.best.expected), b: inr(p.broken) }); }, before: () => { calm(); A.setDay(19); }, go: async me => { A.go('plan'); await wait(8000, me); } },
    { say: () => { const r = A.runPlan('normal'); return t('dm_opt', { p: t('sc_bearing').split(':')[0], a: inr(r.old.cost - r.best.cost) }); }, before: () => { calm(); A.setDay(19); }, go: async me => { S.run.what = 'normal'; S.run.old = false; S.run.hour = 5; A.setMode('factory'); await wait(1500, me); A.clockRun(true); await wait(9500, me); A.clockRun(false); } },
    { say: () => t('dm_8'), go: async me => { calm(); A.setDay(19); A.guide(0); for (let i = 0; i < STEPS.length; i++) { await wait(1500, me); if (S.step !== i) return; A.next(); for (let k = 0; k < 90 && S.step === i; k++) await wait(60, me); } } },
    { say: () => t('dm_9', { a: inr(A.saved()) }), before: () => A.keep(), go: async me => { calm(); A.setDay(FAIL + 1); A.setMode('factory'); await wait(3500, me); held = true; paint(true); await wait(1e9, me); } }];
  function paint(end) { if (!el) return; const s = scenes[at].say(); el.innerHTML = `<div class="dots">${scenes.map((_, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('')}</div><p aria-live="polite">${s}</p><div class="acts">${end ? `<button class="btn" data-dm="close">${t('dm_try')}</button><button class="btn line" data-dm="again">${t('dm_again')}</button>` : `<button class="btn line" data-dm="back" ${at ? '' : 'disabled'}>${t('back')}</button><button class="btn line" data-dm="hold">${t(held ? 'dm_go' : 'pause')}</button><button class="btn line" data-dm="next">${t('go')}</button>${window.speechSynthesis ? `<button class="btn line" data-dm="voice" aria-pressed="${voice}">${t('dm_voice')}</button>` : ''}<button class="btn line x" data-dm="close">${t('close')}</button>`}</div>`; }
  async function play(i) { const me = ++run; held = false; try { for (at = i; at < scenes.length; at++) { scenes[at].before?.(); paint(); tell(scenes[at].say()); await scenes[at].go(me); } } catch (e) { if (e !== stop) { console.error(e); close(); } } }
  function close() { run++; tell(''); window.speechSynthesis?.cancel(); el?.remove(); el = null; document.body.classList.remove('demo'); A.listen(false); }
  function start() { if (el) return; document.querySelector('#dlg').close?.(); el = document.createElement('aside'); el.className = 'show'; el.setAttribute('aria-label', t('dm_btn')); document.body.append(el); document.body.classList.add('demo'); el.onclick = e => { const k = e.target.closest('[data-dm]')?.dataset.dm; if (k === 'close') close(); else if (k === 'again') play(0); else if (k === 'back') play(Math.max(0, at - 1)); else if (k === 'next') at < scenes.length - 1 ? play(at + 1) : close(); else if (k === 'hold') { held = !held; if (held) window.speechSynthesis?.pause(); else window.speechSynthesis?.resume(); paint(); } else if (k === 'voice') { voice = !voice; tell(voice ? scenes[at].say() : ''); paint(); } }; play(0); }
  addEventListener('pointerdown', e => { if (el && e.isTrusted && !el.contains(e.target) && !e.target.closest('#lang')) close(); }, true); addEventListener('lang', () => paint(held && at === scenes.length - 1));
  return { start, close, get on() { return !!el; } };
}
