import * as THREE from 'three'; import { Batch } from './kit'; import { model } from './models';
/** Explosions, muzzle flashes and smoke shared by the battle and world views. */
interface P { x: number; y: number; z: number; t: number; d: number; s: number; k: 0 | 1 | 2; c: string; up: number }
export class Fx {
  fire: Batch; smoke: Batch; ps: P[] = [];
  constructor(scene: THREE.Scene) { this.fire = new Batch(model, new THREE.MeshBasicMaterial({ transparent: true, opacity: .92, depthWrite: false, toneMapped: false }), false); this.smoke = new Batch(model, new THREE.MeshLambertMaterial({ transparent: true, opacity: .5, depthWrite: false }), false); scene.add(this.fire, this.smoke); }
  private add(x: number, y: number, z: number, d: number, s: number, k: 0 | 1 | 2, c: string, up = .8, t = 0) { if (this.ps.length < 420) this.ps.push({ x, y, z, t, d, s, k, c, up }); }
  puff(x: number, y: number, z: number, s = .5, c = '#e8e6e0', d = 1.8) { this.add(x, y, z, d, s, 1, c); }
  flash(x: number, y: number, z: number, s = .3) { this.add(x, y, z, .12, s, 0, '#ffd27a', 0); }
  boom(x: number, y: number, z: number, s = 1) { this.add(x, y, z, .16, s * 1.5, 0, '#fff2c8', 0); this.add(x, y + .2 * s, z, .42, s * 1.1, 0, '#ff9a3a', 1.2); this.add(x + .3 * s, y + .3 * s, z - .2 * s, .5, s * .75, 0, '#e8562a', 1.6, -.05); for (let i = 0; i < 4; i++) this.add(x + (Math.random() - .5) * s, y + .2, z + (Math.random() - .5) * s, 1.6 + Math.random(), s * (.7 + Math.random() * .5), 1, i % 2 ? '#5a524c' : '#8a7c6c', 1.1, -.08); }
  /** A mushroom cloud: one long-lived column that swells and darkens. */
  nuke(x: number, y: number, z: number, s = 1) { this.add(x, y, z, .7, 7 * s, 0, '#fffbe8', 0); this.add(x, y, z, 9, s, 2, '#ff9a4a', 0); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; this.add(x + Math.cos(a) * 1.2, y + .2, z + Math.sin(a) * 1.2, 4 + Math.random() * 2, 1.1 * s, 1, '#b8a890', .15); const p = this.ps[this.ps.length - 1]; (p as any).vx = Math.cos(a) * 1.6 * s; (p as any).vz = Math.sin(a) * 1.6 * s; } }
  draw(dt: number) {
    this.fire.begin(); this.smoke.begin(); const col = new THREE.Color(), c2 = new THREE.Color('#5c5048'); this.ps = this.ps.filter(p => (p.t += dt) < p.d); for (const p of this.ps) { if (p.t < 0) continue; const f = p.t / p.d, v = p as any; if (v.vx) { p.x += v.vx * dt * (1 - f); p.z += v.vz * dt * (1 - f); }
      if (p.k === 0) this.fire.put('p:blast', p.x, p.y + p.t * p.up, p.z, p.t * 5, p.s * (.45 + f * 1.1) * (f > .6 ? (1 - f) * 2.5 : 1), p.c);
      else if (p.k === 1) this.smoke.put('p:smoke', p.x + p.t * .35, p.y + p.t * p.up, p.z, p.t * 1.5 + p.x, p.s * (.4 + f * 1.2) * (f > .65 ? (1 - f) / .35 : 1), p.c);
      else { const g = 1 - Math.pow(1 - Math.min(1, f * 2.2), 3), fade = f > .75 ? (1 - f) * 4 : 1, s = p.s * (.25 + g * .95); col.set(p.c).lerp(c2, Math.min(1, f * 1.7)); (f < .35 ? this.fire : this.smoke).put('p:mushroom', p.x, p.y, p.z, f, [s * (.8 + f * .5) * fade, s * (.6 + g * .6), s * (.8 + f * .5) * fade], col); if (f < .5 && Math.random() < dt * 9) this.puff(p.x + (Math.random() - .5) * 2 * s, p.y + 2.6 * s, p.z + (Math.random() - .5) * 2 * s, 1.1 * s, '#7a6a5c', 3); } }
    this.fire.end(); this.smoke.end();
  }
  dispose() { this.fire.free(); this.smoke.free(); }
}
