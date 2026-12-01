// VOID HARVEST — shards and power cells: what rocks leave behind. Shards
// are the score; power cells are the choices. A magnet cell costs score to
// take, an overdrive core doubles score but drops the shield, a shield cell
// banks a free hit. Fly through one to take it, or shoot it to destroy it.
import { CONFIG } from './config.js';
import { makeGlowTexture } from './world.js';

export const CELL_KIND = {
  magnet: { color: 0x00e5ff, label: 'MAGNET −50', ring: 0x00e5ff },
  overdrive: { color: 0xff8c1a, label: 'OVERDRIVE ×2', ring: 0xff8c1a },
  shield: { color: 0x39ff88, label: '+1 SHIELD', ring: 0x39ff88 },
};

export class PickupField {
  constructor(scene) {
    this.scene = scene;
    this.shards = [];
    this.cells = [];
    this.shardGeo = new THREE.OctahedronGeometry(0.6, 0);
    this.shardMat = new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0xff9d00, emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.25 });
    this.cellGeo = new THREE.IcosahedronGeometry(0.85, 0);
  }

  clear() {
    for (const s of this.shards) this.scene.remove(s.mesh);
    for (const c of this.cells) this.scene.remove(c.mesh);
    this.shards.length = 0;
    this.cells.length = 0;
  }

  dropShards(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.shardGeo, this.shardMat);
      mesh.position.set(x + (Math.random() - 0.5) * 1.6, y + (Math.random() - 0.5) * 1.6, z + (Math.random() - 0.5) * 1);
      mesh.scale.set(0.9, 1.45, 0.9);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeGlowTexture('rgba(255,201,60,0.8)', 'rgba(255,157,0,0.15)'),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      glow.scale.set(3.4, 3.4, 1);
      mesh.add(glow);
      this.scene.add(mesh);
      this.shards.push({
        mesh,
        glow,
        speed: 5 + Math.random() * 3,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        spin: (Math.random() - 0.5) * 4,
        age: 0,
      });
    }
  }

  dropCell(x, y, z, kind) {
    const def = CELL_KIND[kind];
    const mat = new THREE.MeshStandardMaterial({ color: def.color, emissive: def.color, emissiveIntensity: 1.1, metalness: 0.5, roughness: 0.3 });
    const mesh = new THREE.Mesh(this.cellGeo, mat);
    mesh.position.set(x, y, z);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.07, 8, 40),
      new THREE.MeshBasicMaterial({ color: def.ring, transparent: true, opacity: 0.85 }),
    );
    mesh.add(ring);
    this.scene.add(mesh);
    this.cells.push({ mesh, ring, kind, speed: 5, vx: 0, vy: 0, age: 0 });
    return this.cells[this.cells.length - 1];
  }

  // Magnet pulls shards toward the ship; everything drifts toward the
  // camera. Returns shards/cells that flew past, for cleanup.
  update(dt, shipX, shipY, magnetOn) {
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.age += dt;
      const pulse = 1 + Math.sin(s.age * 6) * 0.18;
      s.glow.scale.set(3.4 * pulse, 3.4 * pulse, 1);
      s.mesh.rotation.y += s.spin * dt;
      s.mesh.rotation.x += s.spin * 0.7 * dt;
      if (magnetOn) {
        const dx = shipX - s.mesh.position.x;
        const dy = shipY - s.mesh.position.y;
        const dz = 0 - s.mesh.position.z;
        const dist = Math.hypot(dx, dy, dz) || 1;
        if (dist < CONFIG.shardMagnetRadius) {
          const pull = 26 * (1 - dist / (CONFIG.shardMagnetRadius + 4));
          s.mesh.position.x += (dx / dist) * pull * dt;
          s.mesh.position.y += (dy / dist) * pull * dt;
          s.mesh.position.z += (dz / dist) * pull * dt;
        }
      }
      s.mesh.position.z += s.speed * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      if (s.mesh.position.z > CONFIG.despawnZ + 2 || s.age > 14) {
        this.scene.remove(s.mesh);
        this.shards.splice(i, 1);
      }
    }
    for (let i = this.cells.length - 1; i >= 0; i--) {
      const c = this.cells[i];
      c.age += dt;
      c.mesh.rotation.y += dt * 1.8;
      c.ring.rotation.x += dt * 2.4;
      c.mesh.position.z += c.speed * dt;
      if (c.mesh.position.z > CONFIG.despawnZ + 2 || c.age > 14) {
        this.scene.remove(c.mesh);
        this.cells.splice(i, 1);
      }
    }
  }

  removeShard(shard) {
    this.scene.remove(shard.mesh);
    const i = this.shards.indexOf(shard);
    if (i >= 0) this.shards.splice(i, 1);
  }

  removeCell(cell) {
    this.scene.remove(cell.mesh);
    const i = this.cells.indexOf(cell);
    if (i >= 0) this.cells.splice(i, 1);
  }
}
