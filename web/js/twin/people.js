// The people in the hall. Bodies come from MakeHuman's CC0 mesh; clothes, paint, poses and tools are made here.
// Every bone rests with no rotation, so a pose is just "point this bone that way", and hands and feet reach real targets.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0);
const cache = new Map();
export const loadBody = (name, base = '') => cache.get(name) || cache.set(name, fetch(`${base}people/${name}.bin`).then(r => r.arrayBuffer()).then(b => {
  const n = new DataView(b).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const q = new Uint16Array(b, o, m.n * 3), P = new Float32Array(m.n * 3); for (let i = 0; i < q.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]); o += m.n * 6; o += (4 - o % 4) % 4;
  const na = new Int8Array(b, o, m.n * 4), N = new Int8Array(m.n * 3), id = new Uint8Array(m.n); for (let i = 0; i < m.n; i++) { N.set([na[i * 4], na[i * 4 + 1], na[i * 4 + 2]], i * 3); id[i] = na[i * 4 + 3]; } o += m.n * 4;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('pid', new THREE.BufferAttribute(id, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += m.n * 4)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += m.n * 4)), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o, o + m.t * 6)), 1)); g.boundingSphere = new THREE.Sphere(V(0, .9, 0), 1.6); return { g, m };
})).get(name);

