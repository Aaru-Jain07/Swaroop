// The motor + pump set, built from code in metres (about 1.25 m long). Shaft runs along X.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const SH = 0.27;              // shaft height
const crease = g => toCreasedNormals(g, 0.55);
const lathe = (pts, seg = 72) => { // pts: [x, r] along the shaft
  const g = new THREE.LatheGeometry(pts.map(([x, r]) => new THREE.Vector2(Math.max(r, 1e-5), x)), seg);
  g.rotateZ(-Math.PI / 2); return crease(g);
};
const ring = (x0, x1, ri, ro, b = 0.0015, seg = 72) => lathe([[x0, ri], [x0, ro - b], [x0 + b, ro], [x1 - b, ro], [x1, ro - b], [x1, ri], [x0, ri]], seg);
const rod = (x0, x1, r, b = 0.0015, seg = 48) => lathe([[x0, 0], [x0, r - b], [x0 + b, r], [x1 - b, r], [x1, r - b], [x1, 0]], seg);
function rbox(w, h, d, r = 0.006) { // box with bevelled edges
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2 + 0); s.lineTo(x, -h / 2); s.absarc(x, -y, r, -Math.PI / 2, 0); s.lineTo(w / 2, y); s.absarc(x, y, r, 0, Math.PI / 2);
  s.lineTo(-x, h / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -y); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
  const b = Math.min(r * 0.5, d * 0.2), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 });
  g.translate(0, 0, -d / 2 + b); return crease(g);
}
const at = (g, x = 0, y = 0, z = 0) => (g.translate(x, y, z), g);
const merge = gs => mergeGeometries(gs.map(g => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k); return h; }));
const hex = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 6); g.rotateZ(Math.PI / 2); return crease(g); };
function bolts(x, R, n, r = 0.0065, h = 0.007, phase = 0) {
  const gs = [];
  for (let i = 0; i < n; i++) { const a = phase + i / n * Math.PI * 2; gs.push(at(hex(r, h), x, Math.sin(a) * R, Math.cos(a) * R), at(ring(x - h * .6, x - h * .35, 0, r * 1.45, .0004, 20), 0, Math.sin(a) * R, Math.cos(a) * R)); }
  return merge(gs);
}
function sweep(P, rad, seg = 40) { // tube with changing radius along points P
  const n = P.length, pos = [], uv = [], idx = [], N = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    const t = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), b = t.clone().cross(N).normalize();
    for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a) * rad[i], s = Math.sin(a) * rad[i];
      pos.push(P[i].x + N.x * c + b.x * s, P[i].y + N.y * c + b.y * s, P[i].z + N.z * c + b.z * s); uv.push(i / n * 4, j / seg); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- surface maps, painted once from layered noise ---------- */
function noiseMaps(kind, size = 512, seed = 7) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const oct = (f) => { const g = Array.from({ length: f * f }, rnd); return (x, y) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, q = (a, b) => g[((b % f + f) % f) * f + (a % f + f) % f], k = t => t * t * (3 - 2 * t); const a = k(u), b = k(v); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const O = kind === 'brushed' ? [oct(4), oct(256)] : [oct(5), oct(18), oct(64), oct(190)];
  const H = new Float32Array(size * size), R = new Uint8Array(size * size * 4), Nn = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size; let h, r;
    if (kind === 'brushed') { h = O[1](u * .02, v) * .5; r = .6 + .25 * O[0](u, v) + .15 * O[1](u * .05, v); }
    else { const a = O[0](u, v), b = O[1](u, v), c = O[2](u, v), d = O[3](u, v); h = kind === 'cast' ? c * .5 + d * .75 : b * .15 + c * .2 + d * .1; r = .62 + .28 * a + .16 * b - .06 * d; }
    const i = y * size + x; H[i] = h; const g = Math.max(0, Math.min(255, r * 255)); R.set([255, g, 255, 255], i * 4);
  }
  const k = kind === 'cast' ? 3.2 : 1.1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const q = (a, b) => H[((y + b + size) % size) * size + (x + a + size) % size], dx = (q(-1, 0) - q(1, 0)) * k, dy = (q(0, -1) - q(0, 1)) * k, l = Math.hypot(dx, dy, 1); Nn.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], (y * size + x) * 4); }
  const T = d => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return { rough: T(R), normal: T(Nn) };
}
/** World-space (triplanar) mapping, so no part shows a stretched or repeating texture. */
function triplanar(m, scale) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position; vOn=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp; varying vec3 vOn; vec3 tw(){vec3 w=pow(abs(normalize(vOn)),vec3(4.));return w/(w.x+w.y+w.z);} vec4 tri(sampler2D t){vec3 p=vOp*' + scale.toFixed(1) + ',w=tw();return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * tri(roughnessMap).g;')
      .replace('#include <normal_fragment_maps>', 'vec3 nT=tri(normalMap).xyz*2.-1.; normal=normalize(normal+(nT.x*normalize(dFdx(vViewPosition)+1e-6)+nT.y*normalize(dFdy(vViewPosition)+1e-6))*normalScale.x);');
  };
  m.customProgramCacheKey = () => 'tri' + scale; return m;
}

