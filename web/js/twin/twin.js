// The live machine. One class drives the landing page, the app, phone AR and VR headsets.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMachine } from './machine.js';
import { studioEnv, xrayMaterial, thermalMaterial } from './studio.js';

const V = (a, b, c) => new THREE.Vector3(a, b, c), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const still = matchMedia('(prefers-reduced-motion: reduce)');
export class Twin {
  constructor(el, { bg = '#cfd8d4', floor = '#cfd8d4', controls = false, fov = 27, phone = innerWidth < 760 } = {}) {
    this.el = el; this.phone = phone; this.fov = fov;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .88; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    el.appendChild(r.domElement); r.domElement.setAttribute('aria-hidden', 'true');
    const s = this.scene = new THREE.Scene(); this.bg = new THREE.Color(bg); s.background = this.bg; s.environment = studioEnv(r); s.environmentIntensity = .78; s.fog = new THREE.Fog(bg, 4.8, 10);
    this.cam = new THREE.PerspectiveCamera(fov, 1, .04, 30); this.cam.position.set(1, .72, 2.05); this.at = V(.06, .36, 0);
    const sun = this.sun = new THREE.DirectionalLight('#fff1dc', 3.1); sun.position.set(-1.4, 3.2, 2.2); sun.castShadow = true; const m = phone ? 1024 : 2048; sun.shadow.mapSize.set(m, m);
    Object.assign(sun.shadow.camera, { left: -1.5, right: 1.9, top: 1.4, bottom: -1.2, near: .5, far: 8 }); sun.shadow.radius = 4; sun.shadow.bias = -.0004; sun.shadow.normalBias = .003; s.add(sun, sun.target);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: floor, roughness: .55, envMapIntensity: .55 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; s.add(this.floor);
    this.contact = contactShadow(); s.add(this.contact);
    this.tint(new THREE.Color(bg)); this.rig = new THREE.Group(); s.add(this.rig);
    this.m = buildMachine({ paint: '#4d6b50', pumpPaint: '#4d6b50' }); this.rig.add(this.m.root); this.parts = this.m.parts;
    this.cut = new THREE.Plane(V(-1, 0, 0), 99); this.cutB = new THREE.Plane(V(1, 0, 0), -99);
    this.meshes = []; this.xr = []; this.heatSpots = [new THREE.Vector4(.127, .27, 0, 0), new THREE.Vector4(-.3, .27, 0, 26), new THREE.Vector4(.25, .27, 0, 10)]; this.heatMat = thermalMaterial(this.heatSpots);
    this.m.root.traverse(o => { if (o.isMesh) this.meshes.push(o); });
    this.xm = xrayMaterial('#2f5a4c', 1.7, 0);
    for (const o of this.meshes) { o.userData.real = o.material; if (o.userData.shell) { const x = new THREE.Mesh(o.geometry, this.xm); x.visible = false; x.renderOrder = 3; o.parent.add(x); o.userData.x = x; this.xr.push(o); } }
    // shells need their own copies so they can fade without touching inner parts of the same paint
    const copies = new Map(); for (const o of this.xr) { const b = o.userData.real; if (!copies.has(b)) { const c = b.clone(); c.onBeforeCompile = b.onBeforeCompile; c.customProgramCacheKey = b.customProgramCacheKey; copies.set(b, c); } o.material = o.userData.real = copies.get(b); }
    this.shellMats = [...copies.values()];
    this.v = { xray: 0, explode: 0, sketch: 0, glow: 0 }; this.t = { xray: 0, explode: 0, sketch: 0, glow: 0 }; this.heat = false; this.fault = null; this.off = {}; this.cur = {}; for (const k in this.parts) this.cur[k] = V(0, 0, 0);
    this.faultMat = new THREE.MeshPhysicalMaterial({ color: '#ff6a30', roughness: .32, metalness: .45, emissive: '#ff3a00', emissiveIntensity: 0 });
    this.glow = new THREE.PointLight('#ff5a1f', 0, .8, 2); this.rig.add(this.glow);
    this.hover = null; this.rpm = 1; this.ray = new THREE.Raycaster(); this.fly = null; this.needs = 3; this.visible = true; this.shift = [0, 0]; this.on = {};
    if (controls) { const c = this.oc = new OrbitControls(this.cam, r.domElement); c.enableDamping = true; c.dampingFactor = .08; c.minDistance = .45; c.maxDistance = 4; c.maxPolarAngle = 1.52; c.enablePan = false; c.target.copy(this.at); c.addEventListener('start', () => { this.fly = null; }); c.addEventListener('change', () => { this.needs = Math.max(this.needs, 2); }); }
    this.resize(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
    this.io = new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.needs = 2; }); this.io.observe(el);
    this.clock = performance.now(); this.ema = 16; this.q = phone ? 1 : 2; r.setAnimationLoop((t, f) => this.tick(t, f));
  }
  resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight); if (this.r.xr.isPresenting) return;
    this.w = w; this.h = h; const pr = Math.min(devicePixelRatio || 1, this.q === 0 ? 1 : this.phone ? 1.6 : 1.75); this.r.setPixelRatio(pr); this.r.setSize(w, h); this.cam.aspect = w / h; this.lens();
    if (!this.phone) { this.comp?.dispose(); const c = this.comp = new EffectComposer(this.r, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 })); c.setPixelRatio(pr); c.setSize(w, h); c.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0, .4, 1.5); c.addPass(this.bloom); c.addPass(new OutputPass()); }
    this.needs = 3;
  }
  lens() { const { w, h } = this; this.cam.fov = this.fov * (w / h < .9 ? 1.45 : w / h < 1.3 ? 1.15 : 1); if (this.shift[0] || this.shift[1]) this.cam.setViewOffset(w, h, this.shift[0] * w, this.shift[1] * h, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); }
  /** Backdrop colour. Lifted before the film curve so it lands on the colour asked for. */
  tint(c) { this.scene.background.copy(c).multiplyScalar(this.phone ? 1 : 1.42); this.scene.fog.color.copy(c).multiplyScalar(1.42); this.floor.material.color.copy(c).multiplyScalar(.6); this.needs = 3; }
  set(t) { Object.assign(this.t, t); this.needs = Math.max(this.needs, 3); }
  mode(m) { this.setHeat(m === 'heat'); this.set({ xray: m === 'xray' ? 1 : 0, explode: m === 'apart' ? 1 : 0 }); }
  setHeat(on) { if (on === this.heat) return; this.heat = on; for (const o of this.meshes) { o.material = on ? this.heatMat : o.userData.real; } this.applyFault(); this.needs = 3; }
  setFault(id, sev, heat = 0) { if (this.fault !== id) { this.fault = id; this.applyFault(); } this.t.glow = sev; if (id) { const p = this.centre(id, true); this.heatSpots[0].set(p.x, p.y, p.z, 6 + heat * 1.3); } this.needs = Math.max(this.needs, 3); }
  applyFault() { for (const o of this.meshes) if (!this.heat) o.material = o.userData.part === this.fault && !o.userData.shell ? this.faultMat : o.userData.real; }
  centre(id, rest) { const p = this.parts[id]; p.box ??= new THREE.Box3().setFromObject(p.group).getCenter(V(0, 0, 0)).sub(p.holder.position); return rest ? p.home.clone().add(p.box) : p.box.clone().applyMatrix4(p.holder.matrixWorld); }
  project(id, up = 0) { const p = this.centre(id); p.y += up; p.project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, front: p.z < 1 }; }
  pick(cx, cy) { const b = this.r.domElement.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1), this.cam); return this.pickRay(); }
  pickRay() { const hit = this.ray.intersectObjects(this.meshes.filter(o => !(o.userData.shell && this.v.xray > .5)), false)[0]; return hit ? { part: hit.object.userData.part, point: hit.point } : null; }
  goto(pos, at, ms = 1300) { if (still.matches) ms = 1; this.fly = { p0: this.cam.position.clone(), a0: (this.oc ? this.oc.target : this.at).clone(), p1: V(...pos), a1: V(...at), t: 0, ms }; this.needs = 3; }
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
    for (const id in this.parts) { const p = this.parts[id], c = this.cur[id], o = this.off[id] || [0, 0, 0], x = o[0] + p.ex.x * v.explode, y = o[1] + p.ex.y * v.explode, z = o[2] + p.ex.z * v.explode; if (Math.abs(c.x - x) + Math.abs(c.y - y) + Math.abs(c.z - z) > .0004) { c.set(damp(c.x, x, k, dt), damp(c.y, y, k, dt), damp(c.z, z, k, dt)); moving = true; } p.holder.position.copy(p.home).add(c); }
    if (moving) this.r.shadowMap.needsUpdate = true;
    const xr = v.xray, solid = xr < .5; for (const m of this.shellMats) { m.transparent = xr > .01; m.opacity = 1 - xr; m.depthWrite = solid; } this.xm.uniforms.g.value = .62 * xr;
    for (const o of this.xr) { o.visible = this.heat ? xr < .5 : xr < .985; o.castShadow = solid; o.userData.x.visible = xr > .01; }
    if (t.sketch > 0 || v.sketch > .001) { this.sketch(); const x = 2.7 * v.sketch - 1.05 + (v.sketch >= 1 ? 9 : 0) - (v.sketch <= 0 ? 9 : 0); this.cutB.normal.set(-1, 0, 0); this.cutB.constant = x; this.cut.normal.set(1, 0, 0); this.cut.constant = -x; for (const o of this.sk) o.visible = v.sketch > .001; } else if (this.sk) { this.cut.normal.set(1, 0, 0); this.cut.constant = 99; for (const o of this.sk) o.visible = false; }
    this.faultMat.emissiveIntensity = v.glow * 1.5; this.faultMat.color.setRGB(.9, .9 - .62 * v.glow, .9 - .85 * v.glow);
    if (this.fault) { const c = this.centre(this.fault); this.rig.worldToLocal(c); this.glow.position.set(c.x, c.y, c.z + .1); } this.glow.intensity = v.glow * .3; this.contact.material.opacity = .55 * (1 - .4 * v.explode); if (this.bloom) this.bloom.strength = v.glow * .12;
    if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt * 1000 / f.ms); const e = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; this.cam.position.lerpVectors(f.p0, f.p1, e); const a = V(0, 0, 0).lerpVectors(f.a0, f.a1, e); if (this.oc) this.oc.target.copy(a); this.at.copy(a); if (f.t === 1) this.fly = null; moving = true; }
    if (this.rpm > 0 && !still.matches) { for (const p of Object.values(this.parts)) if (p.spin) p.group.rotation.x += dt * 5.5 * this.rpm * (p.spin === true ? 1 : p.spin); if (this.rpm > .02) moving = true; }
    return moving;
  }
  tick(now, frame) {
    const dt = Math.max(0, Math.min(.05, (now - this.clock) / 1000)); if (this.r.xr.isPresenting) { this.clock = now; this.step(dt); this.on.xr?.(frame, dt); this.r.render(this.scene, this.cam); return; }
    if (!this.visible || document.hidden) { this.clock = now; return; }
    this.clock = now; const mv = this.step(dt); if (this.oc) { this.oc.update(); } else this.cam.lookAt(this.at);
    this.on.frame?.(dt, now); if (!mv && --this.needs < 0) return;
    if (this.comp && this.q > 0) this.comp.render(dt); else this.r.render(this.scene, this.cam);
    if (dt < .05) { this.ema = this.ema * .96 + dt * 40; if (this.ema > 34 && this.q > 0 && (this.slow = (this.slow || 0) + 1) > 50) { this.q--; this.slow = 0; this.resize(); } }
  }
  still(w, h) { this.step(9); this.step(9); if (this.oc) this.oc.update(); else this.cam.lookAt(this.at); this.r.shadowMap.needsUpdate = true; if (this.comp && !this.phone) this.comp.render(.016); else this.r.render(this.scene, this.cam); }
}
function contactShadow() { // soft dark patch where the frame meets the floor
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.filter = 'blur(16px)'; g.fillStyle = '#0a120e'; g.fillRect(70, 74, 372, 108); g.filter = 'blur(7px)'; g.fillRect(78, 84, 356, 18); g.fillRect(78, 154, 356, 18);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.62, .72), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = 1; return m;
}
