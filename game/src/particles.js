// VOID HARVEST — particles: one pooled THREE.Points cloud for every
// explosion, spark and engine puff, so bursts never allocate mid-frame.
import { makeGlowTexture } from './world.js';

const MAX = 900;

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.positions = new Float32Array(MAX * 3);
    this.colors = new Float32Array(MAX * 3);
    this.velocities = new Float32Array(MAX * 3);
    this.life = new Float32Array(MAX);
    this.maxLife = new Float32Array(MAX);
    this.sizes = new Float32Array(MAX);
    this.cursor = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.7,
      vertexColors: true,
      map: makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.25)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    for (let i = 0; i < MAX; i++) this.positions[i * 3 + 1] = -999;
    scene.add(this.points);
    this.color = new THREE.Color();
  }

  spawn(x, y, z, vx, vy, vz, life, hex) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % MAX;
    this.positions[i * 3] = x;
    this.positions[i * 3 + 1] = y;
    this.positions[i * 3 + 2] = z;
    this.velocities[i * 3] = vx;
    this.velocities[i * 3 + 1] = vy;
    this.velocities[i * 3 + 2] = vz;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.color.setHex(hex);
    this.colors[i * 3] = this.color.r;
    this.colors[i * 3 + 1] = this.color.g;
    this.colors[i * 3 + 2] = this.color.b;
  }

  burst(x, y, z, count, speed, hex, life = 0.8) {
    for (let n = 0; n < count; n++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(Math.random() * 2 - 1);
      const s = speed * (0.35 + Math.random() * 0.65);
      this.spawn(
        x, y, z,
        Math.sin(b) * Math.cos(a) * s,
        Math.sin(b) * Math.sin(a) * s,
        Math.cos(b) * s,
        life * (0.5 + Math.random() * 0.8),
        hex,
      );
    }
  }

  update(dt) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.positions[i * 3 + 1] = -999;
        continue;
      }
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
      const drag = Math.max(0, 1 - dt * 1.6);
      this.velocities[i * 3] *= drag;
      this.velocities[i * 3 + 1] *= drag;
      this.velocities[i * 3 + 2] *= drag;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
