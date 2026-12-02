// Hunter drones: red ember octahedra that chase the ship and spit slow
// burning orbs. They drop a shower of shards when destroyed, so hunting
// them is worth the risk.
import { CFG } from './config.js';

export class DroneSwarm {
  constructor(scene) {
    this.scene = scene;
    this.drones = [];
    this.orbs = [];
    this.geo = new THREE.OctahedronGeometry(0.85);
    this.mat = new THREE.MeshStandardMaterial({ color: 0x8a1a08, emissive: 0xff3c10, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.5 });
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd75e });
    this.orbGeo = new THREE.SphereGeometry(0.32, 10, 8);
    this.orbMat = new THREE.MeshBasicMaterial({ color: 0xff5c1f });
  }

  clear() {
    for (const d of this.drones) this.scene.remove(d.mesh);
    for (const o of this.orbs) this.scene.remove(o.mesh);
    this.drones = [];
    this.orbs = [];
  }

  spawn(x, y) {
    const mesh = new THREE.Mesh(this.geo, this.mat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), this.eyeMat);
    eye.position.set(0.6, 0, 0);
    mesh.add(eye);
    mesh.position.set(x, y, 0.5);
    this.scene.add(mesh);
    this.drones.push({ mesh, x, y, vx: 0, vy: 0, fireTimer: 1.5 + Math.random(), wobble: Math.random() * 6 });
    return this.drones[this.drones.length - 1];
  }

  update(dt, shipX, shipY, shipAlive) {
    for (const d of this.drones) {
      d.wobble += dt * 3;
      const dx = shipX - d.x, dy = shipY - d.y;
      const dist = Math.hypot(dx, dy) || 1;
      const chase = shipAlive ? 1 : 0;
      const steer = CFG.drone.speed * chase;
      d.vx += ((dx / dist) * steer - d.vx) * Math.min(1, dt * 2.5);
      d.vy += ((dy / dist) * steer - d.vy) * Math.min(1, dt * 2.5);
      // Wobble so their path is readable, not a straight line.
      d.x += (d.vx + Math.cos(d.wobble) * 1.2) * dt;
      d.y += (d.vy + Math.sin(d.wobble) * 1.2) * dt;
      d.mesh.position.x = d.x;
      d.mesh.position.y = d.y;
      d.mesh.rotation.y += dt * 2;
      d.mesh.rotation.x += dt * 1.3;
      d.fireTimer -= dt;
      if (d.fireTimer <= 0 && shipAlive && dist < 22) {
        d.fireTimer = CFG.drone.fireEvery;
        const om = new THREE.Mesh(this.orbGeo, this.orbMat);
        om.position.set(d.x, d.y, 0.5);
        this.scene.add(om);
        this.orbs.push({
          mesh: om, x: d.x, y: d.y,
          vx: (dx / dist) * CFG.drone.orbSpeed, vy: (dy / dist) * CFG.drone.orbSpeed,
          life: 4,
        });
      }
    }
    for (const o of this.orbs) {
      o.life -= dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.mesh.position.x = o.x;
      o.mesh.position.y = o.y;
      if (o.life <= 0) this.scene.remove(o.mesh);
    }
    this.orbs = this.orbs.filter((o) => o.life > 0);
  }

  removeDrone(d) {
    this.scene.remove(d.mesh);
    this.drones = this.drones.filter((x) => x !== d);
  }
}
