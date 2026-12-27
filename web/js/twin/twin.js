// The live machine. One class drives the landing page, the app, phone AR and VR headsets.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMachine, photo } from './machine.js';
import { hallEnv, xrayMaterial, thermalMaterial } from './studio.js';
import { Room, FLOOR, BAYS } from './room.js';
import { Crew } from './crew.js';
import { AOPass, Mirror } from './fx.js';
import { GAIN } from '../engine/motion.js';
const MOTOR = new Set(['frame', 'tbox', 'eyebolt', 'shieldDE', 'shieldNDE', 'cowl', 'fan', 'stator', 'rotor', 'sensor2']), FIXED = new Set(['base', 'isolator', 'guard', 'pipes']);

const V = (a, b, c) => new THREE.Vector3(a, b, c), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const still = matchMedia('(prefers-reduced-motion: reduce)');
export class Twin {
  constructor(el, { bg = '#cfd8d4', floor = '#cfd8d4', controls = false, fov = 27, room = true, best = false, base = '', phone = innerWidth < 760 } = {}) {
    this.el = el; this.phone = phone; this.fov = fov;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .9; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    el.appendChild(r.domElement); r.domElement.setAttribute('aria-hidden', 'true');
    const s = this.scene = new THREE.Scene(); this.bg = new THREE.Color(bg); this.bg0 = new THREE.Color(bg); s.background = this.bg; s.environment = hallEnv(r); s.environmentIntensity = .62; s.fog = new THREE.Fog(bg, 4.8, 10);
    this.cam = new THREE.PerspectiveCamera(fov, 1, .04, 30); this.cam.position.set(1, .72, 2.05); this.at = V(.06, .36, 0);
    const sun = this.sun = new THREE.DirectionalLight('#fff0d8', 2.9); sun.position.set(-1.4, 3.2, 2.2); sun.castShadow = true; const m = phone ? 1024 : best ? 4096 : 2048; sun.shadow.mapSize.set(m, m);
    Object.assign(sun.shadow.camera, best ? { left: -7.5, right: 9.5, top: 7, bottom: -5, near: -6, far: 16 } : { left: -3, right: 3, top: 2.6, bottom: -2.2, near: -1, far: 9 }); sun.shadow.radius = 4; sun.shadow.bias = -.0004; sun.shadow.normalBias = .003; s.add(sun, sun.target);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: floor, roughness: .55, envMapIntensity: .55, transparent: true })); this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = FLOOR + .003; this.floor.receiveShadow = true; s.add(this.floor);
    
    this.tint(new THREE.Color(bg)); this.rig = new THREE.Group(); s.add(this.rig); this.contact = contactShadow(); this.rig.add(this.contact); this.plinth = new THREE.Mesh(new THREE.BoxGeometry(1.74, .42, .82), photo(new THREE.MeshStandardMaterial({ color: '#b4b5ad', roughness: 1 }), 'floor', .9, { n: .9, big: .4, base })); this.plinth.position.y = -.211; this.plinth.castShadow = this.plinth.receiveShadow = true; this.rig.add(this.plinth);
    this.m = buildMachine({ paint: '#4d6b50', pumpPaint: '#4d6b50' }); this.rig.add(this.m.root); this.parts = this.m.parts;
    this.cut = new THREE.Plane(V(-1, 0, 0), 99); this.cutB = new THREE.Plane(V(1, 0, 0), -99);
    this.meshes = []; this.xr = []; this.decals = []; this.heatSpots = [new THREE.Vector4(.127, .27, 0, 0), new THREE.Vector4(-.3, .27, 0, 26), new THREE.Vector4(.25, .27, 0, 10)]; this.heatMat = thermalMaterial(this.heatSpots);
    this.m.root.traverse(o => { if (!o.isMesh) return; if (o.userData.base) this.meshes.push(o); else this.decals.push(o); });
    this.xm = xrayMaterial('#2f5a4c', 1.7, 0);
    for (const o of this.meshes) { o.userData.real = o.material; if (o.userData.shell) { const x = new THREE.Mesh(o.geometry, this.xm); x.visible = false; x.renderOrder = 3; o.parent.add(x); o.userData.x = x; this.xr.push(o); } }
    // shells need their own copies so they can fade without touching inner parts of the same paint
    const copies = new Map(); for (const o of this.xr) { const b = o.userData.real; if (!copies.has(b)) { const c = b.clone(); c.onBeforeCompile = b.onBeforeCompile; c.customProgramCacheKey = b.customProgramCacheKey; copies.set(b, c); } o.material = o.userData.real = copies.get(b); }
    this.shellMats = [...copies.values()];
    this.v = { xray: 0, explode: 0, sketch: 0, glow: 0, room: room ? 1 : 0 }; this.t = { ...this.v }; this.hand = {}; this.task = null; this.anims = []; this.time = 0; this.heat = false; this.fault = null; this.off = {}; this.cur = {}; for (const k in this.parts) this.cur[k] = V(0, 0, 0);
    this.faultMat = new THREE.MeshStandardMaterial({ color: '#ff6a30', roughness: .32, metalness: .45, emissive: '#ff3a00', emissiveIntensity: 0 });
    this.glow = new THREE.PointLight('#ff5a1f', 0, .8, 2); this.rig.add(this.glow);
    this.hover = null; this.rpm = 1; this.spin = 1; this.ray = new THREE.Raycaster(); this.fly = null; this.needs = 3; this.visible = true; this.shift = [0, 0]; this.on = {};
    if (controls) { const c = this.oc = new OrbitControls(this.cam, r.domElement); c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .45; c.maxDistance = 5.5; c.maxPolarAngle = 1.62; c.enablePan = false; c.target.copy(this.at); c.addEventListener('start', () => { this.fly = null; }); c.addEventListener('change', () => { this.needs = Math.max(this.needs, 2); }); }
    if (room) { this.mirror = phone ? null : new Mirror(); this.room = new Room(this.m, this.mirror, { phone: phone && !best, base }); s.add(this.room.root); this.crew = this.room.crew = new Crew(this.room, { base, fine: best, few: phone && !best }); this.room.root.add(this.crew.root); this.crew.ready.then(() => { this.r.shadowMap.needsUpdate = true; this.needs = 4; r.compileAsync(s, this.cam).catch(() => {}); }); }
    this.arrow = makeArrow(); this.arrow.visible = false; this.rig.add(this.arrow); this.pointer();
    this.best = best; const saved = +(() => { try { return localStorage.getItem('sw-q2') ?? -1; } catch { return -1; } })(); this.q = best ? 3 : saved >= 0 ? saved : 1; this.scale = 1; this.pace = { turn: 0, every: 1, refresh: 16.7, near: [], late: 1, seen: 0, prev: 0, dt: 0, ups: 0 };
    this.resize(); this.ro = new ResizeObserver(() => { if (Math.max(1, el.clientWidth) === this.w && Math.max(1, el.clientHeight) === this.h) return; this.resize(); if (this.running) this.draw(); }); this.ro.observe(el);
    this.io = new IntersectionObserver(e => { this.visible = e.at(-1).isIntersecting; this.needs = 2; }); this.io.observe(el);
    this.clock = performance.now(); this.busyAt = this.clock; for (const e of ['pointerdown', 'pointermove', 'wheel']) el.addEventListener(e, () => { this.busyAt = performance.now(); }, { passive: true, capture: true });
  }
  resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight); if (this.r.xr.isPresenting) return;
    this.w = w; this.h = h; const pr = this.best ? 1 : Math.min(devicePixelRatio || 1, this.phone ? [1, 1.35, 1.6, 1.6][this.q] : [this.weak ? .55 : .8, 1.2, 1.4, 1.5][this.q]) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h); this.cam.aspect = w / h; this.lens();
    this.comp?.dispose(); this.ao?.dispose(); this.comp = this.ao = this.bloom = null; if (this.q > 1 && (!this.phone || this.best)) { const c = this.comp = new EffectComposer(this.r, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w * pr, h * pr) })); c.setPixelRatio(pr); c.setSize(w, h); c.addPass(new RenderPass(this.scene, this.cam)); c.addPass(this.ao = new AOPass(this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0, .4, 1.5); c.addPass(this.bloom); c.addPass(new OutputPass()); }
    this.tint(this.tone || this.bg0); if (this.room) for (const o of [...this.room.rays, ...this.room.steam]) o.visible = this.q > 0; this.needs = 3;
  }
  lens() { const { w, h } = this; this.cam.fov = this.fov * (w / h < .9 ? 1.45 : w / h < 1.3 ? 1.15 : 1); if (this.shift[0] || this.shift[1]) this.cam.setViewOffset(w, h, this.shift[0] * w, this.shift[1] * h, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); }
  /** Backdrop colour. Lifted before the film curve so it lands on the colour asked for. */
  tint(c) { this.tone = this.tone || new THREE.Color(); this.tone.copy(c); this.scene.background.copy(c).multiplyScalar(this.comp ? 1.42 : 1); this.scene.fog.color.copy(c).multiplyScalar(1.42); this.floor.material.color.copy(c).multiplyScalar(.6); this.needs = 3; }
  set(t) { Object.assign(this.t, t); this.needs = Math.max(this.needs, 3); }
  mode(m) { this.shaking = m === 'shake'; if (this.shaking) this.second(); this.setHeat(m === 'heat'); this.set({ xray: m === 'xray' ? 1 : 0, explode: m === 'apart' ? 1 : 0, room: this.room ? { shake: 0, xray: .4, apart: .34, heat: .6 }[m] ?? 1 : 0 }); if (this.oc) this.oc.maxDistance = m === 'factory' ? 16 : 5.5; }
  /** The same machine on its first day, standing behind today's, for comparing how they move. */
  second() {
    if (this.day0) return; const R = this.day0 = new THREE.Group(), P = this.day0P = {}, inv = new THREE.Matrix4(), skip = new Set(this.m.inside); this.m.root.updateMatrixWorld(true);
    for (const id in this.parts) { const p = this.parts[id]; if (skip.has(id) || !p.group.visible) continue; const h = new THREE.Group(), g = new THREE.Group(); h.position.copy(p.home); h.add(g); R.add(h); inv.copy(p.group.matrixWorld).invert(); p.group.traverse(o => { if (!o.isMesh || !(o.userData.base || o.userData.decal)) return; const c = new THREE.Mesh(o.geometry, o.userData.real || o.material); c.castShadow = c.receiveShadow = o.castShadow; c.renderOrder = o.renderOrder; c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(inv, o.matrixWorld); g.add(c); }); P[id] = { h, g, home: p.home, spin: p.spin }; }
    const pl = new THREE.Mesh(this.plinth.geometry, this.plinth.material); pl.position.copy(this.plinth.position); pl.castShadow = pl.receiveShadow = true; const sh = contactShadow(); this.day0G = new THREE.Group(); this.day0G.add(R, pl, sh); this.day0G.position.set(-.12, 0, -1.22); this.day0G.visible = false; this.rig.add(this.day0G); this.phase = 0; this.move = null; this.move0 = null; this.r.compileAsync(this.day0G, this.cam, this.scene).catch(() => {});
  }
  /** Movements to show, in millimetres, from engine/motion.js: today's and day 0's. */
  setMotion(now, then) { this.move = now; this.move0 = then; this.needs = 4; }
  /** Slow motion: one real turn takes 1.7 s, everything enlarged by the printed amount. */
  sway(put, m) { const a = this.phase, B = GAIN.body / 1000, K = GAIN.knock(m.knock) / 1000, one = m.one * B, two = m.two * B, u = (a / (2 * Math.PI) * m.perTurn) % 1, k = m.knock * K, ring = m.kind === 'knock' ? k * Math.exp(-u * 5.5) * Math.sin(u * 34) : 0, T = this.time, hz = m.kind === 'hiss' ? k * .6 : 0;
    put((id, motor) => { const s = motor ? 1 : -1, y = one * Math.sin(a), z = one * .8 * Math.cos(a) + s * two * Math.sin(2 * a), x = s * two * .5 * Math.cos(2 * a), h = id === 'housing' || id === 'sensor' ? Math.abs(ring) : 0, c = hz && (id === 'casing' || id === 'cover' || id === 'riser'); return [x + (c ? hz * (Math.sin(T * 41) + Math.sin(T * 67.3)) * .5 : 0), y + h + (c ? hz * (Math.sin(T * 53.7) + Math.sin(T * 29.1)) * .5 : 0), z]; }); }
  /** Where the two name tags go. */
  pair() { return [[0, 0], [this.day0G?.position.x || 0, this.day0G?.position.z || 0]].map(([x, z]) => { const p = V(this.rig.position.x + x - .52, .47, z).project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }); }
  spots() { return BAYS.map(x => { const p = V(x, -.30, .62).project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h - 16, front: p.z < 1 }; }); }
  listener() { if (!this.on.ear) return; const c = this.r.xr.isPresenting ? this.r.xr.getCamera() : this.cam; this.on.ear(c.getWorldPosition(V(0, 0, 0)), V(0, 0, -1).transformDirection(c.matrixWorld), V(0, 1, 0).transformDirection(c.matrixWorld)); }
  bay(i) { if (!this.room || this.room.i === i) return; const dx = BAYS[i] - this.rig.position.x; this.rig.position.x = BAYS[i]; this.room.at(i); this.cam.position.x += dx; this.at.x += dx; if (this.oc) this.oc.target.x += dx; if (this.fly) { this.fly.p0.x += dx; this.fly.a0.x += dx; } this.sun.position.x = BAYS[i] - 1.4; this.sun.target.position.x = BAYS[i]; this.r.shadowMap.needsUpdate = true; this.m.setLabel('PUMP ' + [2, 5, 7][i]); this.setFault(this.fault, this.t.glow); this.needs = 4; }
  setHeat(on) { if (on === this.heat) return; this.heat = on; for (const o of this.meshes) { o.material = on ? this.heatMat : o.userData.real; } this.applyFault(); this.needs = 3; }
  setFault(id, sev, heat = this.heatNow || 0) { this.heatNow = heat; const bx = this.rig.position.x; this.heatSpots[1].x = bx - .3; this.heatSpots[2].x = bx + .25; if (this.fault !== id) { this.fault = id; this.applyFault(); } this.t.glow = sev; if (id) { const p = this.centre(id, true); this.heatSpots[0].set(p.x + bx, p.y, p.z, 6 + heat * 1.3); } this.needs = Math.max(this.needs, 3); }
  applyFault() { for (const o of this.meshes) if (!this.heat) o.material = o.userData.part === this.fault && !o.userData.shell ? this.faultMat : o.userData.real; }
  centre(id, rest) { const p = this.parts[id]; p.box ??= new THREE.Box3().setFromObject(p.group).getCenter(V(0, 0, 0)).sub(p.holder.position); return rest ? p.home.clone().add(p.box) : p.box.clone().applyMatrix4(p.holder.matrixWorld); }
  project(id, up = 0) { const p = this.centre(id); p.y += up; p.project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, front: p.z < 1 }; }
  pick(cx, cy) { const b = this.r.domElement.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1), this.cam); return this.pickRay(); }
  pickRay() { const hit = this.ray.intersectObjects(this.meshes.filter(o => !(o.userData.shell && this.v.xray > .5)), false)[0]; return hit ? { part: hit.object.userData.part, point: hit.point } : null; }
  goto(pos, at, ms = 1300) { if (still.matches) ms = 1; const bx = this.rig.position.x; pos = [pos[0] + bx, pos[1], pos[2]]; at = [at[0] + bx, at[1], at[2]]; this.fly = { p0: this.cam.position.clone(), a0: (this.oc ? this.oc.target : this.at).clone(), p1: V(...pos), a1: V(...at), t: 0, ms }; this.needs = 3; }
  /** Builds the ink drawing the first time it is needed. */
  sketch() {
    if (this.ink) return; const clipB = [this.cutB]; this.ink = new THREE.LineBasicMaterial({ color: '#17211d', clippingPlanes: clipB }); this.ink2 = new THREE.LineBasicMaterial({ color: '#17211d', transparent: true, opacity: .45, clippingPlanes: clipB });
    this.paper = new THREE.MeshBasicMaterial({ color: '#f3f6f4', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, clippingPlanes: clipB, toneMapped: false }); this.sk = [];
    for (const o of this.meshes) { const f = new THREE.Mesh(o.geometry, this.paper), l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 26), o.userData.shell ? this.ink : this.ink2); o.parent.add(f, l); this.sk.push(f, l); }
    const all = new Set(this.meshes.map(o => o.userData.real)); all.add(this.faultMat); for (const m of all) { m.clippingPlanes = [this.cut]; m.needsUpdate = true; }
  }
  step(dt) {
    const v = this.v, t = this.t, k = still.matches ? 999 : 5; let moving = false;
    for (const n in v) { const o = v[n]; v[n] = Math.abs(t[n] - o) < .0015 ? t[n] : damp(o, t[n], k, dt); if (v[n] !== o) moving = true; }
    this.time += dt; for (const a of [...this.anims]) { a.t = Math.min(1, a.t + dt / a.d); a.f(a.t); if (a.t === 1) { this.anims.splice(this.anims.indexOf(a), 1); a.end?.(); } moving = true; }
    for (const id in this.parts) { const p = this.parts[id], c = this.cur[id], q = this.off[id] || [0, 0, 0], hd = this.hand[id], o = hd ? [q[0] + hd[0], q[1] + hd[1], q[2] + hd[2]] : q, x = o[0] + p.ex.x * v.explode, y = o[1] + p.ex.y * v.explode, z = o[2] + p.ex.z * v.explode; if (Math.abs(c.x - x) + Math.abs(c.y - y) + Math.abs(c.z - z) > .0004) { const kk = hd && this.drag ? 30 : k; c.set(damp(c.x, x, kk, dt), damp(c.y, y, kk, dt), damp(c.z, z, kk, dt)); moving = true; } p.holder.position.copy(p.home).add(c); }
    this.easing = moving; if (moving) this.r.shadowMap.needsUpdate = true;
    const xr = v.xray, solid = xr < .5; for (const m of this.shellMats) { m.transparent = xr > .01; m.opacity = 1 - xr; m.depthWrite = solid; } this.xm.uniforms.g.value = .62 * xr;
    for (const o of this.xr) { o.visible = this.heat ? xr < .5 : xr < .985; o.castShadow = solid; o.userData.x.visible = xr > .01; }
    if (t.sketch > 0 || v.sketch > .001) { this.sketch(); const x = 2.7 * v.sketch - 1.05 + (v.sketch >= 1 ? 9 : 0) - (v.sketch <= 0 ? 9 : 0); this.cutB.normal.set(-1, 0, 0); this.cutB.constant = x; this.cut.normal.set(1, 0, 0); this.cut.constant = -x; for (const o of this.sk) o.visible = v.sketch > .001; } else if (this.sk) { this.cut.normal.set(1, 0, 0); this.cut.constant = 99; for (const o of this.sk) o.visible = false; }
    this.faultMat.emissiveIntensity = v.glow * 1.5; this.faultMat.color.setRGB(.9, .9 - .62 * v.glow, .9 - .85 * v.glow);
    if (this.fault) { const c = this.centre(this.fault); this.rig.worldToLocal(c); this.glow.position.set(c.x, c.y, c.z + .1); } this.glow.intensity = v.glow * .3; this.contact.material.opacity = .6 * (1 - .4 * v.explode); if (this.bloom) this.bloom.strength = Math.max(v.glow * .12, v.room * .10);
    const seen = xr > .01 || v.explode > .01 || v.sketch > .001 || Object.keys(this.off).length > 0 || !!this.task || Object.keys(this.hand).length > 0; for (const id of this.m.inside) this.parts[id].holder.visible = seen;
    const inner = !this.heat && xr < .5 && v.sketch < .01; for (const o of this.decals) o.visible = inner || o.userData.part === 'isolator' && !this.heat;
    if (this.crew) { this.away = damp(this.away || 0, this.room?.repair ? 1 : 0, 5, dt); this.crew.veil(Math.min(1, Math.max(0, 1.15 - 1.3 * Math.max(v.xray, v.explode * 2, this.away)))); } const rm = this.room ? v.room : 0, fg = this.scene.fog; this.plinth.visible = rm < .02 && !this.inAR; if (this.room && fg) { this.room.root.visible = rm > .02; fg.near = rm > .02 ? 2.4 + 9 * rm : 4.8; fg.far = rm > .02 ? 6 + 26 * rm + 48 * rm ** 4 : 10; const so = Math.min(1, Math.max(0, 1 - rm / .3)); this.floor.visible = so > .01; this.floor.material.opacity = so; const open = v.explode < .06 && !this.off.casing && !this.hand.casing; this.room.bay[this.room.i].visible = open; }
    this.spin = damp(this.spin, this.rpm, 2.2, dt); const sp = this.spin, T = this.time, amp = still.matches || this.shaking ? 0 : sp * (.00012 + .0016 * v.glow * v.glow) * (1 - v.explode); this.m.root.position.set(Math.sin(T * 82.955) * amp * .5, Math.sin(T * 98.317 + 1) * amp + Math.sin(T * 61.448) * amp * .4, Math.sin(T * 70.665 + 2) * amp);
    if (this.day0G) { const on = this.shaking && v.room < .25; this.day0G.visible = on; if (on && this.move && !still.matches) { this.phase += dt * 2 * Math.PI * 24 / GAIN.slow * sp; this.sway(f => { for (const id in this.parts) if (!FIXED.has(id)) { const q = f(id, MOTOR.has(id)); const h = this.parts[id].holder.position; h.x += q[0]; h.y += q[1]; h.z += q[2]; } }, this.move); this.sway(f => { for (const id in this.day0P) { const p = this.day0P[id]; if (FIXED.has(id)) continue; const q = f(id, MOTOR.has(id)); p.h.position.set(p.home.x + q[0], p.home.y + q[1], p.home.z + q[2]); if (p.spin) p.g.rotation.x = this.phase * (p.spin === true ? 1 : p.spin); } }, this.move0); if (this.q > 0) this.r.shadowMap.needsUpdate = true; moving = true; } }
    this.m.flow.uniforms.t.value += dt * sp; this.m.flow.uniforms.b.value = this.fault === 'impeller' ? .15 + .55 * v.glow : .10; const pr = sp * (.62 - (this.fault === 'impeller' ? .24 * v.glow : 0)) + (still.matches ? 0 : sp * (.004 + .05 * v.glow) * (Math.sin(T * 12.2896) + Math.sin(T * 30.724) * .6)); this.m.needle.rotation.z = -Math.PI * (.75 + 1.5 * Math.max(0, pr, this.press = (this.press || 0) + ((this.held || 0) - (this.press || 0)) * (1 - Math.exp(-dt * 2.2))));
    this.drip(dt); if (this.task && this.arrow.visible) { const a = this.arrow, k = this.task; a.position.copy(a.userData.p).addScaledVector(a.userData.d, still.matches ? .03 : .03 + .025 * Math.sin(T * 4)); moving = true; }
    if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt * 1000 / f.ms); const e = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; this.cam.position.lerpVectors(f.p0, f.p1, e); const a = V(0, 0, 0).lerpVectors(f.a0, f.a1, e); if (this.oc) this.oc.target.copy(a); this.at.copy(a); if (f.t === 1) this.fly = null; moving = true; }
    if ((this.rpm > 0 || this.spin > .01) && !still.matches) { for (const p of Object.values(this.parts)) if (p.spin) p.group.rotation.x += dt * (this.shaking ? 3.77 : 6.1448) * this.spin * (p.spin === true ? 1 : p.spin); moving = true; }
    if (this.room && this.room.root.visible) { this.room.update(dt); this.shade = (this.shade || 0) + 1; if (this.q > 0 && (this.best || this.shade % (this.scale < 1 ? 3 : 2) === 0)) this.r.shadowMap.needsUpdate = true; } return moving;
  }
  /** Compile everything in the background, pick a quality this computer can hold, then start. The picture underneath stays until then. */
  async start() {
    this.step(.01); if (this.oc) this.oc.update(); else this.cam.lookAt(this.at); const r = this.r, gl = r.getContext(), px = new Uint8Array(4);
    const warm = async () => { r.setRenderTarget(this.comp ? this.comp.renderTarget1 : null); try { await r.compileAsync(this.scene, this.cam); } catch {} r.setRenderTarget(null); }, breathe = () => new Promise(f => setTimeout(f, 30));
    const time = n => { let b = 1e9; for (let i = 0; i < n; i++) { const a = performance.now(); this.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); b = Math.min(b, performance.now() - a); } return b; };
    await warm(); r.shadowMap.needsUpdate = true; this.draw(); await breathe(); let ms = this.best ? 0 : time(2);
    // a laptop's graphics chip rests at a slow speed: let it wake up before judging it, or it is stuck with a coarse picture
    if (ms > 11 && ms < 90) { for (const end = performance.now() + 450; performance.now() < end;) time(1); ms = time(3); } if (ms > 22 && this.q) this.setQ(this.q > 1 ? 1 : 0); this.cost = ms; { const e = gl.getExtension('WEBGL_debug_renderer_info'), n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; this.soft = /swiftshader|llvmpipe|basic render|software/i.test(n); } if (this.soft) this.pace.every = 2; if (ms > 40) { this.weak = true; this.resize(); }
    this.clock = performance.now(); this.running = true; r.setAnimationLoop((t, f) => this.tick(t, f)); this.on.ready?.();
    // strong graphics card: add contact shading, glow and reflections, prepared off to the side so nothing stalls
    if (!this.best && !this.phone && this.q === 1 && ms < 5) { await breathe(); const go = async q => { const old = this.q; this.q = q; this.resize(); const c = this.comp; this.comp = null; this.q = old; r.setRenderTarget(c.renderTarget1); try { await r.compileAsync(this.scene, this.cam); } catch {} r.setRenderTarget(null); c.dispose(); this.setQ(q); await breathe(); return time(2); }; if (await go(2) > 9) this.setQ(1); else if (time(1) < 5) { this.setQ(3); if (time(2) > 9) this.setQ(2); } }
    (self.requestIdleCallback || setTimeout)(() => { const d = new THREE.Mesh(this.meshes[0].geometry, this.heatMat), x = new THREE.Mesh(this.meshes[0].geometry, this.xm); d.position.y = x.position.y = -50; this.scene.add(d, x); r.compileAsync(this.scene, this.cam).finally(() => this.scene.remove(d, x)); });
  }
  setQ(q) { this.q = q; this.scale = 1; this.pace.late = 1; this.pace.seen = 0; try { localStorage.setItem('sw-q2', q); } catch {} this.resize(); }
  draw() { this.mirrored(); if (this.comp) this.comp.render(.016); else this.r.render(this.scene, this.cam); }
  tick(now, frame) {
    if (this.r.xr.isPresenting) { const dt = Math.max(0, Math.min(.05, (now - this.clock) / 1000)); this.clock = now; this.step(dt); this.listener(); this.on.xr?.(frame, dt); this.r.render(this.scene, this.cam); return; }
    const P = this.pace, rest = !this.visible || document.hidden, beat = now - P.prev; P.prev = now; if (rest) { this.clock = now; P.seen = 0; return; }
    // the screen's own rhythm: the quickest steady gap between refreshes
    if (beat > 3 && beat < 60) { P.near.push(beat); if (P.near.length === 24) { P.near.sort((x, y) => x - y); if (!P.slow || P.near[12] < P.refresh * .7) { P.refresh = Math.min(P.refresh, P.near[8]); P.slow = false; } P.near.length = 0; } }
    // draw on every refresh (every second one on very fast screens), always evenly spaced; rest a little after two quiet minutes, sooner on a phone
    const base = Math.max(1, Math.round(15 / P.refresh)), quiet = now - this.busyAt > (this.phone ? 25e3 : 12e4) && !this.fly && !this.drag && !this.anims.length && !this.easing, every = base * Math.max(P.every, quiet ? 2 : 1); if (++P.turn < every) return; P.turn = 0;
    const gap = now - this.clock, want = every * P.refresh; this.clock = now; P.dt = Math.abs(gap - P.dt) < P.dt * .35 ? P.dt + (gap - P.dt) * .2 : gap; const dt = Math.max(0, Math.min(.08, P.dt / 1000));
    const mv = this.step(dt); if (this.oc) this.oc.update(); else this.cam.lookAt(this.at);
    this.on.frame?.(dt, now); this.listener(); if (!mv && --this.needs < 0) return; if (gap < 250) this.keep(gap / want); this.draw();
  }
  /** Too slow for this computer? First draw a little coarser, then drop effects, and only then draw every second refresh, evenly. */
  keep(late) { const P = this.pace; P.late += (Math.min(4, late) - P.late) * .05; if (++P.seen < 40) return;
    // a steady half rate that a coarser picture did not change is the screen or a battery saver, not the graphics: take it as the rhythm
    if (P.late > 1.85 && P.late < 2.15 && this.scale < .75 && !P.slow) { P.slow = true; P.refresh *= 2; P.late = 1; P.seen = 0; this.scale = 1; this.resize(); return; }
    if (P.late > 1.22) { P.seen = 0; P.late = 1; P.good = 0; if (this.q > 1) this.setQ(this.q - 1); else if (this.scale > .72) { this.scale = Math.max(.7, this.scale - .15); this.resize(); } else if (this.q) { this.setQ(0); this.scale = .85; this.resize(); } else if (P.every < 2 && !P.slow) P.every = 2; }
    else if (P.late < 1.06 && this.scale < 1 && P.ups < 2 && (P.good = (P.good || 0) + 1) > 900) { P.good = 0; P.ups++; this.scale = Math.min(1, this.scale + .15); P.seen = 0; this.resize(); }
    // smooth for a while at the lowest setting: try the sharper one again
    else if (P.late < 1.06 && !this.q && this.scale === 1 && !this.soft && P.every < 2 && P.ups < 2 && (P.good = (P.good || 0) + 1) > 500) { P.good = 0; P.ups++; this.setQ(1); } }
  mirrored(force) { const m = this.mirror; if (!m) return; const on = this.q > 2 && this.v.room > .5; m.u.mirK.value = on ? 1 : 0; if (on && (this.shade & 1 || force || this.best)) m.render(this.r, this.scene, this.cam, FLOOR, [this.room.floor, this.floor, this.arrow, ...this.room.rays]); }
  /** Oil weeps from the worn bearing's housing and drops to the plinth. */
  drip(dt) { if (!this.drop) { const m = new THREE.MeshStandardMaterial({ color: '#1c1003', envMapIntensity: .35, roughness: .22 }); this.drop = new THREE.Mesh(new THREE.SphereGeometry(.0052, 14, 10), m); this.pool = new THREE.Mesh(new THREE.CircleGeometry(.05, 40).rotateX(-Math.PI / 2), m); this.pool.scale.set(1.3, 1, .8); this.pool.position.set(.112, .1118, .055); this.pool.material.transparent = true; this.rig.add(this.drop, this.pool); } const on = this.fault === 'brgAOuter' && this.v.glow > .3 && this.v.explode < .1 && !this.heat && !this.task && !this.shaking; this.drop.visible = this.pool.visible = on; if (!on) return; const f = (this.time % 2.045) / 2.045, g = f < .7 ? 0 : (f - .7) / .3; this.drop.position.set(.108, .214 - g * g * .10, .03); this.drop.scale.set(1, f < .7 ? .4 + f : 1.35, 1); this.pool.scale.set(.5 + this.v.glow, 1, .35 + .5 * this.v.glow); }
  /* ---- hands-on repair: drag a part along its real direction, or tap bolts and switches ---- */
  setTask(k) { this.task = k; this.drag = null; this.hand = {}; this.arrow.visible = !!k; if (!k) return; const d = V(...(k.dir || [0, -1, 0])).normalize(), c = this.centre(k.anchor, true).add(V(...(this.off[k.anchor] || [0, 0, 0]))).add(V(...(k.at || [0, 0, 0]))); this.arrow.userData = { d: k.dir ? d : d.clone().negate(), p: k.dir ? c.clone().addScaledVector(d, .06) : c.clone().addScaledVector(d, -.12) }; this.arrow.position.copy(this.arrow.userData.p); this.arrow.quaternion.setFromUnitVectors(V(0, 1, 0), d); this.needs = 4; }
  hits(ray, near = .05) { const k = this.task; if (!k) return null; const w = V(0, 0, 0), test = id => { w.copy(this.centre(id)); return ray.distanceToPoint(w); }; if (k.bolts) { let b = null, m = near * 1.3; for (const id of k.bolts) if (this.parts[id].group.visible) { const q = test(id); if (q < m) { m = q; b = id; } } return b; }
    const set = new Set(k.parts || [k.anchor]), R = this.ray; R.ray.copy(ray); const h = R.intersectObjects([...this.meshes, ...this.decals].filter(o => set.has(o.userData.part)), false)[0]; this.arrow.getWorldPosition(w); return h || ray.distanceToPoint(w) < near ? k.parts?.[0] || k.anchor : null; }
  grab(ray, from) { const id = this.hits(ray, from ? .09 : .06), k = this.task; if (!id) return false; if (k.bolts || k.tap) { if (k.bolts) this.unscrew(id); else { this.arrow.visible = false; this.task = null; k.done(); } return true; } const w = this.centre(id); this.drag = { k, v: 0, from, base: w.clone(), s0: from ? 0 : along(ray, w, V(...k.dir)) }; this.on.grab?.(true); return true; }
  pull(ray, to) { const g = this.drag; if (!g) return; const d = V(...g.k.dir).applyQuaternion(this.rig.getWorldQuaternion(new THREE.Quaternion())), s = this.rig.scale.x, raw = to ? to.clone().sub(g.from).dot(d) / s : (along(ray, g.base, d) - g.s0) / s; g.v = Math.max(0, Math.min(g.k.dist, raw)); for (const p of g.k.parts) this.hand[p] = g.k.dir.map(q => q * g.v * (g.k.share?.[p] ?? 1)); this.arrow.visible = false; this.needs = 4; if (g.v >= g.k.dist * .96) this.release(); }
  release() { const g = this.drag; if (!g) return false; this.drag = null; this.on.grab?.(false); if (g.v > g.k.dist * .55) { this.task = null; g.k.done(); } else { this.hand = {}; this.arrow.visible = true; } this.needs = 4; return true; }
  unscrew(id) { const L = this.m.bolts, i = L.indexOf(id), pair = [id, L[(i + 4) % 8]], k = this.task; for (const b of pair) { const p = this.parts[b], [y, z] = p.axis; this.anims.push({ t: 0, d: .75, f: u => { const a = u * 14, c = Math.cos(a), s = Math.sin(a); p.group.rotation.x = a; p.group.position.set(-.10 * u, y - (y * c - z * s) - (u > .8 ? (u - .8) * .9 : 0), z - (y * s + z * c)); }, end: () => { p.group.visible = false; if (this.task === k && k?.bolts.every(q => !this.parts[q].group.visible)) { this.task = null; k.done(); } } }); } this.on.tick?.('bolt'); this.needs = 4; }
  refit() { for (const b of this.m.bolts) { const g = this.parts[b].group; g.visible = true; g.rotation.x = 0; g.position.set(0, 0, 0); } this.anims.length = 0; }
  isolate(off) { const h = this.m.handle, a = h.rotation.z, b = off ? -Math.PI / 2 : 0; this.anims.push({ t: 0, d: .35, f: u => { h.rotation.z = a + (b - a) * u; }, end: () => { this.m.lockM.visible = off; } }); this.needs = 4; }
  pointer() { const el = this.r.domElement, ray = e => { const b = el.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), this.cam); return this.ray.ray.clone(); };
    el.addEventListener('pointerdown', e => { if (!this.task || !this.grab(ray(e))) return; this.busy = true; e.stopImmediatePropagation(); if (this.oc) this.oc.enabled = false; el.setPointerCapture(e.pointerId); }, true); el.addEventListener('pointermove', e => { if (this.drag) { this.pull(ray(e)); e.stopImmediatePropagation(); } else if (this.task) el.style.cursor = this.hits(ray(e)) ? 'grab' : ''; }, true);
    const up = () => { this.release(); if (this.oc) this.oc.enabled = true; el.style.cursor = ''; setTimeout(() => { this.busy = false; }, 60); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
  still(w, h) { this.step(9); this.step(9); if (this.oc) this.oc.update(); else this.cam.lookAt(this.at); this.r.shadowMap.needsUpdate = true; this.mirrored(1); this.draw(); }
}
const along = (ray, p, d) => { const w = p.clone().sub(ray.origin), b = ray.direction.dot(d), den = 1 - b * b; return den < .02 ? 0 : (b * w.dot(ray.direction) - w.dot(d)) / den; };
function makeArrow() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffb300', depthTest: false, transparent: true, toneMapped: false, fog: false }), a = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .09, 16).translate(0, .045, 0), m), b = new THREE.Mesh(new THREE.ConeGeometry(.022, .045, 24).translate(0, .11, 0), m); a.renderOrder = b.renderOrder = 20; g.add(a, b); return g; }
function contactShadow() { // soft dark patch where the frame meets the floor
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.filter = 'blur(16px)'; g.fillStyle = '#0a120e'; g.fillRect(70, 74, 372, 108); g.filter = 'blur(7px)'; g.fillRect(78, 84, 356, 18); g.fillRect(78, 154, 356, 18);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.62, .72), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = 1; return m;
}
