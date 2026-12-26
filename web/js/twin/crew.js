// Who works in the hall and what they are doing. Everything repeats every 8.18 s, so it can be filmed as a seamless loop.
import * as THREE from 'three';
import { loadBody, loadFar, loadLook, Person } from './people.js';
import { FLOOR, BAYS } from './room.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T0 = 8.18, W = Math.PI * 2 / T0;
const LOOK = {
  raju: ['a', { shirt: '#2c4f78', trousers: '#2a3442', vest: '#ff5a08', hat: '#f0b400', moustache: 1, beard: .55, off: 0 }],
  meena: ['c', { shirt: '#7d2436', trousers: '#262a35', vest: '#c6e00c', hat: '#1f6fb5', beard: 0, off: 2 }],
  line1: ['a', { tone: '#e2d3c8', shirt: '#5d6350', trousers: '#33382f', vest: '#ff5a08', hat: '#f0b400', beard: .9, off: 4 }],
  line2: ['b', { shirt: '#46627c', trousers: '#2f3a46', vest: '#ff5a08', hat: '#f0b400', moustache: 1, beard: .5, hair: '#2b2725', off: 1 }],
  walk: ['a', { tone: '#f4e6da', shirt: '#66788a', trousers: '#27323f', vest: '#c6e00c', hat: '#eeeeea', beard: .3, off: 3 }],
  boss: ['b', { tone: '#fff0e4', shirt: '#c9d2d8', trousers: '#4a4438', hat: '#eeeeea', moustache: 1, beard: .15, hair: '#4a4643', off: 5 }],
  fitter: ['a', { tone: '#d8c4b4', shirt: '#40583f', trousers: '#36402f', hat: '#1f6fb5', beard: .7, off: 6 }],
};
const std = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const rod = (r, c, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), std(c, .35, m)); o.castShadow = true; o.span = (a, b) => { const d = b.clone().sub(a); o.position.copy(a).addScaledVector(d, .5); o.scale.y = d.length(); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }; return o; };
export class Crew {
  constructor(room, { base = '', fine = false, few = false } = {}) { this.root = new THREE.Group(); this.near = new THREE.Group(); this.root.add(this.near); this.room = room; this.P = {}; this.mode = 'run'; this.blend = 0; this.t = 0; this.ready = this.load(base, fine, few); }
  async load(base, fine, few) {
    const who = few ? ['raju', 'meena', 'line1', 'line2', 'walk'] : Object.keys(LOOK);
    await Promise.all(who.map(async n => { const [b, l] = LOOK[n]; try { const near = fine || (!few && (n === 'raju' || n === 'meena')), body = await (near ? loadBody : loadFar)(b, base); this.P[n] = new Person(body, l, await loadLook(body.m, base)); } catch (e) { console.warn('person', n, e.message); } }));
    const put = (n, x, z, ry, g = this.root) => { const p = this.P[n]; if (!p) return; p.root.position.set(x, FLOOR, z); p.root.rotation.y = ry; g.add(p.root); };
    put('raju', .245, -.70, 0, this.near); put('meena', -1.12, -.66, 1.05, this.near); put('line1', -2.3, this.room.zl - .98, 0); put('line2', 3.9, this.room.zl - .98, 0); put('walk', 3.4, 2, 0); put('boss', 8.7, 1.5, -2.2); put('fitter', 7.75, 1.95, 1.9);
    if (this.P.raju) { this.scope = rod(.0055, '#b9bec0', .9); this.knob = new THREE.Mesh(new THREE.SphereGeometry(.017, 16, 12), std('#c02412', .4)); this.P.raju.root.add(this.scope, this.knob); }
    const tab = (w, h, c) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(w, h, .012), std('#1c2220', .5)), b = new THREE.Mesh(new THREE.PlaneGeometry(w * .9, h * .9), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .25, roughness: .3 })); b.position.z = -.0068; b.rotation.y = Math.PI; g.add(a, b); a.castShadow = true; return g; };
    if (this.P.meena) { this.tab = tab(.17, .24, '#dfe9e2'); this.P.meena.root.add(this.tab); } if (this.P.walk) { this.pad = tab(.20, .28, '#f3efe2'); this.P.walk.root.add(this.pad); }
    this.hooks = ['line1', 'line2'].map(n => { if (!this.P[n]) return null; const h = rod(.011, '#6f7674', .7); this.P[n].root.add(h); return h; });
    this.root.traverse(o => { if (o.isMesh) o.castShadow = o.castShadow && true; }); this.up = true; this.update(0);
  }
  /** run: everyone at work. stopped: the line is down and people wait. repair: the pair by the pump steps back to give room. */
  set(mode) { this.mode = mode; }
  /** 1 = the pair by the pump is there, 0 = gone, so nothing stands behind an opened-up machine. */
  veil(k) { if (k === this.vk) return; this.vk = k; this.near.visible = k > .01; for (const n of ['raju', 'meena']) { const m = this.P[n]?.mesh; if (m) { m.material.userData.fd.value = k; m.castShadow = k > .5; } } const c = k > .5 ? 1 : .0001; this.scope?.scale.set(c, this.scope.scale.y, c); this.knob?.scale.setScalar(c); this.tab?.scale.setScalar(c); }
  at(i) { this.near.position.x = BAYS[i]; }
  update(dt) {
    this.t += dt; if (!this.up) return; const t = this.t, P = this.P, k = this.blend += ((this.mode === 'run' ? 0 : 1) - this.blend) * (1 - Math.exp(-dt * 2.5)), down = k > .5, s = Math.sin, c = Math.cos, mix = (a, b) => a.lerp(b, k);
    if (P.raju) { const p = P.raju, back = this.mode === 'repair' ? 1 : 0; p.root.position.x += ((back ? -.35 : .245) - p.root.position.x) * Math.min(1, dt * 3); p.root.position.z += ((back ? -1.12 : -.70) - p.root.position.z) * Math.min(1, dt * 3);
      if (back) { p.body(t, { lean: .04 }); p.legs(.12); p.hang(t); p.head(p.local(this.pump(.15, .32, 0))); this.scope.visible = this.knob.visible = false; }
      else { const lean = .82 + .02 * s(W * 2 * t); p.body(t, { lean, drop: .11, fwd: -.10, turn: .16 }); p.foot('L', .20, 0, .13); p.foot('R', -.15, 0, -.17); const tip = p.local(this.pump(.150, .3315, -.004)); p.head(V(.9, .55, .75), .75); p.wp[p.b.head].copy(p.bones[p.b.head].position).applyQuaternion(p.wq[p.b.neck]).add(p.wp[p.b.neck]); const ear = V(-.083, .062, .012).applyQuaternion(p.wq[p.b.head]).add(p.wp[p.b.head]); this.scope.visible = this.knob.visible = true; this.scope.span(ear, tip); this.knob.position.copy(ear); p.hand('R', ear.clone().lerp(tip, .34).add(V(-.03, .02, -.07)), V(-1, -.2, -.3)); p.hand('L', V(.23, .68, .20), V(1, .2, -.5)); } }
    if (P.meena) { const p = P.meena, look = Math.max(0, s(W * t)) ** .5; p.body(t, { lean: .05 }); p.legs(.09); const h = V(.055, 1.055, .275); p.hand('L', h.clone().add(V(.055, -.02, -.02))); this.tab.position.copy(h).add(V(-.01, .06, .05)); this.tab.rotation.set(-.62, 0, .06); p.hand('R', h.clone().add(V(-.11 + .02 * s(W * 5 * t), .055 + .022 * s(W * 7 * t), -.015))); p.head(look > .4 && !this.tapping ? p.local(this.pump(.25, .85, -.6)) : V(0, 1.05, .32)); }
    this.hooks?.forEach((h, i) => { const p = P['line' + (i + 1)]; if (!p || !h) return; const a = s(W * 4 * t + i * 2.1), work = 1 - k; p.body(t, { lean: .16 * work + .05 * a * work, turn: .12 * s(W * 2 * t + i) * work, drop: .02 }); p.legs(.15, 0); const near = mix(V(-.13, 1.02 + .03 * a, .30 + .07 * a), V(-.20, 1.12, .20)), far = mix(V(.13, 1.10 + .02 * a, .50 + .09 * a), V(-.17, 1.32, .22)), d = far.clone().sub(near).normalize(); p.hand('R', near); p.hand('L', far.clone(), V(.8, -.6, -.2)); h.span(near.clone().addScaledVector(d, down ? -1.08 : -.32), far.clone().addScaledVector(d, down ? .5 : .52)); p.head(down ? p.local(V(this.near.position.x + .2, .6, 0)) : V(.25 + .5 * s(W * 2 * t + i), .85, 1.0)); });
    if (P.walk) { const p = P.walk, L = 2.72, r = .65, C = 2 * L + 2 * Math.PI * r; let d = ((t * C / T0) % C + C) % C, x, z, y; const q = d; if (d < L) { x = d - L / 2; z = r; y = Math.PI / 2; } else if ((d -= L) < Math.PI * r) { const a = d / r; x = L / 2 + s(a) * r; z = c(a) * r; y = Math.PI / 2 + a; } else if ((d -= Math.PI * r) < L) { x = L / 2 - d; z = -r; y = -Math.PI / 2; } else { const a = (d - L) / r; x = -L / 2 - s(a) * r; z = -c(a) * r; y = -Math.PI / 2 + a; } p.root.position.set(5.0 + x, FLOOR, 2.05 + z); p.root.rotation.y = y;
      p.gait(q, t, { hands: () => { const h = V(.09, 1.08, .27); p.hand('L', h); this.pad.position.set(.02, 1.13, .33); this.pad.rotation.set(-.75, 0, .05); const a = q / 1.36 * Math.PI * 2; p.hand('R', V(-.25, p.m.hip + .03, .05 + s(a - Math.PI / 2) * -.2), V(-.25, 0, -1)); } }); p.head(d < 2.2 ? V(0, 1.1, .4) : V(1.2 * s(W * t), 1.4, 2), .8); }
    if (P.boss) { const p = P.boss, u = Math.max(0, s(W * t)); p.body(t, { turn: .25 * u }); p.legs(.12); p.hand('R', mix(V(-.22, 1.0, .10), V(-.23, .98, .02)).lerp(V(-.30, 1.36, .52), u * (1 - k)), V(-.7, -.7, 0)); p.hand('L', V(.20, .98, .02), V(1, 0, -.4)); p.head(u > .5 ? p.local(V(6.9, .3, 0)) : p.local(V(7.75, 1.2, 1.95))); }
    if (P.fitter) { const p = P.fitter; p.body(t, { lean: .03 }); p.legs(.12); if (down) { p.hand('R', V(.10, 1.17, .21)); p.hand('L', V(-.09, 1.14, .24)); } else { p.hand('L', V(.23, .99, .03), V(1, 0, -.4)); p.hand('R', V(-.20 + .05 * s(W * 3 * t), 1.08 + .06 * s(W * 3 * t + 1), .30), V(-.7, -.7, -.1)); } p.head(p.local(s(W * t) > .5 ? V(6.9, .3, 0) : V(8.7, 1.25, 1.5))); }
  }
  pump(x, y, z) { return V(this.near.position.x + x, y, z); }
}
