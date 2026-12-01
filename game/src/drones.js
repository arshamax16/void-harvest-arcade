// VOID HARVEST — drones: red hunter-killers that appear from wave 2 and
// steer toward the ship. They are worth double a rock, and they are the
// reason standing still is never safe.
import { CONFIG } from './config.js';
import { makeGlowTexture } from './world.js';

export class DroneSquad {
  constructor(scene) {
    this.scene = scene;
    this.drones = [];
    this.spawnTimer = 6;
  }

  clear() {
    for (const d of this.drones) this.scene.remove(d.mesh);
    this.drones.length = 0;
    this.spawnTimer = 6;
  }

  spawnOne(wave, shipX, shipY) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7a1020, emissive: 0xff2244, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.3, flatShading: true });
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), bodyMat);
    body.scale.set(1, 0.55, 1.5);
    group.add(body);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3344 });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), eyeMat);
    eye.position.set(0, 0, -0.95);
    group.add(eye);
    const glowTex = makeGlowTexture('rgba(255,51,68,0.85)', 'rgba(255,51,68,0.15)');
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(3.2, 3.2, 1);
    group.add(glow);
    const x = (Math.random() - 0.5) * 2 * CONFIG.arenaHalfWidth;
    const y = (Math.random() - 0.5) * 2 * CONFIG.arenaHalfHeight;
    group.position.set(x, y, CONFIG.spawnZ);
    this.scene.add(group);
    const drone = {
      mesh: group,
      speed: CONFIG.droneSpeed + wave * 0.45,
      vx: 0,
      vy: 0,
      wobble: Math.random() * Math.PI * 2,
      radius: 1.0,
    };
    this.drones.push(drone);
    return drone;
  }

  update(dt, wave, shipX, shipY, time) {
    if (wave >= 2) {
      this.spawnTimer -= dt;
      const interval = Math.max(4, 11 - wave);
      if (this.spawnTimer <= 0) {
        this.spawnOne(wave, shipX, shipY);
        this.spawnTimer = interval * (0.7 + Math.random() * 0.6);
      }
    }
    for (const d of this.drones) {
      d.wobble += dt * 3;
      d.mesh.position.z += d.speed * dt;
      const dx = shipX - d.mesh.position.x;
      const dy = shipY - d.mesh.position.y;
      const dist = Math.hypot(dx, dy) || 1;
      const steer = CONFIG.droneSteer * dt;
      d.vx += (dx / dist) * steer;
      d.vy += (dy / dist) * steer;
      const vLen = Math.hypot(d.vx, d.vy) || 1;
      const maxV = 7 + wave * 0.5;
      if (vLen > maxV) {
        d.vx = (d.vx / vLen) * maxV;
        d.vy = (d.vy / vLen) * maxV;
      }
      d.mesh.position.x += d.vx * dt + Math.sin(d.wobble) * 1.4 * dt;
      d.mesh.position.y += d.vy * dt + Math.cos(d.wobble * 1.3) * 1.1 * dt;
      d.mesh.rotation.y += dt * 2.2;
    }
  }

  removeDrone(drone) {
    this.scene.remove(drone.mesh);
    const i = this.drones.indexOf(drone);
    if (i >= 0) this.drones.splice(i, 1);
  }

  sweepPassed() {
    const left = [];
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const d = this.drones[i];
      if (d.mesh.position.z > CONFIG.despawnZ) {
        left.push(d);
        this.removeDrone(d);
      }
    }
    return left;
  }
}
