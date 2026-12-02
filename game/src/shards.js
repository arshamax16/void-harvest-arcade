// Gold shards and power cells. Shards burst out of fractured rocks, drift
// and twinkle, and fly to the ship when close (or when the magnet cell is
// on). Cells are the gamble: Magnet pulls shards in, Overdrive doubles
// score but drops your shield, Shield banks a free hit.
import { CFG } from './config.js';

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,230,140,1)');
  grad.addColorStop(0.4, 'rgba(255,170,40,0.55)');
  grad.addColorStop(1, 'rgba(255,140,10,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class ShardField {
  constructor(scene) {
    this.scene = scene;
    this.shards = [];
    this.cells = [];
    this.glowTex = makeGlowTexture();
    this.geo = new THREE.TetrahedronGeometry(0.42);
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffc233 });
    this.cellGeos = {
      magnet: new THREE.OctahedronGeometry(0.8),
      overdrive: new THREE.OctahedronGeometry(0.8),
      shield: new THREE.OctahedronGeometry(0.8),
    };
    this.cellMats = {
      magnet: new THREE.MeshBasicMaterial({ color: 0x7fe7ff }),
      overdrive: new THREE.MeshBasicMaterial({ color: 0xff5c1f }),
      shield: new THREE.MeshBasicMaterial({ color: 0x9dff7f }),
    };
  }

  clear() {
    for (const s of this.shards) this._removeShardVisual(s);
    for (const c of this.cells) this.scene.remove(c.mesh);
    this.shards = [];
    this.cells = [];
  }

  burst(x, y, count, speedMul) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (1 + Math.random() * 3.5) * (speedMul || 1);
      this.spawn(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd);
    }
  }

  spawn(x, y, vx, vy) {
    const mesh = new THREE.Mesh(this.geo, this.mat);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(1.8, 1.8, 1);
    mesh.add(glow);
    mesh.position.set(x, y, 0.5);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    this.scene.add(mesh);
    const shard = {
      mesh, glow, x, y, vx, vy,
      spin: (Math.random() - 0.5) * 6,
      life: CFG.shard.life,
      twinkle: Math.random() * Math.PI * 2,
    };
    this.shards.push(shard);
    return shard;
  }

  dropCell(x, y) {
    const kinds = ['magnet', 'overdrive', 'shield'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const mesh = new THREE.Mesh(this.cellGeos[kind], this.cellMats[kind]);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, transparent: true, opacity: 0.9, color: 0xffffff,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(3.2, 3.2, 1);
    mesh.add(glow);
    mesh.position.set(x, y, 0.5);
    this.scene.add(mesh);
    const cell = { mesh, kind, x, y, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, life: 12, spin: 1.5 };
    this.cells.push(cell);
    return cell;
  }

  _removeShardVisual(s) {
    this.scene.remove(s.mesh);
    s.glow.material.dispose();
  }

  update(dt, shipX, shipY, magnetOn) {
    // Shards: drift, twinkle, magnet-pull, collect.
    const collected = [];
    for (const s of this.shards) {
      s.life -= dt;
      const dx = shipX - s.x, dy = shipY - s.y;
      const d = Math.hypot(dx, dy);
      const pullR = magnetOn ? CFG.shard.magnetRadius : CFG.shard.collectRadius;
      if (d < pullR) {
        const pull = magnetOn ? CFG.shard.magnetPull : 10;
        s.vx += (dx / (d || 1)) * pull * dt * 4;
        s.vy += (dy / (d || 1)) * pull * dt * 4;
      }
      s.vx *= Math.pow(0.6, dt);
      s.vy *= Math.pow(0.6, dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.mesh.position.x = s.x;
      s.mesh.position.y = s.y;
      s.mesh.rotation.x += s.spin * dt;
      s.mesh.rotation.y += s.spin * 0.7 * dt;
      s.twinkle += dt * 5;
      s.glow.material.opacity = 0.55 + Math.sin(s.twinkle) * 0.35;
      if (d < CFG.shard.collectRadius * 0.9 || s.life <= 0) {
        if (d < CFG.shard.collectRadius * 0.9) collected.push(s);
        this._removeShardVisual(s);
      }
    }
    if (collected.length) this.shards = this.shards.filter((s) => !collected.includes(s));
    // Cells drift slowly and spin.
    for (const c of this.cells) {
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.mesh.position.x = c.x;
      c.mesh.position.y = c.y;
      c.mesh.rotation.y += c.spin * dt;
      c.mesh.rotation.x += c.spin * 0.6 * dt;
      const blink = c.life < 3 ? (Math.floor(c.life * 6) % 2 === 0 ? 1 : 0.2) : 1;
      c.mesh.visible = blink === 1;
      if (c.life <= 0) this.scene.remove(c.mesh);
    }
    this.cells = this.cells.filter((c) => c.life > 0);
    return collected;
  }
}
