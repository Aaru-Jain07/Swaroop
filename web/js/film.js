// The landing page's scroll film. Pictures are filmed from the live twin, so there is no 3D to build or run here.
// The first picture is already in the page; the rest arrive in a useful order: the six scenes, then finer steps between them.
export class Film {
  constructor(el, { phone }) {
    this.el = el; this.dir = phone ? 'film/p/' : 'film/d/'; this.N = phone ? 26 : 48; this.count = this.N * 5 + 1; this.blob = []; this.bmp = new Map(); this.busy = new Set(); this.x = 0; this.v = 0; this.shown = -1; this.iw = phone ? 900 : 1920; this.ih = phone ? 1590 : 1080; this.rest = []; this.phone = phone; this.top = phone ? .5 : .3;
    const c = this.c = document.createElement('canvas'); this.g = c.getContext('2d', { alpha: false }); el.append(c); c.style.opacity = 0;
    this.loops = ['a', phone ? null : 'b'].map((n, i) => { if (!n) return null; const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.src = this.dir + n + '.mp4'; v.setAttribute('aria-hidden', 'true'); v.style.opacity = 0; el.append(v); v.addEventListener('playing', () => this.life()); return v; });
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.size(); new ResizeObserver(() => this.size()).observe(el); this.load();
  }
  size() { const r = Math.min(devicePixelRatio || 1, this.phone ? 2.25 : 1.75), w = this.el.clientWidth, h = this.el.clientHeight; if (!w) return; const k = Math.min(r, Math.max(.75, this.iw * 1.05 / w)); this.c.width = w * k; this.c.height = h * k; this.shown = -1; this.draw(); }
  async load() {
    const N = this.N, order = [], add = i => { if (i < this.count && !order.includes(i)) order.push(i); }; for (let i = 0; i < 6; i++) add(i * N); for (const s of [N >> 1, N >> 2, N >> 3, 2, 1]) if (s) for (let i = 0; i < this.count; i += s) add(i);
    const slow = navigator.connection?.saveData; let k = 0; const take = async () => { while (k < order.length) { if (slow && k > 24) return; const i = order[k++]; try { const r = await fetch(`${this.dir}${String(i).padStart(3, '0')}.webp`); if (r.ok) { this.blob[i] = await r.blob(); this.want(); } } catch {} } };
    await Promise.all([take(), take(), take(), take()]); }
  /** Each scene also has one full-HD picture for when the scroll rests on it. */
  sharp(i) { if (this.rest[i] !== undefined) return; this.rest[i] = null; fetch(`${this.dir}r${i}.webp`).then(r => r.ok ? r.blob() : Promise.reject()).then(createImageBitmap).then(b => { this.rest[i] = b; this.draw(); }).catch(() => {}); }
  /** Nearest picture we already have. */
  near(i) { for (let d = 0; d < this.count; d++) { if (this.blob[i - d]) return i - d; if (this.blob[i + d]) return i + d; } return -1; }
  /** Unpack the pictures the scroll is about to need, further ahead when it moves fast; keep about thirty in memory. */
  want() { const c = this.x * this.N, dir = this.dirn || 1, far = Math.min(4, Math.max(1, this.v)); for (const d of [0, 1, 2, -1, 3, 4, 5, 6, -2, 7, 8]) { const i = Math.round(c + d * dir * far); if (i < 0 || i >= this.count || !this.blob[i] || this.bmp.has(i) || this.busy.has(i) || this.busy.size > 3) continue; this.busy.add(i); createImageBitmap(this.blob[i]).then(b => { this.busy.delete(i); this.bmp.set(i, b); if (this.bmp.size > 30) { let at = -1, m = -1; const n = this.x * this.N; for (const q of this.bmp.keys()) if (Math.abs(q - n) > m) { m = Math.abs(q - n); at = q; } this.bmp.get(at).close(); this.bmp.delete(at); } this.draw(); this.want(); }).catch(() => this.busy.delete(i)); } }
  /** x runs 0..5 through the six scenes. */
  to(x) { if (x === this.x && this.shown !== -1) return; const step = Math.abs(x - this.x) * this.N; this.v += (step - this.v) * .4; this.dirn = x >= this.x ? 1 : -1; this.x = x; this.draw(); this.want(); this.life(); }
  /** The scroll has stopped: ease from the mix of two pictures to one sharp picture. True while there is more to do. */
  settle() { if (this.v < .02) { this.v = 0; this.draw(); return false; } this.v *= .8; this.draw(); return true; }
  put(p, a) { const W = this.c.width, H = this.c.height, s = Math.max(W / p.width, H / p.height), w = p.width * s, h = p.height * s; this.g.globalAlpha = a; this.g.drawImage(p, (W - w) / 2, (H - h) * this.top, w, h); }
  /** Between two pictures, mix them, so a slow scroll glides instead of stepping. The slower it moves, the sharper the mix. */
  draw() { const n = this.x * this.N, at = Math.round(this.x); if (Math.abs(this.x - at) < .004 && this.v < .3) { this.sharp(at); if (this.rest[at]) { if (this.shown !== 'r' + at) { this.put(this.rest[at], 1); this.shown = 'r' + at; this.c.style.opacity = 1; } return; } } let lo = -1, hi = -1; for (const i of this.bmp.keys()) { if (i <= n && i > lo) lo = i; if (i >= n && (hi < 0 || i < hi)) hi = i; } if (lo < 0 && hi < 0) return; if (lo < 0) lo = hi; if (hi < 0) hi = lo;
    let f = hi > lo ? (n - lo) / (hi - lo) : 0; if (hi - lo > 2) f = Math.round(f); else { const k = 1 + .25 / Math.max(.004, this.v); f = Math.min(1, Math.max(0, (f - .5) * k + .5)); } f = Math.round(f * 32) / 32; const key = lo + ',' + hi + ',' + f; if (key === this.shown) return;
    if (f < 1) this.put(this.bmp.get(lo), 1); if (f > 0) this.put(this.bmp.get(hi), f); this.shown = key; this.c.style.opacity = 1; }
  /** At rest on a scene with a moving version, show it: castings roll, the fan turns, steam rises. */
  life() { if (this.still) return; this.loops.forEach((v, i) => { if (!v) return; const on = Math.abs(this.x - i) < .012; if (on && v.paused) v.play().catch(() => {}); const show = on && !v.paused && v.readyState > 2; if (!!v.on !== show) { v.on = show; v.style.transitionDuration = show ? '' : '.12s'; v.style.opacity = show ? 1 : 0; } if (!on && !v.paused && Math.abs(this.x - i) > .1) v.pause(); }); }
}
