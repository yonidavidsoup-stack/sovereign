import * as THREE from 'three';
/** Everything visible in SOVEREIGN is modelled in code with this small kit: colored primitives merged into one mesh,
 *  sharing a single material. Attributes: color, aTeam (tint by nation color), aGlow (lit windows), aLimb (animated parts). */
type C = number | string;
const cc = new Map<string, THREE.Color>(); const col = (c: C) => { const k = String(c); let v = cc.get(k); if (!v) { v = new THREE.Color(c as any); cc.set(k, v); } return v; };
export interface Opt { ry?: number; rx?: number; rz?: number; team?: number; glow?: number; limb?: number; pv?: number; ao?: number; jit?: number; top?: C }
let seed = 1; const jr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export class Kit {
  p: number[] = []; c: number[] = []; t: number[] = []; g: number[] = []; l: number[] = []; ox = 0; oy = 0; oz = 0; or = 0; os = 1; private st: number[][] = [];
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.st.push([this.ox, this.oy, this.oz, this.or, this.os]); const c = Math.cos(this.or), n = Math.sin(this.or); this.ox += (x * c + z * n) * this.os; this.oz += (-x * n + z * c) * this.os; this.oy += y * this.os; this.or += ry; this.os *= s; return this; }
  pop() { [this.ox, this.oy, this.oz, this.or, this.os] = this.st.pop()!; return this; }
  geo(g: THREE.BufferGeometry, x: number, y: number, z: number, color: C, o: Opt = {}) {
    const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position; const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')).setPosition(x, y, z); const v = new THREE.Vector3(), base = col(color), topc = o.top !== undefined ? col(o.top) : null; let lo = 1e9, hi = -1e9; const w: number[] = [];
    const c = Math.cos(this.or), n = Math.sin(this.or); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); w.push(this.ox + (v.x * c + v.z * n) * this.os, this.oy + v.y * this.os, this.oz + (-v.x * n + v.z * c) * this.os); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    const jit = o.jit ?? .07, ao = o.ao ?? .2; for (let i = 0; i < a.count; i += 3) { const f = 1 + (jr() - .5) * jit; for (let k = 0; k < 3; k++) { const j = i + k, y0 = w[j * 3 + 1]; const h = hi > lo ? ((y0 - this.oy) / this.os - lo) / (hi - lo) : 1; const s = f * (1 - ao * (1 - h)); let r = base.r, gg = base.g, b = base.b; if (topc) { r += (topc.r - r) * h; gg += (topc.g - gg) * h; b += (topc.b - b) * h; } this.p.push(w[j * 3], y0, w[j * 3 + 2]); this.c.push(r * s, gg * s, b * s); this.t.push(o.team || 0); this.g.push(o.glow || 0); this.l.push(o.limb || 0, this.oy + (o.pv ?? 0) * this.os); } }
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: C, o: Opt & { tx?: number; tz?: number } = {}) { const g = new THREE.BoxGeometry(w, h, d); if (o.tx !== undefined || o.tz !== undefined) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { a.setX(i, a.getX(i) * (o.tx ?? 1)); a.setZ(i, a.getZ(i) * (o.tz ?? 1)); } } return this.geo(g, x, y + h / 2, z, c, o); }
  cyl(rt: number, rb: number, h: number, x: number, y: number, z: number, c: C, seg = 8, o: Opt = {}) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z, c, o); }
  cone(r: number, h: number, x: number, y: number, z: number, c: C, seg = 8, o: Opt = {}) { return this.geo(new THREE.ConeGeometry(r, h, seg), x, y + h / 2, z, c, o); }
  ball(r: number, x: number, y: number, z: number, c: C, o: Opt & { sx?: number; sy?: number; sz?: number; d?: number } = {}) { const g = new THREE.IcosahedronGeometry(r, o.d ?? 1); g.scale(o.sx || 1, o.sy || 1, o.sz || 1); return this.geo(g, x, y, z, c, o); }
  dome(r: number, x: number, y: number, z: number, c: C, seg = 10, o: Opt & { sy?: number } = {}) { const g = new THREE.SphereGeometry(r, seg, 5, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, o.sy || 1, 1); return this.geo(g, x, y, z, c, o); }
  torus(r: number, t: number, x: number, y: number, z: number, c: C, o: Opt & { arc?: number; seg?: number } = {}) { return this.geo(new THREE.TorusGeometry(r, t, 5, o.seg || 14, o.arc || Math.PI * 2), x, y, z, c, o); }
  /** Gabled roof, ridge along x. */
  gable(w: number, h: number, d: number, x: number, y: number, z: number, c: C, o: Opt & { hip?: number } = {}) { const a = w / 2, b = d / 2, r = a * (1 - (o.hip || 0)); const v = [[-a, 0, b], [a, 0, b], [r, h, 0], [-r, h, 0], [-a, 0, -b], [a, 0, -b]]; const f = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [1, 5, 2], [4, 0, 3], [4, 5, 1], [4, 1, 0]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap(i => v[i]), 3)); return this.geo(g, x, y, z, c, o); }
  pyr(w: number, h: number, d: number, x: number, y: number, z: number, c: C, o: Opt = {}) { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, h, d); return this.geo(g, x, y + h / 2, z, c, o); }
  rod(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, r: number, c: C, o: Opt = {}, seg = 5) { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = a.add(b).multiplyScalar(.5); return this.geo(g, m.x, m.y, m.z, c, o); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aTeam', new THREE.Float32BufferAttribute(this.t, 1)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(this.g, 1)); g.setAttribute('aLimb', new THREE.Float32BufferAttribute(this.l, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(this.p.length), 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
export const U = { time: { value: 0 }, glow: { value: 0 }, wind: { value: 1 } };
/** One Lambert material, patched: nation tint, window glow, sway, walking limbs. */
export function propMaterial(o: { sway?: boolean; anim?: boolean; fade?: boolean } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.time; s.uniforms.uGlow = U.glow;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aTeam; attribute float aGlow; attribute vec2 aLimb; varying float vGlow; uniform float uTime;\n#ifdef USE_INSTANCING\nattribute vec4 iAnim;\n#endif`)
      .replace('#include <color_vertex>', `vColor = vec3(1.0); vColor.xyz = color.xyz; vGlow = aGlow;\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = mix(color.xyz, color.xyz * instanceColor.xyz, clamp(aTeam,0.0,1.0));\n#endif`.replace('vColor = vec3(1.0); ', ''))
      .replace('#include <begin_vertex>', `vec3 transformed = position;\n#ifdef USE_INSTANCING\n${o.anim ? `if (aLimb.x != 0.0) { float k = abs(aLimb.x); float ang = 0.0; float ph = uTime * 9.0 + iAnim.x; if (k < 1.5) ang = sin(ph) * iAnim.y * sign(aLimb.x); else if (k < 2.5) { float a = max(0.0, sin(uTime * 7.0 + iAnim.x)); ang = -iAnim.z * a * 1.5 + sin(ph) * iAnim.y * 0.25; } else if (k < 3.5) { transformed.x += sin(uTime*6.0 + position.y*2.0 + iAnim.x) * 0.06 * smoothstep(0.0, 0.5, abs(position.z - aLimb.y)); } else { float c4 = cos(uTime * 24.0 + iAnim.x), s4 = sin(uTime * 24.0 + iAnim.x); float zz = transformed.z - aLimb.y; float xx = transformed.x; transformed.x = xx * c4 - zz * s4; transformed.z = aLimb.y + xx * s4 + zz * c4; } if (k < 2.5) { float c = cos(ang), s2 = sin(ang); vec2 q = vec2(transformed.y - aLimb.y, transformed.z); transformed.y = aLimb.y + q.x * c - q.y * s2; transformed.z = q.x * s2 + q.y * c; } }` : ''}${o.sway ? `float sw = sin(uTime * 1.3 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5) * 0.035 * position.y; transformed.x += sw; transformed.z += sw * 0.6;` : ''}\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vGlow > 2.9 ? diffuseColor.rgb * mix(0.45, 1.5, uGlow) : vGlow * mix(vec3(0.06,0.04,0.01), vec3(1.6,0.85,0.3), uGlow);');
  };
  m.customProgramCacheKey = () => 'prop' + (o.sway ? 's' : '') + (o.anim ? 'a' : ''); return m;
}
export const MAT = { still: propMaterial(), sway: propMaterial({ sway: true }), anim: propMaterial({ anim: true }) };

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E3 = new THREE.Euler(), CO = new THREE.Color();
/** Immediate-mode instancing: call begin(), add() anything, end(). One draw call per model. */
export class Batch extends THREE.Group {
  m = new Map<string, { mesh: THREE.InstancedMesh; n: number; cap: number; an: THREE.InstancedBufferAttribute }>();
  constructor(private get: (id: string) => THREE.BufferGeometry, private mat: THREE.Material, private shadow = true) { super(); }
  begin() { for (const e of this.m.values()) e.n = 0; }
  private grow(id: string, cap: number) { const old = this.m.get(id), src = this.get(id), g = new THREE.BufferGeometry(); for (const k in src.attributes) if (k !== 'iAnim') g.setAttribute(k, src.attributes[k]); const an = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); an.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAnim', an); const mesh = new THREE.InstancedMesh(g, this.mat, cap); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); mesh.frustumCulled = false; mesh.castShadow = this.shadow; mesh.receiveShadow = true; if (old) { (mesh.instanceMatrix.array as Float32Array).set(old.mesh.instanceMatrix.array as Float32Array); (mesh.instanceColor.array as Float32Array).set(old.mesh.instanceColor!.array as Float32Array); (an.array as Float32Array).set(old.an.array as Float32Array); this.remove(old.mesh); old.mesh.dispose(); } const e = { mesh, n: old?.n || 0, cap, an }; this.m.set(id, e); this.add_(mesh); return e; }
  private add_(o: THREE.Object3D) { super.add(o); }
  put(id: string, x: number, y: number, z: number, ry = 0, s: number | [number, number, number] = 1, tint?: THREE.ColorRepresentation, a0 = 0, a1 = 0, a2 = 0, rx = 0, rz = 0) {
    let e = this.m.get(id); if (!e) e = this.grow(id, 16); if (e.n >= e.cap) e = this.grow(id, e.cap * 2); P.set(x, y, z); E3.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E3); typeof s === 'number' ? S.setScalar(s) : S.set(s[0], s[1], s[2]); M.compose(P, Q, S); M.toArray(e.mesh.instanceMatrix.array as any, e.n * 16); const c = e.mesh.instanceColor!.array as Float32Array; if (tint !== undefined) { CO.set(tint); c[e.n * 3] = CO.r; c[e.n * 3 + 1] = CO.g; c[e.n * 3 + 2] = CO.b; } else c[e.n * 3] = c[e.n * 3 + 1] = c[e.n * 3 + 2] = 1; const a = e.an.array as Float32Array; a[e.n * 4] = a0; a[e.n * 4 + 1] = a1; a[e.n * 4 + 2] = a2; e.n++;
  }
  end() { for (const e of this.m.values()) { e.mesh.count = e.n; e.mesh.visible = e.n > 0; if (e.n) { e.mesh.instanceMatrix.needsUpdate = true; e.mesh.instanceColor!.needsUpdate = true; e.an.needsUpdate = true; } } }
  free() { for (const e of this.m.values()) { e.mesh.geometry.dispose(); e.mesh.dispose(); } this.m.clear(); this.clear(); }
}
