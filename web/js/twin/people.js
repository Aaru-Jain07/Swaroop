// The people in the hall. Bodies, skin photos, clothes and hair are MakeHuman's CC0 assets, fitted and tinted; vests, helmets, poses and tools are made here.
// Every bone rests with no rotation, so a pose is just "point this bone that way", and hands and feet reach real targets.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0);
const cache = new Map();
export const loadBody = (name, base = '') => cache.get(name) || cache.set(name, fetch(`${base}people/${name}.bin`).then(r => r.arrayBuffer()).then(b => {
  const n = new DataView(b).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const q = new Uint16Array(b, o, m.n * 3), P = new Float32Array(m.n * 3); for (let i = 0; i < q.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]); o += m.n * 6; o += (4 - o % 4) % 4;
  const na = new Int8Array(b, o, m.n * 4), N = new Int8Array(m.n * 3), id = new Uint8Array(m.n); for (let i = 0; i < m.n; i++) { N.set([na[i * 4], na[i * 4 + 1], na[i * 4 + 2]], i * 3); id[i] = na[i * 4 + 3]; } o += m.n * 4;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('pid', new THREE.BufferAttribute(id, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += m.n * 4)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += m.n * 4)), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b.slice(o, o += m.n * 4)), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o, o + m.t * 6)), 1)); g.boundingSphere = new THREE.Sphere(V(0, .9, 0), 1.6); return { g, m };
})).get(name);

const pics = new Map(), pic = (base, name, srgb) => pics.get(name) || pics.set(name, new Promise((ok, no) => new THREE.TextureLoader().load(`${base}people/${name}.webp`, t => { t.flipY = false; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; ok(t); }, undefined, no))).get(name);
/** The same body with fewer triangles, for people far away. */
export const loadFar = async (name, base = '') => { const { g, m } = await loadBody(name, base); try { const r = await fetch(`${base}people/${name}.lod`); if (!r.ok) return { g, m }; const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new THREE.BufferAttribute(new Uint16Array(await r.arrayBuffer()), 1)); f.boundingSphere = g.boundingSphere; return { g: f, m }; } catch { return { g, m }; } };
/** The pictures a person needs: one skin each, one set of cloth, boots and hair for all. */
export const loadLook = (m, base = '') => Promise.all([pic(base, m.skin, true), pic(base, 'cloth'), pic(base, 'cloth_n'), pic(base, 'hair', true), pic(base, 'boot', true)]);
/** One material for a whole person: each point picks its picture by the part it belongs to. */
function outfit(m, o, [skin, cloth, clothN, hair, boot]) {
  const c = k => ({ value: new THREE.Color(k) }), U = { tSkin: { value: skin }, tCloth: { value: cloth }, tClothN: { value: clothN }, tHair: { value: hair }, tBoot: { value: boot }, cTone: c(o.tone || '#ffffff'), cHair: c(o.hair || '#0f0b09'), cShirt: c(o.shirt), cLeg: c(o.trousers), cVest: c(o.vest || '#ff5a08'), cHat: c(o.hat || '#f2b705'), kV: { value: new THREE.Vector4(o.vest ? 1 : 0, o.hat ? 1 : 0, o.beard ?? .5, o.moustache ? 1 : 0) }, mo: { value: V(...m.mouth) }, ey: { value: V(...m.eye) }, hs: { value: new THREE.Vector4(m.waist, m.hip, m.neck, m.ankle) }, fd: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.BackSide }); mat.defines = { USE_UV: '' };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pid;varying float vP;varying vec3 vR,vRn;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=pid;vR=position;vRn=normal;vU=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vP;varying vec3 vR,vRn;varying vec2 vU;uniform sampler2D tSkin,tCloth,tClothN,tHair,tBoot;uniform vec3 cTone,cHair,cShirt,cLeg,cVest,cHat,mo,ey;uniform vec4 kV,hs;uniform float fd;float ro=.85,skinK=0.,bmp=0.;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ln(float a,float w){float e=max(fwidth(a),1e-5);return 1.-smoothstep(w*.5-e*.5,w*.5+e*.5,abs(a));}