/** Skin, cloth folds, seams, buttons, reflective tape: painted per pixel from where that point sits on the body at rest. */
function outfit(m, o) {
  const c = k => ({ value: new THREE.Color(k) }), U = { cSkin: c(o.skin), cHair: c(o.hair || '#15110e'), cShirt: c(o.shirt), cLeg: c(o.trousers), cVest: c(o.vest || '#e8590c'), cHat: c(o.hat || '#f2b705'), kV: { value: new THREE.Vector4(o.vest ? 1 : 0, o.hat ? 1 : 0, o.beard ?? .5, o.moustache ? 1 : 0) }, mo: { value: V(...m.mouth) }, ey: { value: V(...m.eye) }, hs: { value: new THREE.Vector4(m.waist, m.hip, m.neck, m.ankle) }, ax: { value: m.arm }, fd: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pid;varying float vP;varying vec3 vR,vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pid;vR=position;vRn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vP;varying vec3 vR,vRn;uniform vec3 cSkin,cHair,cShirt,cLeg,cVest,cHat,mo,ey;uniform vec4 kV,hs;uniform float ax,fd;float ro=.85;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ln(float a,float w){return 1.-smoothstep(w*.5,w,abs(a));}
float fold(vec3 p){float a=abs(p.x);vec3 q=p*vec3(9.,19.,9.)+vec3(a*6.,a*9.,0.);return n3(q)*.6+n3(q*2.1+3.)*.3+n3(p*70.)*.05;}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(fd<.995&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>fd)discard;\nif((vP>4.5&&vP<5.5&&kV.x<.5)||(vP>5.5&&vP<6.5&&kV.y<.5))discard;\n{float s=abs(vR.x),y=vR.y,f=step(0.,vR.z);if(vP>1.5&&vP<2.5){float hem=hs.y+.004-.03*(1.-smoothstep(.0,.14,s));if(s<ax*1.12&&y<hem)discard;float cl=hs.z+.028-.07*f*(1.-smoothstep(.0,.055,s));if(s<.13&&y>cl)discard;}if(vP>4.5&&vP<5.5){if(y<hs.y+.045||s>ax*(.80+.12*smoothstep(hs.z-.10,hs.z-.30,y)))discard;float nk=hs.z-.012-f*.20*max(0.,1.-s/.085);if(s<.11&&y>nk)discard;}}')
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 p=vR,c;float s=abs(p.x);
if(vP<.5){c=cSkin*(.9+.2*n3(p*26.));float fr=smoothstep(.0,.03,p.z-ey.z+.055);vec2 m=vec2(s/.027,(p.y-mo.y+.0135)/.0095);float lip=(1.-smoothstep(.6,1.1,dot(m,m)))*step(mo.z-.01,p.z);c=mix(c,cSkin*vec3(.78,.46,.42),lip*.8);
float br=ln(p.y-ey.y-.0205-.004*(1.-smoothstep(.0,.03,abs(s-.034))),.0052)*smoothstep(.011,.016,s)*(1.-smoothstep(.05,.057,s))*fr;c=mix(c,cHair*1.2,br*.85);
c*=1.-.25*(1.-smoothstep(.012,.022,length(vec2(s-ey.x,(p.y-ey.y)*1.25))))*fr;
float face=step(mo.y-.075,p.y)*step(ey.z-.10,p.z);float be=face*smoothstep(ey.y-.035,mo.y+.0,p.y*-1.+ey.y*0.+0.)*0.;float bd=face*(1.-smoothstep(mo.y-.004,mo.y+.03,p.y+.35*max(0.,.05-s)))*(1.-lip);c=mix(c,cHair*1.5+cSkin*.12,bd*kV.z*.42);
float mu=(1.-smoothstep(.5,1.,dot(vec2(s/.031,(p.y-mo.y-.0025+s*.18)/.0068),vec2(s/.031,(p.y-mo.y-.0025+s*.18)/.0068))))*step(mo.z-.012,p.z);c=mix(c,cHair*1.3,mu*kV.w*.92);
float ha=smoothstep(.0,.012,max(p.y-ey.y-.062-.012*sin(s*60.),(ey.z-.088-p.z)*1.2+min(0.,p.y-mo.y+.005)*2.));ha*=step(hs.z+.02,p.y);c=mix(c,cHair*(.7+.6*n3(p*vec3(160.,60.,160.))),ha);ro=mix(.58,.72,ha);}
else if(vP<1.5){vec2 e=vec2(s-ey.x,p.y-ey.y);float d=length(e);c=mix(vec3(.62,.58,.54),vec3(.05,.022,.01),1.-smoothstep(.0055,.0066,d));c*=1.-.5*smoothstep(.002,.009,e.y);ro=.12;}
else if(vP<2.5){c=cShirt;float f=fold(p);c*=.72+.42*f;float fr=step(.0,vRn.z);c*=1.-.35*ln(p.x,.0022)*fr*step(hs.x-.2,p.y);float bt=1.-smoothstep(.0038,.0052,length(vec2(p.x-.012,fract(p.y*11.)/11.-.045)));c=mix(c,cShirt*.35,bt*fr*step(p.y,hs.z));
vec2 k=abs(vec2(s-.075,p.y-(hs.x+.30)))-vec2(.047,.055);float pk=ln(max(k.x,k.y),.0025)*step(.15,vRn.z);c*=1.-.4*pk;c*=1.-.35*smoothstep(hs.z-.015,hs.z+.01,p.y)*step(s,.12);}
else if(vP<3.5){c=cLeg;c*=.68+.48*fold(p*vec3(1.,.8,1.)+2.);c*=1.-.3*ln(vRn.z,.05)*step(hs.y*.1,s);float w=ln(p.y-hs.x-.03,.03);c=mix(c,vec3(.035,.022,.015),w);c*=1.-.4*smoothstep(hs.w+.16,hs.w+.02,p.y)*n3(p*30.);}
else if(vP<4.5){c=vec3(.045,.036,.03)*(.7+.7*n3(p*40.));c=mix(c,vec3(.012),1.-smoothstep(.022,.026,p.y));ro=.55;}
else if(vP<5.5){c=cVest*(.82+.3*fold(p));float y=p.y-hs.x;float t=max(ln(y-.035,.028),ln(y-.165,.028));t=max(t,ln(s-.105,.024)*step(.165,y));float ed=max(ln(y-.035,.040),ln(y-.165,.040));ed=max(ed,ln(s-.105,.036)*step(.165,y));c=mix(c,vec3(.78,.86,.12),ed);c=mix(c,vec3(.74,.77,.78),t);ro=mix(.8,.32,t);c*=1.-.6*ln(p.x,.003)*step(0.,vRn.z);}
else if(vP<6.5){c=cHat*(.96+.06*n3(p*20.));ro=.32;}
else{c=cHair*(.7+.6*n3(p*vec3(170.,50.,170.)));ro=.6;}
diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;')
      .replace('#include <normal_fragment_maps>', `if((vP>1.5&&vP<3.5)||(vP>4.5&&vP<5.5)){float f=fold(vR+(vP<2.5?0.:2.))*.010;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(f)*r1+dFdy(f)*r2);vec3 nn=normalize(abs(dt)*normal-gr);normal=normalize(mix(normal,nn,.85));}`); };
  mat.customProgramCacheKey = () => 'person'; mat.userData.fd = U.fd; return mat;
}

