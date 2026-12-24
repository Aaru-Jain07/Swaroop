// Phone AR and headset VR through WebXR. Same Twin, same repair steps.
import * as THREE from 'three';
export async function support() { const x = navigator.xr; if (!x) return { ar: false, vr: false }; const q = m => x.isSessionSupported(m).catch(() => false); const [ar, vr] = await Promise.all([q('immersive-ar'), q('immersive-vr')]); return { ar, vr }; }
export async function start(tw, kind, ui) {
  const r = tw.r, ar = kind === 'ar', opt = { requiredFeatures: ar ? ['hit-test'] : ['local-floor'], optionalFeatures: ar ? ['dom-overlay', 'local-floor'] : ['hand-tracking'] };
  if (ar) opt.domOverlay = { root: ui.overlay };
  const session = await navigator.xr.requestSession(ar ? 'immersive-ar' : 'immersive-vr', opt), keep = { bg: tw.scene.background, fog: tw.scene.fog, pos: tw.rig.position.clone(), rot: tw.rig.rotation.y, scale: tw.rig.scale.x, cam: tw.cam.position.clone(), floor: tw.floor.material };
  tw.cam.clearViewOffset(); if (tw.oc) tw.oc.enabled = false; r.xr.enabled = true; r.xr.setReferenceSpaceType(ar ? 'local' : 'local-floor'); r.shadowMap.needsUpdate = true;
  const overlay = !!session.domOverlayState && session.domOverlayState.type === 'screen', extra = new THREE.Group(); tw.scene.add(extra);
  tw.scene.fog = null; let placed = !ar, size = 1, hitSrc = null;
  if (ar) { tw.scene.background = null; tw.floor.material = new THREE.ShadowMaterial({ opacity: .3 }); tw.rig.visible = tw.contact.visible = tw.floor.visible = false; }
  else { tw.scene.background = new THREE.Color('#dbe2de'); const pl = new THREE.Mesh(new THREE.BoxGeometry(1.5, .62, .7), new THREE.MeshStandardMaterial({ color: '#8f9893', roughness: .8 })); pl.position.set(0, .31, -1.5); pl.receiveShadow = pl.castShadow = true; extra.add(pl); tw.rig.position.set(0, .62, -1.5); tw.contact.visible = false; tw.sun.position.set(-1.4, 3.6, .9); tw.sun.target.position.set(0, .8, -1.5); }
  const ret = new THREE.Mesh(new THREE.RingGeometry(.09, .115, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' })); ret.matrixAutoUpdate = false; ret.visible = false; extra.add(ret);
  const panel = makePanel(); panel.mesh.visible = !overlay && placed; extra.add(panel.mesh); const draw = () => panel.draw(ui.text()); draw(); ui.redraw = draw;
  const ray = new THREE.Raycaster(), hands = [0, 1].map(i => { const c = r.xr.getController(i), l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -2.5)]), new THREE.LineBasicMaterial({ color: '#16241c' })); l.visible = false; c.add(l); c.addEventListener('connected', e => { l.visible = e.data.targetRayMode === 'tracked-pointer'; }); extra.add(c);
    c.addEventListener('select', () => {
      if (ar && !placed) { if (ret.visible) { const p = new THREE.Vector3().setFromMatrixPosition(ret.matrix), head = r.xr.getCamera().getWorldPosition(new THREE.Vector3()); tw.rig.position.copy(p); tw.rig.rotation.y = Math.atan2(head.x - p.x, head.z - p.z); tw.floor.position.copy(p); tw.contact.position.set(p.x, p.y + .002, p.z); tw.contact.rotation.z = tw.rig.rotation.y; tw.rig.visible = tw.floor.visible = tw.contact.visible = true; tw.sun.position.set(p.x - 1.4, p.y + 3.2, p.z + 2.2); tw.sun.target.position.copy(p); placed = true; ret.visible = false; panel.mesh.visible = !overlay; r.shadowMap.needsUpdate = true; ui.placed(); draw(); } return; }
      ray.setFromXRController ? ray.setFromXRController(c) : (() => { const m = new THREE.Matrix4().extractRotation(c.matrixWorld); ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m); })();
      const h = panel.mesh.visible && ray.intersectObject(panel.mesh)[0]; if (h) { const b = panel.hit(h.uv); if (b) { ui.press(b); draw(); } return; }
      tw.ray.ray.copy(ray.ray); const q = tw.pickRay(); if (q) ui.part(q.part);
    }); return c; });
  if (ar) session.requestReferenceSpace('viewer').then(v => session.requestHitTestSource({ space: v })).then(s => { hitSrc = s; }).catch(() => {});
  const head = new THREE.Vector3(), aim = new THREE.Vector3();
  tw.on.xr = frame => {
    if (ar && !placed && hitSrc && frame) { const h = frame.getHitTestResults(hitSrc)[0]; ret.visible = !!h; if (h) ret.matrix.fromArray(h.getPose(r.xr.getReferenceSpace()).transform.matrix); }
    if (panel.mesh.visible) { r.xr.getCamera().getWorldPosition(head); const s = tw.rig.scale.x; aim.set(0, 1.02 * s + .12, -.12).applyAxisAngle(new THREE.Vector3(0, 1, 0), tw.rig.rotation.y).add(tw.rig.position); if (!ar) aim.set(-1.0, 1.5, -1.0); panel.mesh.position.copy(aim); panel.mesh.lookAt(head); }
    r.shadowMap.needsUpdate = true;
  };
  ui.resize = () => { size = size === 1 ? .35 : 1; tw.rig.scale.setScalar(size); tw.contact.scale.setScalar(size); r.shadowMap.needsUpdate = true; return size; };
  session.addEventListener('end', () => { r.xr.enabled = false; tw.on.xr = null; tw.scene.remove(extra); tw.scene.background = keep.bg; tw.scene.fog = keep.fog; tw.floor.material = keep.floor; tw.floor.position.set(0, 0, 0); tw.contact.position.set(0, .002, 0); tw.contact.rotation.z = 0; tw.contact.scale.setScalar(1); tw.floor.visible = tw.contact.visible = tw.rig.visible = true; tw.rig.position.copy(keep.pos); tw.rig.rotation.y = keep.rot; tw.rig.scale.setScalar(1); tw.sun.position.set(-1.4, 3.2, 2.2); tw.sun.target.position.set(0, 0, 0); tw.cam.position.copy(keep.cam); if (tw.oc) tw.oc.enabled = true; tw.resize(); ui.ended(); });
  await r.xr.setSession(session); return { session, overlay };
}
/** A drawn card with three buttons, for headsets where web page elements can't be shown. */
function makePanel() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 560; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.92, .503), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); let zones = [];
  const F = (w, s) => `${w} ${s}px "Space Grotesk", Mukta, sans-serif`, wrap = (s, x, y, w, lh, max) => { let l = '', n = 0; for (const q of s.split(' ')) { if (g.measureText(l + q).width > w && l) { g.fillText(l, x, y + n++ * lh); l = ''; if (n >= max) return n; } l += q + ' '; } g.fillText(l, x, y + n * lh); return n + 1; };
  return { mesh, draw({ small, title, body, buttons }) { g.clearRect(0, 0, 1024, 560); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 1024, 560, 40); g.fill(); g.fillStyle = '#45524b'; g.font = F(500, 32); g.fillText(small, 52, 78); g.fillStyle = '#16241c'; g.font = F(600, 56); const n = wrap(title, 52, 148, 920, 62, 2); g.font = F(400, 35); g.fillStyle = '#45524b'; wrap(body, 52, 148 + n * 62 + 4, 920, 48, 4); const w = (1024 - 104 - 20 * (buttons.length - 1)) / buttons.length; zones = buttons.map((b, i) => { const x = 52 + i * (w + 20); g.fillStyle = b.main ? '#1f4a34' : '#e2eee6'; g.beginPath(); g.roundRect(x, 446, w, 84, 16); g.fill(); g.fillStyle = b.main ? '#fff' : '#16241c'; g.font = F(600, 32); g.textAlign = 'center'; g.fillText(b.label, x + w / 2, 499); g.textAlign = 'left'; return { id: b.id, x, w }; }); tex.needsUpdate = true; }, hit(uv) { const x = uv.x * 1024, y = (1 - uv.y) * 560; return y > 430 ? zones.find(z => x >= z.x && x <= z.x + z.w)?.id : null; } };
}
