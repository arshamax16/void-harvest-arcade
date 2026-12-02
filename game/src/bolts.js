// Blaster bolts: a small pool of glowing gold darts fired toward the aim
// point. Pooled so firing never allocates.
import { CFG } from './config.js';

export class BoltPool {
  constructor(scene, max) {
    this.scene = scene;
    this.max = max || 48;
    this.bolts = [];
    this.geo = new THREE.SphereGeometry(0.22, 8, 6);
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 32; glowCanvas.height = 32;
    const g = glowCanvas.getContext('2d');
    const grad = g.createRadialGradient(16, 16, 1, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,240,170,1)');
    grad.addColorStop(1, 'rgba(255,170,20,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    this.glowTex = new THREE.CanvasTexture(glowCanvas);
  }

  clear() {
    for (const b of this.bolts) this.scene.remove(b.mesh);
    this.bolts = [];
  }

  fire(x, y, angle) {
    if (this.bolts.length >= this.max) return false;
    const mesh = new THREE.Mesh(this.geo, this.mat);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(1.6, 1.6, 1);
    mesh.add(glow);
    mesh.scale.set(2.2, 0.7, 0.7);
    mesh.rotation.z = angle;
    mesh.position.set(x + Math.cos(angle) * 1.4, y + Math.sin(angle) * 1.4, 0.5);
    this.scene.add(mesh);
    this.bolts.push({
      mesh, glow, x: mesh.position.x, y: mesh.position.y,
      vx: Math.cos(angle) * CFG.bolt.speed, vy: Math.sin(angle) * CFG.bolt.speed,
      life: CFG.bolt.life,
    });
    return true;
  }

  update(dt) {
    for (const b of this.bolts) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.mesh.position.x = b.x;
      b.mesh.position.y = b.y;
      if (b.life <= 0) this.scene.remove(b.mesh);
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);
  }
}