const ID = Q(), t1 = V(), t2 = V(), t3 = V(), q1 = Q(), q2 = Q(), eul = new THREE.Euler();
export class Person {
  constructor({ g, m }, look) {
    this.m = m; this.b = Object.fromEntries(m.bones.map((n, i) => [n, i])); const J = this.J = m.joints.map(j => V(...j)); this.bones = m.bones.map((n, i) => { const b = new THREE.Bone(); b.name = n; const p = m.parent[i]; b.position.copy(J[i]); if (p >= 0) b.position.sub(J[p]); return b; }); m.parent.forEach((p, i) => { if (p >= 0) this.bones[p].add(this.bones[i]); });
    const s = this.mesh = new THREE.SkinnedMesh(g, outfit(m, look)); s.add(this.bones[0]); s.bind(new THREE.Skeleton(this.bones)); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; this.root = new THREE.Group(); this.root.add(s); this.root.scale.setScalar(look.size || 1); this.off = look.off || 0; this.wq = m.bones.map(Q); this.wp = J.map(j => j.clone()); this.hip = J[0].clone(); this.len = k => this.J[this.b[k + 'x']];
  }
  rot(n, x = 0, y = 0, z = 0) { this.bones[this.b[n]].quaternion.setFromEuler(eul.set(x, y, z, 'YXZ')); }
  /** Work out where bones 0..i are, in the person's own space. */
  solve() { const B = this.bones, P = this.m.parent; for (let i = 0; i < B.length; i++) { const p = P[i]; if (p < 0) { this.wq[i].copy(B[i].quaternion); this.wp[i].copy(B[i].position); } else { this.wq[i].copy(this.wq[p]).multiply(B[i].quaternion); this.wp[i].copy(B[i].position).applyQuaternion(this.wq[p]).add(this.wp[p]); } } }
  aim(i, child, dir) { const rest = t1.copy(this.J[child]).sub(this.J[i]).normalize(); q1.setFromUnitVectors(rest, dir); this.wq[i].copy(q1); const p = this.m.parent[i]; this.bones[i].quaternion.copy(q2.copy(this.wq[p]).invert()).multiply(q1); }
  /** Two-bone reach: a → b → c lands on the target, the middle joint bends toward pole. */
  reach(a, b, c, target, pole) { const i = this.b[a], j = this.b[b], k = this.b[c], A = this.wp[i], l1 = this.J[j].distanceTo(this.J[i]), l2 = this.J[k].distanceTo(this.J[j]), d = t2.copy(target).sub(A), L = Math.min(d.length(), (l1 + l2) * .998); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), mid = A.clone().addScaledVector(d, x).addScaledVector(n, h), end = A.clone().addScaledVector(d, L); this.aim(i, j, mid.clone().sub(A).normalize()); this.wp[j].copy(mid); this.aim(j, k, end.clone().sub(mid).normalize()); this.wp[k].copy(end); this.bones[k].quaternion.copy(ID); this.wq[k].copy(this.wq[j]); }
  hand(s, target, pole) { this.reach('uarm' + s, 'farm' + s, 'hand' + s, target, pole || V(s === 'L' ? .5 : -.5, -.8, -.35)); }
  /** Point the fist (wrist to knuckles) along dir. */
  wrist(s, dir) { const k = this.b['hand' + s], p = this.b['farm' + s], rest = t1.copy(this.J[k]).sub(this.J[p]).normalize(); q1.setFromUnitVectors(rest, t3.copy(dir).normalize()); this.bones[k].quaternion.copy(q2.copy(this.wq[p]).invert()).multiply(q1); this.wq[k].copy(q1); }
  foot(s, x, y, z, pitch = 0) { const f = this.b['foot' + s]; this.reach('thigh' + s, 'shin' + s, 'foot' + s, V(x, this.J[f].y + y, z), V(s === 'L' ? .12 : -.12, 0, 1)); const p = this.b['shin' + s]; q1.setFromEuler(eul.set(pitch, s === 'L' ? .14 : -.14, 0)); this.bones[f].quaternion.copy(q2.copy(this.wq[p]).invert()).multiply(q1); }
  head(target, k = 1) { const h = this.b.head, p = this.b.neck; t1.copy(target).sub(this.wp[h]); const yaw = THREE.MathUtils.clamp(Math.atan2(t1.x, t1.z), -1.1, 1.1) * k, pit = THREE.MathUtils.clamp(-Math.atan2(t1.y - .05, Math.hypot(t1.x, t1.z)), -.5, .75) * k; q1.setFromEuler(eul.set(pit * .5, yaw * .45, 0, 'YXZ')); this.wq[p].copy(q1); this.bones[p].quaternion.copy(q2.copy(this.wq[this.b.chest]).invert()).multiply(q1); q1.setFromEuler(eul.set(pit, yaw, 0, 'YXZ')); this.bones[h].quaternion.copy(q2.copy(this.wq[p]).invert()).multiply(q1); this.wq[h].copy(q1); }
  /** Body lean and weight, before arms and head are placed. */
  body(t, { lean = 0, turn = 0, side = 0, drop = 0, fwd = 0 } = {}) { const br = Math.sin(t * 1.5362 + this.off) * .012, sh = Math.sin(t * .7681 + this.off); this.bones[0].position.set(this.J[0].x + side + sh * .012, this.J[0].y - drop - Math.abs(sh) * .003, this.J[0].z + fwd); this.rot('hips', lean * .35, turn * .2, sh * .012); this.rot('spine', lean * .4, turn * .4, -sh * .01); this.rot('chest', lean * .3 + br, turn * .4, -sh * .008); for (const n of ['clavL', 'clavR']) this.rot(n, 0, 0, br * (n === 'clavL' ? 1 : -1)); this.rot('neck'); this.rot('head'); this.solve(); }
  legs(w = .11, z = 0) { this.foot('L', w, 0, z + .03); this.foot('R', -w, 0, z - .02); }
  hang(t) { for (const s of 'LR') { const k = s === 'L' ? 1 : -1; this.hand(s, V(k * (.27 + .01 * Math.sin(t * .7681 + k)), this.m.hip - .06, .07), V(k * .4, 0, -1)); } }
  /** Walk cycle; v = metres a second, ph = distance walked. */
  gait(ph, t, { hands = null } = {}) { const st = 1.36, a = ph / st * Math.PI * 2, up = Math.cos(a * 2) * .018; this.bones[0].position.set(this.J[0].x + Math.sin(a) * .018, this.J[0].y - .035 + up, this.J[0].z); this.rot('hips', .03, Math.sin(a) * .09, Math.sin(a) * .03); this.rot('spine', .03, -Math.sin(a) * .06); this.rot('chest', .02, -Math.sin(a) * .11); this.rot('clavL'); this.rot('clavR'); this.rot('neck'); this.rot('head', -.03, Math.sin(a) * .06); this.solve(); for (const [s, o] of [['L', 0], ['R', Math.PI]]) { const u = ((a + o) / (Math.PI * 2) % 1 + 1) % 1, half = st * .25, stance = u < .6, k = stance ? u / .6 : (u - .6) / .4, z = stance ? half - k * 2 * half : -half + (1 - Math.cos(k * Math.PI)) * half, y = stance ? Math.max(0, k - .72) * .20 : .056 + Math.sin(k * Math.PI) * .075 - .056 * k, p = stance ? (k < .15 ? -(1 - k / .15) * .28 : Math.max(0, k - .65) * 1.5) : .52 * (1 - k) - .3 * k; this.foot(s, (s === 'L' ? 1 : -1) * .085, y, z, p); } if (hands) hands(); else for (const s of 'LR') { const k = s === 'L' ? 1 : -1, w = Math.sin(a + (k > 0 ? Math.PI / 2 : -Math.PI / 2)); this.hand(s, V(k * .25, this.m.hip + .02 + Math.max(0, -w) * .05, .05 - w * .24), V(k * .25, 0, -1)); } }
  /** World point → this person's space. */
  local(p) { return this.root.worldToLocal(p.clone()); }
}
