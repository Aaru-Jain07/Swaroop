// The guided tour: a light moves over the real controls, one at a time. The controls stay usable while it runs.
import { t } from './i18n.js';
export function tour(A) {
  let at = -1, el = null, iv = 0, was = null; const $ = q => document.querySelector(q);
  const S = [
    { q: '#scene', k: 1, go: () => { A.page('machine'); A.setScenario('bearing'); A.setDay(17); A.setMode('real'); } },
    { q: '#modes', k: 2, go: () => { A.page('machine'); A.setDay(17); A.setMode('xray'); } },
    { q: '.time', k: 3, go: () => { A.page('machine'); A.setMode('xray'); A.setDay(6); A.play(true); } },
    { q: '#side', k: 4, go: () => { A.page('machine'); A.play(false); A.setMode('xray'); A.setDay(19); } },
    { q: '#v-plan .days', k: 5, go: () => { A.page('machine'); A.setDay(19); A.page('plan'); } },
    { q: '#v-run .prs', k: 6, go: () => { A.setDay(19); A.page('run'); } },
    { q: '#liveb', k: 7, go: () => { A.page('machine'); A.setMode('real'); } },
    { q: '#askb', k: 8, go: () => A.page('machine') }];
  const small = () => innerWidth < 900;
  function place() {
    const s = S[at], e = s && $(s.q); if (!el) return; const c = el.querySelector('.tc'), sh = el.querySelectorAll('.ts'), W = document.documentElement.clientWidth, H = innerHeight; if (!e || !e.offsetParent) { sh.forEach(x => x.style.cssText = ''); return; }
    const r = e.getBoundingClientRect(), p = 6, x0 = Math.max(0, r.left - p), y0 = Math.max(0, r.top - p), x1 = Math.min(W, r.right + p), y1 = Math.min(H, r.bottom + p), key = [x0, y0, x1, y1, W, H, c.offsetHeight].map(Math.round).join(); if (key === was) return; was = key;
    [[0, 0, W, y0], [0, y1, W, H - y1], [0, y0, x0, y1 - y0], [x1, y0, W - x1, y1 - y0]].forEach(([x, y, w, h], i) => { sh[i].style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`; });
    const f = el.querySelector('.tf'); f.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`; const w = c.offsetWidth, h = c.offsetHeight, g = 14, big = (y1 - y0) > H * .55; let x, y;
    if (small()) { x = (W - w) / 2; y = H - y1 > h + 80 ? y1 + g : y0 > h + g ? y0 - h - g : H - h - 76; } else if (big) { x = x0 - w - g > 8 ? x0 - w - g : x0 + 24; y = x0 - w - g > 8 ? Math.min(y0 + 40, H - h - 16) : y1 - h - 90; } else { x = Math.min(W - w - 12, Math.max(12, (x0 + x1) / 2 - w / 2)); y = H - y1 > h + g ? y1 + g : Math.max(12, y0 - h - g); } c.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  function show(i) {
    A.play(false); at = i; was = null; const end = i >= S.length, c = el.querySelector('.tc'); if (!end) S[i].go(); el.classList.toggle('fin', end);
    c.innerHTML = end ? `<h2>${t('tr_end')}</h2><p>${t('tr_end_p')}</p><div class="acts"><button class="btn" data-tr="fix">${t('tr_fix')}</button><button class="btn line" data-tr="demo">${t('dm_btn')}</button><button class="btn line" data-tr="x">${t('close')}</button></div>` : `<small>${t('step', { i: i + 1, n: S.length })}</small><h2>${t('tr_' + S[i].k)}</h2><p>${t('tr_' + S[i].k + '_p')}</p><div class="acts"><button class="btn" data-tr="next">${t('go')}</button>${i ? `<button class="btn line" data-tr="back">${t('back')}</button>` : ''}<button class="btn line" data-tr="x">${t('skip')}</button></div>`;
    if (end) { c.style.transform = ''; el.querySelectorAll('.ts,.tf').forEach(x => x.style.cssText = ''); } else { if (small()) (S[i].k === 4 ? $('#story') : $(S[i].q))?.scrollIntoView({ block: S[i].k === 4 ? 'start' : 'center', behavior: 'instant' }); place(); } c.focus({ preventScroll: true });
  }
  const key = e => { if (e.key === 'Escape') close(); else if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return; else if (e.key === 'ArrowRight' && at < S.length) show(at + 1); else if (e.key === 'ArrowLeft' && at > 0) show(at - 1); };
  function close() { if (!el) return; clearInterval(iv); removeEventListener('keydown', key); removeEventListener('scroll', place); removeEventListener('resize', place); el.remove(); el = null; A.play(false); A.seen(); $('#tourb')?.focus(); }
  function start() { if (el) return; A.clear(); el = document.createElement('aside'); el.className = 'tour'; el.setAttribute('aria-label', t('tr_btn')); el.innerHTML = '<div class="ts"></div>'.repeat(4) + '<div class="tf"></div><div class="tc" role="dialog" tabindex="-1" aria-live="polite"></div>'; document.body.append(el);
    el.onclick = e => { const k = e.target.closest('[data-tr]')?.dataset.tr; if (!k) return; if (k === 'next') show(at + 1); else if (k === 'back') show(at - 1); else { close(); if (k === 'demo') A.demo(); if (k === 'fix') A.fix(); } };
    addEventListener('keydown', key); addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); iv = setInterval(place, 250); show(0); }
  addEventListener('lang', () => { if (el) { const i = at; setTimeout(() => el && show(i)); } });
  return { start, close, get on() { return !!el; } };
}
