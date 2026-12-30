// The landing page's scroll film. Pictures are filmed from the live twin, so there is no 3D to build or run here.
// Two sets: a small one that arrives first in a single file, so no scroll ever outruns it, and a full-size one, a scene at a time.
const VER = '?v=5';
export class Film {
  constructor(el, { phone }) {
    this.el = el; this.dir = phone ? 'film/p/' : 'film/d/'; const n = phone ? [46, 28, 32, 32, 30] : [84, 42, 50, 50, 50]; this.at = [0]; for (const k of n) this.at.push(this.at.at(-1) + k); this.count = this.at[5] + 1;
    this.lo = { blob: [], bmp: new Map(), busy: new Set(), ahead: 26, back: 8, keep: 60 }; this.hi = { blob: [], bmp: new Map(), busy: new Set(), ahead: 9, back: 4, keep: 22 };
    this.x = 0; this.n = 0; this.v = 0; this.dirn = 1; this.shown = -1; this.key = ''; this.iw = phone ? 900 : 1920; this.ih = phone ? 1590 : 1080; this.rest = []; this.phone = phone; this.top = phone ? .5 : .3; this.resting = true;
    const c = this.c = document.createElement('canvas'); this.g = c.getContext('2d', { alpha: false }); el.append(c); c.style.opacity = 0;
    this.loops = ['a', phone ? null : 'b'].map(n => { if (!n) return null; const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.src = this.dir + n + '.mp4' + VER; v.setAttribute('aria-hidden', 'true'); v.style.opacity = 0; el.append(v); v.addEventListener('playing', () => this.life()); return v; });
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.size(); new ResizeObserver(() => this.size()).observe(el); this.load();
  }
  size() { const r = Math.min(devicePixelRatio || 1, this.phone ? 2.25 : 1.75), w = this.el.clientWidth, h = this.el.clientHeight; if (!w) return; const k = Math.min(r, Math.max(.75, this.iw * 1.05 / w)), W = Math.round(w * k), H = Math.round(h * k); if (W === this.c.width && H === this.c.height) return; this.c.width = W; this.c.height = H; this.g.imageSmoothingQuality = 'medium'; this.key = ''; this.shown = -1; this.draw(); }
  /** One file holds many pictures: their count, their sizes, then the pictures. Each is usable as soon as it has arrived. */
  async pack(name, set, first) {
    const r = await fetch(this.dir + name + '.bin' + VER); if (!r.ok) throw new Error(name); const rd = r.body.getReader(); let parts = [], have = 0, total = 0, sizes = null, i = 0;
    const take = n => { const out = new Uint8Array(n); let at = 0; while (at < n) { const p = parts[0], k = Math.min(p.length, n - at); out.set(p.subarray(0, k), at); at += k; if (k === p.length) parts.shift(); else parts[0] = p.subarray(k); } have -= n; return out; }, u32 = b => [...new Uint32Array(b.buffer)];
    for (;;) { const { done, value } = await rd.read(); if (value) { parts.push(value); have += value.length; }
      if (!total && have >= 4) total = u32(take(4))[0]; if (total && !sizes && have >= total * 4) sizes = u32(take(total * 4));
      let got = false; while (sizes && i < sizes.length && have >= sizes[i]) { set.blob[first ? first[i] : i] = new Blob([take(sizes[i])], { type: 'image/webp' }); i++; got = true; } if (got) this.want(); if (done) return; }
  }
  async load() { const retry = async (...a) => { for (let k = 0; k < 3; k++) try { return await this.pack(...a); } catch { await new Promise(r => setTimeout(r, 1500 * (k + 1))); } };
    // the small file is ordered every 16th picture first, then every 8th, and so on: the whole scroll works after the first half megabyte
    const order = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < this.count; i += s) if (s === 16 || i % (2 * s)) order.push(i);
    const small = retry('lo', this.lo, order).then(() => { this.fed = true; this.life(); }); await Promise.race([small, new Promise(r => setTimeout(r, 9000))]); if (navigator.connection?.saveData) return;
    // the large pictures wait for the first scroll, and then only the scene in view and the next one load. A visitor who goes straight to the machine never pays for them
    const until = f => new Promise(ok => { const id = setInterval(() => { if (f()) { clearInterval(id); ok(); } }, 200); }); await until(() => this.x > .03);
    const left = [0, 1, 2, 3, 4], next = async () => { while (left.length) { const c = this.x; left.sort((a, b) => Math.abs(a + .5 - c) - Math.abs(b + .5 - c)); const s = left[0]; if (Math.abs(s + .5 - this.x) > 1.6) { await until(() => left.some(q => Math.abs(q + .5 - this.x) <= 1.6) || !left.length); continue; } left.shift(); await retry('s' + s, this.hi, Array.from({ length: this.at[s + 1] - this.at[s] + 1 }, (_, i) => this.at[s] + i)); } }; await Promise.all([next(), next()]); }
  /** Each scene also has one full-HD picture for when the scroll rests on it. */
  sharp(i) { if (this.rest[i] !== undefined) return; this.rest[i] = null; fetch(`${this.dir}r${i}.webp${VER}`).then(r => r.ok ? r.blob() : Promise.reject()).then(createImageBitmap).then(b => { this.rest[i] = b; this.draw(); }).catch(() => {}); }
  /** Unpack the pictures the scroll is about to need, further ahead when it moves fast. */
  want() { for (const S of [this.lo, this.hi]) { const quick = S === this.hi && this.v > 2.5, stride = S === this.lo ? Math.min(3, Math.max(1, Math.round(this.v / 2))) : 1; if (quick) continue; const c = Math.floor(this.n);
      for (let d = 0; d <= S.ahead + S.back && S.busy.size < 4; d++) { const k = d <= 2 ? d : d % 3 === 0 && d / 3 <= S.back ? -d / 3 : d - Math.floor(d / 3), i = c + k * this.dirn * (k > 2 ? stride : 1); if (i < 0 || i >= this.count || !S.blob[i] || S.bmp.has(i) || S.busy.has(i)) continue;
        S.busy.add(i); createImageBitmap(S.blob[i]).then(b => { S.busy.delete(i); S.bmp.set(i, b); while (S.bmp.size > S.keep) { let at = -1, m = -1; for (const q of S.bmp.keys()) if (Math.abs(q - this.n) > m) { m = Math.abs(q - this.n); at = q; } S.bmp.get(at).close(); S.bmp.delete(at); } this.draw(); this.want(); }).catch(() => S.busy.delete(i)); } } }
  /** x runs 0..5 through the six scenes. */
  to(x) { const i = Math.min(4, Math.floor(x)), n = this.at[i] + (x - i) * (this.at[i + 1] - this.at[i]); this.v += (Math.abs(n - this.n) - this.v) * .4; if (n !== this.n) this.dirn = n > this.n ? 1 : -1; this.x = x; this.n = n; this.draw(); this.want(); }
  /** The scroll has stopped: ease from the mix of two pictures to one sharp picture. True while there is more to do. */
  settle() { if (this.v < .02) { this.v = 0; this.draw(); return false; } this.v *= .8; this.draw(); return true; }
  put(p, a) { const W = this.c.width, H = this.c.height, s = Math.max(W / p.width, H / p.height), w = p.width * s, h = p.height * s; this.g.globalAlpha = a; this.g.drawImage(p, (W - w) / 2, (H - h) * this.top, w, h); }
  paint(key, at, a, b, f) { if (key === this.key) return; if (f < 1) this.put(a, 1); if (f > 0) this.put(b, f); this.key = key; this.shown = at; if (this.c.style.opacity !== '1') this.c.style.opacity = 1; }
  /** Slow: glide between two neighbours. Quick: one clean picture per refresh, no double edges. Never step backwards to an old picture. */
  draw() {
    const n = this.n, s = Math.round(this.x); if (Math.abs(this.x - s) < .004 && this.v < .3) { this.sharp(s); if (this.rest[s]) return this.paint('r' + s, n, this.rest[s], null, 0); }
    const lo = Math.floor(n), hi = Math.min(this.count - 1, Math.ceil(n)); let f = n - lo; if (this.v > .9) f = Math.round(f); else { const k = 1 + .2 / Math.max(.004, this.v); f = Math.min(1, Math.max(0, (f - .5) * k + .5)); } f = Math.round(f * 32) / 32;
    for (const [q, S] of [['h', this.hi], ['l', this.lo]]) { const a = S.bmp.get(lo), b = S.bmp.get(hi); if ((a || f === 1) && (b || f === 0)) return this.paint(q + (f === 1 ? hi : f === 0 ? lo : lo + '+' + f), n, a, b, f); }
    let best = null, m = this.shown < 0 ? 1e9 : Math.abs(this.shown - n) - .01, at = 0; for (const S of [this.hi, this.lo]) for (const [i, b] of S.bmp) if (Math.abs(i - n) < m) { m = Math.abs(i - n); best = b; at = i; } if (best) this.paint('n' + at + best.width, at, best, null, 0);
  }
  /** While the page rests on a scene that has a moving version, show it: castings roll, the fan turns, steam rises. p is the scroll itself, so the change back happens before the camera moves. */
  life(p = this.p ?? 0) { this.p = p; if (this.still || !this.fed) return; this.loops.forEach((v, i) => { if (!v) return; const off = Math.abs(p - i), on = off < .06 && Math.abs(this.x - i) < .004; if (on && v.paused) v.play().catch(() => {}); const show = on && !v.paused && v.readyState > 2; if (!!v.on !== show) { v.on = show; v.style.transitionDuration = show ? '.6s' : '.22s'; v.style.opacity = show ? 1 : 0; } if (off > .3 && !v.paused) v.pause(); }); }
}