export function buildMachine({ paint = '#5f7a5c', pumpPaint = '#5f7a5c' } = {}) {
  const cast = noiseMaps('cast'), pnt = noiseMaps('paint', 512, 11), br = noiseMaps('brushed', 512, 5);
  const M = (o, maps, sc, n) => triplanar(new THREE.MeshPhysicalMaterial({ ...o, roughnessMap: maps.rough, normalMap: maps.normal, normalScale: new THREE.Vector2(n, n) }), sc);
  const mat = {
    paint: M({ color: paint, roughness: .62, metalness: 0, clearcoat: .35, clearcoatRoughness: .38 }, pnt, 7, .16),
    pump: M({ color: pumpPaint, roughness: .7, metalness: 0, clearcoat: .28, clearcoatRoughness: .45 }, cast, 6, .34),
    dark: M({ color: '#23282a', roughness: .62, metalness: .1 }, pnt, 7, .2),
    steel: M({ color: '#c3c7c9', roughness: .36, metalness: 1 }, br, 9, .08),
    race: new THREE.MeshPhysicalMaterial({ color: '#dfe3e6', roughness: .13, metalness: 1 }),
    bolt: M({ color: '#9aa0a3', roughness: .42, metalness: 1 }, pnt, 20, .1),
    iron: M({ color: '#6d7073', roughness: .6, metalness: .85 }, cast, 8, .3),
    copper: M({ color: '#c4733a', roughness: .38, metalness: .9 }, br, 14, .5),
    bronze: M({ color: '#b98a4a', roughness: .45, metalness: 1 }, cast, 9, .22),
    guard: new THREE.MeshPhysicalMaterial({ color: '#f0b400', roughness: .42, clearcoat: .5, side: THREE.DoubleSide }),
    rubber: new THREE.MeshPhysicalMaterial({ color: '#b3261e', roughness: .7 }),
    pipe: M({ color: '#8d9699', roughness: .55, metalness: .25 }, pnt, 6, .15),
    sensor: new THREE.MeshPhysicalMaterial({ color: '#f4f5f3', roughness: .35, clearcoat: .6 }),
    cable: new THREE.MeshPhysicalMaterial({ color: '#15181a', roughness: .55 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transmission: 0, transparent: true, opacity: .25 }),
  };
  const root = new THREE.Group(), parts = {};
  /** ex = direction moved in the exploded view; shell = goes see-through in X-ray; temp source handled by the scene. */
  const part = (id, { shell = false, ex = [0, 0, 0], spin = false, on = 'root' } = {}, meshes) => {
    const g = new THREE.Group(); g.name = id;
    for (const [geo, m] of meshes) { const o = new THREE.Mesh(geo, mat[m]); o.castShadow = o.receiveShadow = true; o.userData = { part: id, base: mat[m], shell }; g.add(o); }
    const holder = new THREE.Group(); holder.position.y = on === 'floor' ? 0 : SH; holder.add(g); root.add(holder);
    parts[id] = { id, group: g, holder, home: holder.position.clone(), ex: new THREE.Vector3(...ex), shell, spin }; return parts[id];
  };

  /* base frame */
  const rail = z => merge([at(rbox(1.16, .012, .075, .003), .0, .086, z), at(rbox(1.16, .012, .075, .003), 0, .008, z), at(rbox(1.16, .072, .010, .002), 0, .047, z * .93)]);
  part('base', { on: 'floor', ex: [0, -.0, 0] }, [
    [merge([rail(.15), rail(-.15), ...[-.53, -.06, .3, .53].map(x => at(rbox(.012, .07, .27, .002), x, .047, 0)), at(rbox(.36, .02, .30, .004), -.31, .1, 0), at(rbox(.30, .02, .24, .004), .29, .1, 0)]), 'dark'],
    [merge([[-.5, .165], [-.5, -.165], [.5, .165], [.5, -.165]].map(([x, z]) => { const g = new THREE.CylinderGeometry(.011, .011, .03, 6); return at(crease(g), x, .102, z); })), 'bolt'],
  ]);

  /* motor */
  const fins = []; const mx0 = -.47, mx1 = -.15, r0 = .118;
  for (let i = 0; i < 52; i++) { const a = i / 52 * Math.PI * 2, up = Math.sin(a), s = Math.cos(a); if (up > .93 || (up < -.62 && Math.abs(s) > .35 && Math.abs(s) < .74)) continue; const g = rbox(mx1 - mx0 - .012, .026, .0042, .0016); g.translate((mx0 + mx1) / 2, r0 + .011, 0); g.rotateX(a - Math.PI / 2); g.rotateX(0); fins.push(g); }
  const foot = (x, z) => merge([at(rbox(.075, .016, .07, .004), x, -.152, z), at(rbox(.05, .07, .016, .004), x, -.118, z * .78)]);
  part('frame', { shell: true, ex: [0, .30, 0] }, [
    [merge([ring(mx0, mx1, r0 - .010, r0, .003, 96), ...fins, foot(-.40, .115), foot(-.40, -.115), foot(-.22, .115), foot(-.22, -.115)]), 'paint'],
    [merge([[-.40, .13], [-.40, -.13], [-.22, .13], [-.22, -.13]].map(([x, z]) => at(crease(new THREE.CylinderGeometry(.009, .009, .012, 6)), x, -.139, z))), 'bolt'],
  ]);
  part('tbox', { shell: true, ex: [0, .46, 0] }, [
    [merge([at(rbox(.12, .055, .11, .008), -.31, .165, 0), at(rbox(.13, .012, .12, .006), -.31, .198, 0)]), 'paint'],
    [merge([[-.36, .05], [-.36, -.05], [-.26, .05], [-.26, -.05]].map(([x, z]) => at(crease(new THREE.CylinderGeometry(.0045, .0045, .006, 6)), x, .206, z))), 'bolt'],
    [merge([(() => { const g = new THREE.CylinderGeometry(.013, .015, .03, 6); g.rotateX(Math.PI / 2); return at(crease(g), -.31, .165, .068); })(), new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.31, .165, .08], [-.31, .15, .13], [-.33, .02, .19], [-.37, -.15, .2], [-.46, -.258, .23], [-.66, -.262, .28]].map(p => new THREE.Vector3(...p))), 60, .0085, 12)]), 'cable'],
  ]);
  part('eyebolt', { shell: true, ex: [0, .46, 0] }, [[merge([at(new THREE.TorusGeometry(.017, .0045, 12, 32), -.2, .155, 0), at(new THREE.CylinderGeometry(.008, .010, .012, 20), -.2, .133, 0)]), 'bolt']]);
  const shield = (x, dir) => lathe([[x, .036], [x + dir * .004, .060], [x + dir * .016, .066], [x + dir * .020, .108], [x + dir * .012, .123], [x - dir * .014, .127], [x - dir * .014, .110], [x - dir * .004, .104], [x - dir * .004, .036], [x, .036]].slice(dir < 0 ? 0 : 0), 96);
  part('shieldDE', { shell: true, ex: [.10, .30, 0] }, [[shield(-.142, 1), 'paint'], [bolts(-.121, .112, 4, .006, .007, Math.PI / 4), 'bolt']]);
  part('shieldNDE', { shell: true, ex: [-.16, 0, 0] }, [[shield(-.478, -1), 'paint']]);
  const slots = []; for (let k = 0; k < 4; k++) slots.push(at(new THREE.TorusGeometry(.03 + k * .021, .0028, 8, 64).rotateY(Math.PI / 2), -.602, 0, 0)); for (let i = 0; i < 12; i++) { const g = rbox(.004, .085, .004, .001); g.translate(-.602, .058, 0); g.rotateX(i / 12 * Math.PI * 2); slots.push(g); }
  part('cowl', { shell: true, ex: [-.42, 0, 0] }, [[merge([lathe([[-.478, .128], [-.585, .128], [-.602, .114], [-.602, .110], [-.584, .1245], [-.478, .1245], [-.478, .128]], 96), ...slots]), 'dark']]);
  const blades = [ring(-.555, -.515, .013, .036, .002, 40)]; for (let i = 0; i < 9; i++) { const g = rbox(.042, .078, .004, .001); g.translate(-.535, .072, 0); g.rotateX(i / 9 * Math.PI * 2); blades.push(g); }
  part('fan', { ex: [-.29, 0, 0], spin: true }, [[merge(blades), 'dark']]);
  const lam = []; for (let i = 0; i < 24; i++) lam.push(ring(-.40 + i * .0077, -.40 + i * .0077 + .0066, .070, .1068, .0004, 72));
  part('stator', { ex: [0, 0, -.0] }, [[merge(lam), 'iron'], [merge([-.418, -.202].flatMap(x => [0, 1, 2].map(k => { const g = new THREE.TorusGeometry(.088 - (k % 2) * .004, .0115, 14, 96); g.rotateY(Math.PI / 2); return at(g, x + (x < -.3 ? -k : k) * .009, 0, 0); })).concat(...[-.434, -.186].map(x => Array.from({ length: 36 }, (_, i) => { const g = new THREE.TorusGeometry(.0125, .0024, 6, 14); g.translate(0, .088, 0); g.rotateX(i / 36 * Math.PI * 2); return at(g, x, 0, 0); })))), 'copper']]);
  const bars = []; for (let i = 0; i < 28; i++) { const g = rbox(.19, .006, .0045, .001); g.translate(-.308, .0665, 0); g.rotateX(i / 28 * Math.PI * 2); bars.push(g); }
  part('rotor', { spin: true, ex: [0, 0, 0] }, [
    [merge([rod(-.40, -.216, .066, .001, 72)]), 'iron'], [merge([...bars, ring(-.414, -.40, .036, .068, .002), ring(-.216, -.202, .036, .068, .002)]), 'steel'],
    [merge([lathe([[-.555, 0], [-.555, .0125], [-.495, .0125], [-.495, .020], [-.455, .020], [-.455, .026], [-.165, .026], [-.165, .0225], [-.075, .0225], [-.075, .019], [-.018, .019], [-.016, .017], [-.016, 0]], 64), at(rbox(.045, .006, .007, .001), -.045, .020, 0)]), 'steel'],
  ]);
  const bearing = (x, rb, ri, ro, w, n, bd) => {
    const p = (ri + ro) / 2, g = bd * .42, inner = [[x - w / 2, ri], [x - w / 2, p - bd * .30], [x - g, p - bd * .30]], outer = [[x - w / 2, ro], [x - w / 2, p + bd * .30], [x - g, p + bd * .30]];
    for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; inner.push([x - g * Math.cos(a), p - bd * .30 - bd * .19 * Math.sin(a)]); outer.push([x - g * Math.cos(a), p + bd * .30 + bd * .19 * Math.sin(a)]); }
    inner.push([x + w / 2, p - bd * .30], [x + w / 2, ri], [x - w / 2, ri]); outer.push([x + w / 2, p + bd * .30], [x + w / 2, ro], [x - w / 2, ro]);
    const balls = [], cage = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = new THREE.SphereGeometry(bd / 2, 28, 20); balls.push(at(b, x, Math.sin(a) * p, Math.cos(a) * p)); const t = new THREE.TorusGeometry(bd * .56, bd * .055, 8, 28); t.translate(0, 0, 0); t.rotateY(Math.PI / 2 * 0); t.rotateX(Math.PI / 2 - a + Math.PI / 2); cage.push(at(t, x, Math.sin(a) * p, Math.cos(a) * p)); }
    return { inner: lathe(inner, 96), outer: lathe(outer, 96), balls: merge(balls), cage: merge(cage) };
  };
  const addBearing = (id, ex, ...a) => { const b = bearing(...a); part(id + 'Outer', { ex }, [[b.outer, 'race']]); part(id + 'Balls', { ex, spin: .4 }, [[b.balls, 'race'], [b.cage, 'bronze']]); part(id + 'Inner', { ex, spin: true }, [[b.inner, 'race']]); };
  addBearing('brgNDE', [-.08, 0, 0], -.478, 0, .020, .042, .017, 8, .0112);
  addBearing('brgDE', [.055, 0, 0], -.146, 0, .0225, .050, .021, 8, .0140);

  /* coupling + guard */
  const jaw = (x, d) => merge([ring(x - .017, x + .017, .018, .036, .002, 64), ...[0, 1, 2].map(i => { const g = rbox(.017, .017, .018, .002); g.translate(x + d * .022, .026, 0); g.rotateX(i / 3 * Math.PI * 2 + (d < 0 ? Math.PI / 3 : 0)); return g; })]);
  part('coupling', { spin: true, ex: [.10, 0, 0] }, [[merge([jaw(-.036, 1), jaw(.020, -1)]), 'steel'], [merge(Array.from({ length: 6 }, (_, i) => { const g = rbox(.013, .018, .007, .002); g.translate(-.008, .026, 0); g.rotateX(i / 6 * Math.PI * 2 + Math.PI / 6); return g; })), 'rubber']]);
  { const gs = [], R = .068, x0 = -.095, x1 = .075, seg = 26; for (let k = 0; k <= 12; k++) { const x = x0 + (x1 - x0) * k / 12, pts = []; for (let i = 0; i <= seg; i++) { const a = Math.PI * i / seg; pts.push(new THREE.Vector3(x, Math.sin(a) * R, Math.cos(a) * R)); } pts.unshift(new THREE.Vector3(x, -.15, R)); pts.push(new THREE.Vector3(x, -.15, -R)); gs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), 60, k % 12 ? .0014 : .0036, 6)); }
    for (let i = 0; i <= 22; i++) { const a = Math.PI * i / 22, g = new THREE.CylinderGeometry(.0014, .0014, x1 - x0, 6); g.rotateZ(Math.PI / 2); gs.push(at(g, (x0 + x1) / 2, Math.sin(a) * R, Math.cos(a) * R)); } for (const s of [1, -1]) for (let k = 1; k < 9; k++) { const g = new THREE.CylinderGeometry(.0014, .0014, x1 - x0, 6); g.rotateZ(Math.PI / 2); gs.push(at(g, (x0 + x1) / 2, -.15 * k / 9, s * R)); }
    part('guard', { shell: true, ex: [0, .36, 0] }, [[merge(gs), 'guard']]); }

  /* pump bearing housing */
  part('housing', { shell: true, ex: [.12, .34, 0] }, [
    [merge([lathe([[.105, .030], [.105, .056], [.112, .060], [.140, .060], [.148, .054], [.232, .054], [.240, .060], [.268, .060], [.274, .074], [.300, .100], [.312, .102], [.312, .040], [.268, .036], [.268, .047], [.105, .047], [.105, .030]], 96), at(rbox(.05, .10, .10, .008), .19, -.098, 0), at(rbox(.09, .016, .17, .005), .19, -.152, 0), at(new THREE.CylinderGeometry(.012, .014, .02, 24), .172, .06, 0)]), 'pump'],
    [merge([bolts(.104, .0525, 6, .004, .005), at(crease(new THREE.CylinderGeometry(.010, .010, .012, 6)), .172, .075, 0), ...[.07, -.07].map(z => at(crease(new THREE.CylinderGeometry(.008, .008, .012, 6)), .19, -.139, z))]), 'bolt'],
  ]);
  part('pumpShaft', { spin: true, ex: [.20, 0, 0] }, [[merge([lathe([[.003, 0], [.003, .018], [.10, .018], [.10, .021], [.122, .021], [.13, .0245], [.24, .0245], [.25, .021], [.30, .021], [.305, .018], [.44, .018], [.445, .014], [.455, .014], [.455, 0]], 64)]), 'steel']]);
  addBearing('brgA', [.14, 0, 0], .127, 0, .0205, .047, .021, 9, .0132);
  addBearing('brgB', [.26, 0, 0], .250, 0, .0205, .047, .021, 9, .0132);
  part('seal', { ex: [.34, 0, 0], spin: true }, [[merge([ring(.318, .330, .018, .033, .001), ring(.346, .352, .018, .030, .001)]), 'race'], [new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(t) { const a = t * Math.PI * 10; return new THREE.Vector3(.330 + t * .016, Math.sin(a) * .026, Math.cos(a) * .026); } })(), 160, .0016, 8), 'copper']]);

  /* impeller */
  const imp = [lathe([[.392, .018], [.392, .035], [.398, .100], [.402, .100], [.404, .035], [.440, .024], [.440, .018], [.392, .018]], 96), lathe([[.452, .046], [.452, .050], [.432, .058], [.426, .100], [.422, .100], [.428, .056], [.446, .046], [.452, .046]], 96)];
  for (let k = 0; k < 6; k++) { const s = new THREE.Shape(), A = [], B = []; for (let i = 0; i <= 18; i++) { const t = i / 18, r = .034 + .065 * t, a = k * Math.PI / 3 - t * 1.25, w = .0022 * (1 - .4 * t); A.push([r * Math.cos(a - w / r), r * Math.sin(a - w / r)]); B.unshift([r * Math.cos(a + w / r), r * Math.sin(a + w / r)]); } [...A, ...B].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: .024, bevelEnabled: false }); g.rotateY(Math.PI / 2); imp.push(at(crease(g), .402, 0, 0)); }
  part('impeller', { spin: true, ex: [.46, 0, 0] }, [[merge(imp), 'bronze']]);

  /* volute casing, suction and discharge */
  const P = [], Rr = []; const N = 110; for (let i = 0; i <= N; i++) { const t = i / N, a = -Math.PI * 2 * .97 * (1 - t), r = .017 + .024 * t, R = .103 + r * .82; P.push(new THREE.Vector3(.412, R * Math.sin(a), R * Math.cos(a))); Rr.push(r); }
  const zD = P[N].z; for (let i = 1; i <= 24; i++) { const t = i / 24; P.push(new THREE.Vector3(.412, .19 * t, zD)); Rr.push(.041 - .007 * t); }
  const fl = (R, x, w = .016) => ring(x, x + w, .030, R, .002, 72);
  const up = g => { g.rotateZ(Math.PI / 2); return g; };
  part('casing', { shell: true, ex: [.80, 0, 0] }, [
    [merge([sweep(P, Rr, 40), lathe([[.366, .092], [.366, .118], [.372, .124], [.384, .124], [.440, .118], [.452, .100], [.470, .058], [.500, .046], [.545, .044], [.545, .034], [.500, .036], [.456, .044], [.444, .092], [.366, .092]], 96), fl(.075, .545), at(up(fl(.068, 0)), .412, .185, zD), at(rbox(.05, .075, .06, .006), .412, -.13, .035), at(rbox(.07, .016, .15, .005), .412, -.156, .0)]), 'pump'],
  ]);
  part('cover', { shell: true, ex: [.38, .0, 0] }, [[lathe([[.312, .040], [.312, .122], [.318, .126], [.364, .126], [.366, .122], [.366, .040], [.356, .036], [.32, .036], [.312, .040]], 96), 'pump'], [bolts(.309, .1125, 8, .006, .008, Math.PI / 8), 'bolt']]);
  part('pipes', { shell: true, ex: [1.02, 0, 0] }, [
    [merge([at(fl(.075, 0), .5625, 0, 0), ring(.578, .80, .030, .036, .001, 64), at(fl(.075, 0), .80, 0, 0)]), 'pipe'],
    [merge([bolts(.542, .058, 8, .0062, .008), bolts(.584, .058, 8, .0062, .008), bolts(.798, .058, 8, .0062, .008)]), 'bolt'],
  ]);
  part('riser', { shell: true, ex: [.80, .22, 0] }, [
    [merge([at(up(fl(.068, 0)), .412, .2025, zD), at(up(ring(.218, .55, .029, .035, .001, 64)), .412, 0, zD), at(up(fl(.068, 0)), .412, .55, zD)]), 'pipe'],
    [merge([.184, .224, .546].map(y => { const g = up(bolts(0, .052, 8, .0058, .008)); return at(g, .412, y, zD); })), 'bolt'],
    [(() => { const g = new THREE.CylinderGeometry(.034, .034, .02, 48); g.rotateX(Math.PI / 2); return at(merge([crease(g), at(new THREE.CylinderGeometry(.006, .006, .05, 16).rotateX(Math.PI / 2), 0, 0, -.03)]), .412, .37, zD + .085); })(), 'steel'],
    [(() => { const g = new THREE.CircleGeometry(.030, 48); return at(g, .412, .37, zD + .0956); })(), 'sensor'],
  ]);

  /* sensors */
  const sens = (x, y) => merge([at(crease(new THREE.CylinderGeometry(.0125, .0125, .028, 32)), x, y + .014, 0), at(crease(new THREE.CylinderGeometry(.009, .0125, .006, 32)), x, y + .031, 0)]);
  const wire = p => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), 70, .0032, 8);
  part('sensor', { ex: [.12, .46, 0] }, [[sens(.127, .058), 'sensor'], [wire([[.127, .09, 0], [.127, .13, .0], [.10, .15, .05], [.05, .05, .13], [.03, -.12, .16], [.03, -.262, .24], [-.1, -.266, .30]]), 'cable']]);
  part('sensor2', { ex: [.10, .46, 0] }, [[sens(-.128, .121), 'sensor'], [wire([[-.128, .153, 0], [-.128, .19, 0], [-.10, .19, .07], [-.08, .03, .16], [-.07, -.15, .18], [-.09, -.264, .28], [-.2, -.267, .33]]), 'cable']]);

  return { root, parts, mat, shaftHeight: SH };
}
