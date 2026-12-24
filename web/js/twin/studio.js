// Light rig and render looks shared by the landing page, the app and XR.
import * as THREE from 'three';
/** Softbox environment, painted in code: metal needs something bright to reflect. */
export function studioEnv(renderer, look = 'day') {
  const s = new THREE.Scene(), night = look === 'night';
  const L = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(night ? '#0a1216' : '#dfe6e8') }, b: { value: new THREE.Color(night ? '#020405' : '#8e938f') } }, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.35,.5,h))*' + (night ? '1.' : '.55') + ',1.);}' })));
  if (night) { L(9, 1.0, 0, 8, 3, '#bfe6ff', 9); L(1.2, 7, -9, 2, -2, '#5fb4d8', 7); L(1.4, 7, 9, 2, -4, '#ffb070', 5); }
  else { for (const x of [-6, 0, 6]) L(2.6, 9, x, 9, 0, '#ffffff', 7); L(12, 4.5, 0, 4, 12, '#fff6e8', 3.2); L(5, 7, -12, 3, 2, '#e8f3ff', 4.2); L(9, .9, 0, 1.2, -12, '#ffffff', 5); L(1.2, 8, 12, 3, 5, '#1a1c1c', .2); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .012).texture; p.dispose(); return t;
}
/** The hall as the metal sees it: a few flat boxes, so start-up needs no heavy shaders. */
export function hallEnv(renderer) {
  const s = new THREE.Scene(), P = (c, i, w, h, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  P('#c9ccc4', .62, 40, 40, 3, -.95, 0, 0, -Math.PI / 2); P('#59605b', .35, 40, 40, 3, 4.6, 0, 0, Math.PI / 2);
  for (const [x, z, r] of [[3, -9, 0], [3, 7, 0], [-7, 0, Math.PI / 2], [13, 0, Math.PI / 2]]) { P('#eef0ea', .95, 40, 3.8, x, 2.7, z, r); P('#b9c8bd', .75, 40, 1.5, x, .1, z * .999, r); }
  for (let i = 0; i < 4; i++) P('#fdf8ea', 4.2, 2.7, 2, -5 + i * 4.4, 2.6, -8.9); for (let i = 0; i < 3; i++) P('#fdf8ea', 5, 2.2, 2.7, -6.9, 2.2, 4 - i * 3.8, Math.PI / 2);
  P('#ff7a30', 2.2, 1.4, 1.2, -4, .3, -5.6, Math.PI / 2); P('#39708c', .6, 20, .4, 3, -.3, -2.6); P('#d8a210', .5, 2.4, 2, 1, .8, -5.4);
  for (const x of [-3.6, .4, 4.2]) for (const z of [-5.6, -1.2, 3.4]) P('#fff3d8', 14, .6, .6, x, 3.3, z, 0, Math.PI / 2);
  P('#eef6ff', 6, 2.2, 4, -4.4, 2, 1.4, 1.2); P('#fff4e0', 7, 3.6, 1.1, .6, 3.9, 1.2, 0, Math.PI / 2); P('#fff2dd', 3, 3.4, 1.5, 2.2, 1.9, 5);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .012).texture; p.dispose(); return t;
}
/** Glass-edge X-ray: clear facing you, bright at the edges. */
export function xrayMaterial(color = '#7fb9c9', power = 2.2, gain = .9) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, g: { value: gain } },
    vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec3 n,v;uniform vec3 c;uniform float p,g;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),p);gl_FragColor=vec4(c,clamp(f*g+.018,0.,1.));\n#include <colorspace_fragment>\n}' });
}
/** Heat view: temperature is a field in space (hot spots in °C), so heat really spreads from the failing part. */
export function thermalMaterial(spots) {
  return new THREE.ShaderMaterial({ uniforms: { s: { value: spots }, amb: { value: 30 } }, defines: { N: spots.length }, toneMapped: false,
    vertexShader: 'varying vec3 w,n,v;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;v=normalize(-m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 w,n,v;uniform vec4 s[N];uniform float amb;
vec3 ramp(float t){vec3 a=vec3(.10,.10,.36),b=vec3(.45,.10,.55),c=vec3(.87,.24,.29),d=vec3(.99,.62,.12),e=vec3(1.,.98,.80);t=clamp(t,0.,1.)*4.;return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):mix(d,e,t-3.);}
uniform vec4 r2;void main(){float T=amb;for(int i=0;i<N;i++){vec3 d=w-s[i].xyz;T+=s[i].w*exp(-dot(d,d)/.012)+s[i].w*.25*exp(-dot(d,d)/.08);}float l=.72+.28*max(0.,dot(normalize(n),normalize(v)));gl_FragColor=vec4(pow(ramp((T-28.)/42.),vec3(1.7))*l*1.5,1.);
#include <colorspace_fragment>
}` });
}
