// The landing page's scroll film. Pictures are filmed from the live twin, so there is no 3D to build or run here.
// The first picture is already in the page; the rest arrive in a useful order: the six scenes, then finer steps between them.
export class Film {
  constructor(el, { phone }) {
    this.el = el; this.dir = phone ? 'film/p/' : 'film/d/'; this.N = phone ? 13 : 24; this.count = this.N * 5 + 1; this.blob = []; this.bmp = new Map(); this.busy = new Set(); this.x = 0; this.shown = -1; this.iw = phone ? 600 : 1440; this.ih = phone ? 1060 : 810;
    const c = this.c = document.createElement('canvas'); this.g = c.getContext('2d', { alpha: false, desynchronized: true }); el.append(c); c.style.opacity = 0;
    this.loops = ['a', phone ? null : 'b'].map((n, i) => { if (!n) return null; const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.src = this.dir + n + '.mp4'; v.setAttribute('aria-hidden', 'true'); v.style.opacity = 0; el.append(v); v.addEventListener('playing', () => this.life()); return v; });
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.size(); new ResizeObserver(() => this.size()).observe(el); this.load();
  }
  size() { const r = Math.min(devicePixelRatio || 1, 1.5), w = this.el.clientWidth, h = this.el.clientHeight; if (!w) return; const k = Math.min(r, Math.max(.75, this.iw * 1.05 / w)); this.c.width = w * k; this.c.height = h * k; this.shown = -1; this.draw(); }
  async load() {
    const N = this.N, order = [], add = i => { if (i < this.count && !order.includes(i)) order.push(i); }; for (let i = 0; i < 6; i++) add(i * N); for (const s of [N >> 1, N >> 2, N >> 3, 1]) if (s) for (let i = 0; i < this.count; i += s) add(i);
    const slow = navigator.connection?.saveData; let k = 0; const take = async () => { while (k < order.length) { if (slow && k > 24) return; const i = order[k++]; try { const r = await fetch(`${this.dir}${String(i).padStart(3, '0')}.webp`); if (r.ok) { this.blob[i] = await r.blob(); this.want(); } } catch {} } };
    await Promise.all([take(), take(), take(), take()]); }
  /** Nearest picture we already have. */
  near(i) { for (let d = 0; d < this.count; d++) { if (this.blob[i - d]) return i - d; if (this.blob[i + d]) return i + d; } return -1; }
  /** Unpack the pictures around the current position ahead of time; keep about thirty in memory. */
  want() { const c = Math.round(this.x * this.N), dir = this.dirn || 1; for (const d of [0, 1, 2, -1, 3, 4, 5, -2, 6, 7]) { const i = c + d * dir; if (i < 0 || i >= this.count || !this.blob[i] || this.bmp.has(i) || this.busy.has(i) || this.busy.size > 3) continue; this.busy.add(i); createImageBitmap(this.blob[i]).then(b => { this.busy.delete(i); this.bmp.set(i, b); if (this.bmp.size > 30) { let far = -1, m = -1; const n = Math.round(this.x * this.N); for (const q of this.bmp.keys()) if (Math.abs(q - n) > m) { m = Math.abs(q - n); far = q; } this.bmp.get(far).close(); this.bmp.delete(far); } this.draw(); this.want(); }).catch(() => this.busy.delete(i)); } }
  /** x runs 0..5 through the six scenes. */
  to(x) { if (x === this.x && this.shown >= 0) return; this.dirn = x >= this.x ? 1 : -1; this.x = x; this.draw(); this.want(); this.life(); }
  draw() { const t = Math.round(this.x * this.N); let b = -1, m = 1e9; for (const i of this.bmp.keys()) { const d = Math.abs(i - t); if (d < m) { m = d; b = i; } } if (b < 0 || b === this.shown) return; const p = this.bmp.get(b), W = this.c.width, H = this.c.height, s = Math.max(W / p.width, H / p.height), w = p.width * s, h = p.height * s; this.g.drawImage(p, (W - w) / 2, (H - h) / 2, w, h); this.shown = b; this.c.style.opacity = 1; }
  /** At rest on a scene with a moving version, show it: castings roll, the fan turns, steam rises. */
  life() { if (this.still) return; this.loops.forEach((v, i) => { if (!v) return; const on = Math.abs(this.x - i) < .012; if (on && v.paused) v.play().catch(() => {}); const show = on && !v.paused && v.readyState > 2; if (!!v.on !== show) { v.on = show; v.style.opacity = show ? 1 : 0; } if (!on && !v.paused && Math.abs(this.x - i) > .1) v.pause(); }); }
}
