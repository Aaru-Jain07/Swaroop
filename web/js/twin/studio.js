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
