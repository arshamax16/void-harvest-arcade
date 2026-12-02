// The living belt: tumbling basalt rocks veined with gold, grouped into
// constellations joined by visible pulsing gold links. Shooting a rock
// fractures it; finishing a whole constellation triggers a GOLD RUSH.
import { CFG } from './config.js';

function makeVeinTextures() {
  // One canvas for the rock face, one for the glowing veins (emissive map).
  const face = document.createElement('canvas');
  face.width = 256; face.height = 256;
  const g = face.getContext('2d');
  const em = document.createElement('canvas');
  em.width = 256; em.height = 256;
  const e = em.getContext('2d');
  g.fillStyle = '#241a10';
  g.fillRect(0, 0, 256, 256);
  e.fillStyle = '#000000';
  e.fillRect(0, 0, 256, 256);
  // Speckled basalt.
  for (let i = 0; i < 900; i++) {
    const v = 18 + Math.random() * 42;
    g.fillStyle = `rgb(${v + 14},${v * 0.72 | 0},${v * 0.4 | 0})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  // Gold veins: random-walk cracks, drawn on both canvases.
  for (let v = 0; v < 7; v++) {
    let x = Math.random() * 256, y = Math.random() * 256;
    let ang = Math.random() * Math.PI * 2;
    const pts = [[x, y]];
    for (let s = 0; s < 14; s++) {
      ang += (Math.random() - 0.5) * 1.1;
      x += Math.cos(ang) * 14;
      y += Math.sin(ang) * 14;
      pts.push([x, y]);
    }
    for (const [ctx, color, width] of [[e, '#ffae1f', 5], [g, '#c98a1e', 3]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    // A bright nugget where the vein starts.
    e.fillStyle = '#ffd75e';
    e.beginPath(); e.arc(pts[0][0], pts[0][1], 4, 0, Math.PI * 2); e.fill();
    g.fillStyle = '#ffe9a0';
    g.beginPath(); g.arc(pts[0][0], pts[0][1], 3, 0, Math.PI * 2); g.fill();
  }
  return {
    map: new THREE.CanvasTexture(face),
    emissiveMap: new THREE.CanvasTexture(em),
  };
}

export class RockField {
  constructor(scene) {
    this.scene = scene;
    this.rocks = [];
    this.links = new Map(); // linkId -> { rocks: [], line: THREE.Line }
    this.nextLinkId = 1;
    this.textures = [makeVeinTextures(), makeVeinTextures(), makeVeinTextures()];
    this.largeGeo = new THREE.IcosahedronGeometry(1, 1);
    this.smallGeo = new THREE.IcosahedronGeometry(1, 0);
    this._time = 0;
  }

  clear() {
    for (const r of this.rocks) this.scene.remove(r.mesh);
    this.rocks = [];
    for (const [, link] of this.links) {
      this.scene.remove(link.line);
      link.line.geometry.dispose();
    }
    this.links.clear();
  }

  get aliveCount() {
    return this.rocks.length;
  }

  // Spawn one constellation: a cluster of rocks joined by a gold link.
  spawnConstellation(cx, cy, count, speedMul) {
    const linkId = this.nextLinkId++;
    const members = [];
    const spread = 5 + Math.random() * 3;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.8;
      const rad = 1.5 + Math.random() * spread;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      const large = Math.random() < 0.45;
      members.push(this._spawnRock(x, y, large, speedMul, linkId));
    }
    // Link lines: a ring through the members in spawn order.
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 2 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: 0xffb020, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    line.frustumCulled = false;
    this.scene.add(line);
    this.links.set(linkId, { rocks: members, line });
    return members;
  }

  _spawnRock(x, y, large, speedMul, linkId) {
    const tex = this.textures[Math.floor(Math.random() * this.textures.length)];
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map, emissiveMap: tex.emissiveMap, emissive: 0xff9a1a,
      emissiveIntensity: 0.85, roughness: 0.9, metalness: 0.25,
    });
    const radius = large ? CFG.rock.largeRadius : CFG.rock.smallRadius;
    const mesh = new THREE.Mesh(large ? this.largeGeo : this.smallGeo, mat);
    mesh.scale.setScalar(radius * (0.85 + Math.random() * 0.3));
    mesh.position.set(x, y, -1 - Math.random() * 2);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    this.scene.add(mesh);
    const ang = Math.random() * Math.PI * 2;
    const spd = (CFG.rock.driftMin + Math.random() * (CFG.rock.driftMax - CFG.rock.driftMin)) * speedMul;
    const rock = {
      mesh, x, y, radius, large, linkId,
      hp: large ? CFG.rock.largeHp : CFG.rock.smallHp,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      spin: (Math.random() - 0.5) * 1.4,
      spinAxis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
      dead: false,
    };
    this.rocks.push(rock);
    return rock;
  }

  // A large rock hit once cracks into two small rocks (same constellation).
  splitRock(rock, speedMul) {
    const kids = [];
    for (let i = 0; i < 2; i++) {
      const k = this._spawnRock(rock.x + (Math.random() - 0.5) * 2, rock.y + (Math.random() - 0.5) * 2, false, speedMul, rock.linkId);
      const link = this.links.get(rock.linkId);
      if (link) link.rocks.push(k);
      kids.push(k);
    }
    return kids;
  }

  removeRock(rock) {
    rock.dead = true;
    this.scene.remove(rock.mesh);
    rock.mesh.material.dispose();
    this.rocks = this.rocks.filter((r) => r !== rock);
    const link = this.links.get(rock.linkId);
    if (link) {
      link.rocks = link.rocks.filter((r) => r !== rock);
      if (link.rocks.length === 0) {
        this.scene.remove(link.line);
        link.line.geometry.dispose();
        this.links.delete(rock.linkId);
      }
    }
  }

  update(dt, bounds) {
    this._time += dt;
    for (const r of this.rocks) {
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (r.x > bounds.x + 3) r.vx = -Math.abs(r.vx);
      if (r.x < -bounds.x - 3) r.vx = Math.abs(r.vx);
      if (r.y > bounds.y + 3) r.vy = -Math.abs(r.vy);
      if (r.y < -bounds.y - 3) r.vy = Math.abs(r.vy);
      r.mesh.position.x = r.x;
      r.mesh.position.y = r.y;
      r.mesh.rotateOnAxis(r.spinAxis, r.spin * dt);
    }
    // Link lines follow their rocks and pulse. A constellation whose
    // members have drifted far apart fades its links out, so long lines
    // never slash across the whole screen.
    const pulse = 0.45 + Math.sin(this._time * 4) * 0.3;
    for (const [, link] of this.links) {
      const pos = link.line.geometry.attributes.position.array;
      const n = link.rocks.length;
      let maxDist = 0;
      for (let i = 0; i < n; i++) {
        const a = link.rocks[i];
        const b = link.rocks[(i + 1) % n];
        maxDist = Math.max(maxDist, Math.hypot(a.x - b.x, a.y - b.y));
        pos[i * 6] = a.x; pos[i * 6 + 1] = a.y; pos[i * 6 + 2] = -0.5;
        pos[i * 6 + 3] = b.x; pos[i * 6 + 4] = b.y; pos[i * 6 + 5] = -0.5;
      }
      link.line.geometry.setDrawRange(0, n * 2);
      link.line.geometry.attributes.position.needsUpdate = true;
      const spreadFade = Math.max(0.12, Math.min(1, 1.35 - maxDist / 28));
      link.line.material.opacity = pulse * spreadFade;
    }
  }
}
