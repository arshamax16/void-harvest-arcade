// VOID HARVEST — the blaster: a pool of glowing bolts fired toward the
// mouse aim point. Bolts are cheap meshes reused forever, never allocated
// in the hot loop.
import { CONFIG } from './config.js';

export class BulletPool {
  constructor(scene) {
    this.scene = scene;
    this.bullets = [];
    this.geo = new THREE.SphereGeometry(0.22, 8, 6);
    this.mat = new THREE.MeshBasicMaterial({ color: 0x7df9ff });
    this.glowMat = new THREE.SpriteMaterial({
      map: null,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(180,250,255,1)');
    grad.addColorStop(0.4, 'rgba(0,229,255,0.5)');
    grad.addColorStop(1, 'rgba(0,229,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.glowMat.map = new THREE.CanvasTexture(c);
    for (let i = 0; i < 48; i++) {
      const mesh = new THREE.Mesh(this.geo, this.mat);
      const glow = new THREE.Sprite(this.glowMat);
      glow.scale.set(1.6, 1.6, 1);
      mesh.add(glow);
      mesh.visible = false;
      this.scene.add(mesh);
      this.bullets.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, active: false });
    }
    this.cursor = 0;
  }

  fire(fromX, fromY, fromZ, dirX, dirY, dirZ) {
    const b = this.bullets[this.cursor];
    this.cursor = (this.cursor + 1) % this.bullets.length;
    b.active = true;
    b.life = CONFIG.bulletLife;
    b.mesh.visible = true;
    b.mesh.position.set(fromX, fromY, fromZ);
    const len = Math.hypot(dirX, dirY, dirZ) || 1;
    b.vx = (dirX / len) * CONFIG.bulletSpeed;
    b.vy = (dirY / len) * CONFIG.bulletSpeed;
    b.vz = (dirZ / len) * CONFIG.bulletSpeed;
    b.mesh.scale.set(1, 1, 2.6);
  }

  update(dt) {
    for (const b of this.bullets) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0 || b.mesh.position.z < -120) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
    }
  }

  deactivate(bullet) {
    bullet.active = false;
    bullet.mesh.visible = false;
  }

  clear() {
    for (const b of this.bullets) {
      b.active = false;
      b.mesh.visible = false;
    }
  }
}