vec3 bump(vec3 n,float h,float k){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(mix(n,normalize(abs(d)*n-g),k));}
vec3 mapped(vec3 n,vec2 uv,vec3 t){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B));float k=d==0.?0.:inversesqrt(d);return normalize(T*k*t.x-B*k*t.y+n*t.z);}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if(fd<.995&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>fd)discard;
if((vP>4.5&&vP<5.5&&kV.x<.5)||(vP>5.5&&vP<6.5&&kV.y<.5))discard;
vec4 hx=vec4(0.);if(vP>6.5){hx=texture2D(tHair,vU);if(hx.a<.38)discard;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 p=vR,c;float s=abs(p.x);
if(vP<.5){c=texture2D(tSkin,vU).rgb*cTone;skinK=1.;float face=step(hs.z+.03,p.y);
c*=.94+.12*n3(p*vec3(38.));float cheek=(1.-smoothstep(.0,.035,length(vec2(s-.036,p.y-ey.y+.038))))*step(ey.z-.05,p.z)*face;c=mix(c,c*vec3(1.10,.88,.84),cheek*.6);
vec2 st=vec2(n3(vec3(p.x*900.,p.y*230.,p.z*900.)),n3(p*vec3(1500.)));float strand=smoothstep(.35,.75,st.x*.65+st.y*.35);
float bd=face*step(ey.z-.115,p.z)*(1.-smoothstep(mo.y-.012,mo.y+.030,p.y+.45*max(0.,.052-s)))*(1.-smoothstep(.5,1.,length(vec2(s/.026,(p.y-mo.y+.010)/.009))));c=mix(c,cHair+c*.22,bd*kV.z*(.28+.5*strand));
float mv=length(vec2(s/.034,(p.y-mo.y-.0055+s*.22)/.0085));float mu=(1.-smoothstep(.62,1.05,mv+.25*(st.x-.5)))*step(mo.z-.014,p.z);c=mix(c,cHair*1.2,mu*kV.w*(.55+.45*strand));
ro=mix(.52,.42,smoothstep(ey.y-.02,ey.y+.05,p.y)*face)+.12*n3(p*vec3(210.));ro=mix(ro,.7,max(bd*kV.z,mu*kV.w));bmp=n3(p*vec3(620.))*.00016+n3(p*vec3(240.))*.00018;}
else if(vP<1.5){c=texture2D(tHair,vU).rgb*.86;float lid=p.y-ey.y;c*=1.-.55*smoothstep(.0015,.0085,lid);ro=.06;}
else if(vP<2.5){float t=texture2D(tCloth,vU).r;c=cShirt*(t*1.75);ro=.88;float bt=1.-smoothstep(.0046,.0058,length(vec2(p.x-.004,fract(p.y*11.5)/11.5-.043)));bt*=step(.2,vRn.z)*step(p.y,hs.z-.01)*step(hs.y,p.y);c=mix(c,vec3(.72,.70,.66),bt);ro=mix(ro,.35,bt);bmp=bt*.0012;}
else if(vP<3.5){float t=texture2D(tCloth,vU).r;c=cLeg*(t*1.9);c*=1.-.28*smoothstep(hs.w+.22,hs.w+.02,p.y)*n3(p*24.);c=mix(c,c*.7+vec3(.045,.035,.025),smoothstep(.45,.8,n3(p*7.+3.))*.35);ro=.9;}
else if(vP<4.5){c=texture2D(tBoot,vU*2.).rgb*vec3(.62,.50,.42);c=mix(c,vec3(.36,.32,.27),smoothstep(.09,.0,p.y)*.35*n3(p*35.));ro=.6;}
else if(vP<5.5){float y=p.y-hs.y;float knit=sin(p.x*2100.)*sin(p.y*2100.);float near_=clamp(1.-length(vViewPosition)*.28,0.,1.);c=cVest*(.86+.12*n3(p*vec3(9.,14.,9.))+.10*knit*near_);
float a=y-.115,b=y-.235,v=s-.108;float up=step(.255,y);float edge=max(max(ln(a,.074),ln(b,.074)),ln(v,.068)*up);float tp=max(max(ln(a,.050),ln(b,.050)),ln(v,.046)*up);c=mix(c,mix(vec3(.80,.90,.06),vec3(1.,.36,.02),step(cVest.b*4.,cVest.g-.35)),edge);
float hex=.9+.1*sin(p.x*900.+p.y*900.)*sin(p.x*900.-p.y*900.)*near_;c=mix(c,vec3(.70,.72,.73)*hex,tp);ro=mix(.82,.36,tp);float bind=1.-smoothstep(.030,.036,vU.x);c=mix(c,vec3(.035),bind);
float zip=ln(p.x,.011)*step(.0,vRn.z);c=mix(c,vec3(.05),zip);float hm=ln(abs(p.x)-.0,.003)*step(0.,vRn.z);c=mix(c,vec3(.45),hm);float stch=ln(vU.x-.075,.006);c*=1.-.25*stch;bmp=tp*.0007+bind*.0012+zip*.0010-stch*.0005+knit*.00008*near_;}
else if(vP<6.5){c=cHat*(.94+.07*n3(p*30.));float sc=smoothstep(.70,.74,n3(p*vec3(60.,190.,60.)))*.18;c=mix(c,c*.6+.12,sc);ro=.30+.25*n3(p*45.)+sc;bmp=n3(p*vec3(260.))*.00008;}
else{float g=dot(hx.rgb,vec3(.4));float eyeb=step(.5,vU.x);c=mix(cHair*(.55+3.2*g),cHair*.9,eyeb);ro=.52;}
if(!gl_FrontFacing&&vP>1.5&&vP<5.5)c*=.45;diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;')
      .replace('#include <normal_fragment_maps>', `if(vP>1.5&&vP<3.5){vec3 t=texture2D(tClothN,vU).xyz*2.-1.;t.xy*=1.5;normal=mapped(normal,vU,normalize(t));}
if(vP>4.5&&vP<5.5){float f=n3(vR*vec3(11.,17.,11.))*.6+n3(vR*vec3(24.,33.,24.)+5.)*.3;normal=bump(normal,f*.013+bmp,.8);}else if(bmp!=0.)normal=bump(normal,bmp,1.);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
if(skinK>.5){vec3 L=directionalLights[0].direction;float d=dot(normal,L);float w=max(0.,(d+.45)/1.45)-max(0.,d);reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(.62,.16,.07)*w*.42;}
#endif`); };
  mat.customProgramCacheKey = () => 'person2'; mat.userData.fd = U.fd; return mat;
}

const ID = Q(), t1 = V(), t2 = V(), t3 = V(), q1 = Q(), q2 = Q(), eul = new THREE.Euler();
export class Person {
  constructor({ g, m }, look, pics) {
    this.m = m; this.b = Object.fromEntries(m.bones.map((n, i) => [n, i])); const J = this.J = m.joints.map(j => V(...j)); this.bones = m.bones.map((n, i) => { const b = new THREE.Bone(); b.name = n; const p = m.parent[i]; b.position.copy(J[i]); if (p >= 0) b.position.sub(J[p]); return b; }); m.parent.forEach((p, i) => { if (p >= 0) this.bones[p].add(this.bones[i]); });
    const s = this.mesh = new THREE.SkinnedMesh(g, outfit(m, look, pics)); s.add(this.bones[0]); s.bind(new THREE.Skeleton(this.bones)); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; this.root = new THREE.Group(); this.root.add(s); this.root.scale.setScalar(look.size || 1); this.off = look.off || 0; this.wq = m.bones.map(Q); this.wp = J.map(j => j.clone()); this.hip = J[0].clone(); this.len = k => this.J[this.b[k + 'x']];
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
