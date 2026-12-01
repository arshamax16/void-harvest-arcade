// VOID HARVEST — asteroids: tumbling rock that streams in from deep space
// toward the camera. Big ones split into two small ones when shot. A rock
// that slips past close to the ship pays a graze bonus instead of a hit.
import { CONFIG } from './config.js';

const ROCK_COLORS = [0x8a6f5c, 0x7d7468, 0x6b5d4f, 0x93765e];

export class AsteroidField {
  constructor(scene) {
    this.scene = scene;
    this.rocks = [];
    this.rockGeo = new THREE.IcosahedronGeometry(1, 0);
    this.rockGeoDetail = new THREE.IcosahedronGeometry(1, 1);
    this.wireGeo = new THREE.IcosahedronGeometry(1.02, 0);
    this.spawnTimer = 0;
  }

  clear() {
    for (const r of this.rocks) this.scene.remove(r.mesh);
    this.rocks.length = 0;
    this.spawnTimer = 0;
  }

  spawnOne(scale, x, y, z, speed, wave) {
    const mat = new THREE.MeshStandardMaterial({
      color: ROCK_COLORS[Math.floor(Math.random() * ROCK_COLORS.length)],
      flatShading: true,
      roughness: 0.95,
      metalness: 0.05,
      emissive: 0x2a0f05,
      emissiveIntensity: 1,
    });
    const geo = scale > 1.5 ? this.rockGeoDetail : this.rockGeo;
    const mesh = new THREE.Mesh(geo, mat);
    const wire = new THREE.Mesh(
      this.wireGeo,
      new THREE.MeshBasicMaterial({ color: 0xff6b35, wireframe: true, transparent: true, opacity: 0.22 }),
    );
    mesh.add(wire);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    this.scene.add(mesh);
    const rock = {
      mesh,
      wire,
      scale,
      speed,
      vx: (Math.random() - 0.5) * 2.4,
      vy: (Math.random() - 0.5) * 1.6,
      tumble: new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6),
      grazed: false,
      passed: false,
    };
    this.rocks.push(rock);
    return rock;
  }

  spawnWaveRock(wave) {
    const speed = Math.min(
      CONFIG.asteroidMaxSpeed,
      CONFIG.asteroidBaseSpeed + (wave - 1) * CONFIG.asteroidSpeedPerWave + Math.random() * 2,
    );
    const scale = CONFIG.asteroidMinScale + Math.random() * (CONFIG.asteroidMaxScale - CONFIG.asteroidMinScale);
    const x = (Math.random() - 0.5) * 2 * (CONFIG.arenaHalfWidth + 3);
    const y = (Math.random() - 0.5) * 2 * (CONFIG.arenaHalfHeight + 3);
    return this.spawnOne(scale, x, y, CONFIG.spawnZ - Math.random() * 12, speed, wave);
  }

  // dt seconds; wave: current wave; returns nothing — spawning only.
  update(dt, wave) {
    this.elapsed = (this.elapsed || 0) + dt;
    const interval = Math.max(
      CONFIG.asteroidMinInterval,
      CONFIG.asteroidBaseInterval - (wave - 1) * 0.07,
    );
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnWaveRock(wave);
      if (wave >= 3 && Math.random() < 0.3) this.spawnWaveRock(wave);
      this.spawnTimer = interval * (0.7 + Math.random() * 0.6);
    }
    for (const r of this.rocks) {
      r.mesh.position.z += r.speed * dt;
      r.mesh.position.x += r.vx * dt;
      r.mesh.position.y += r.vy * dt;
      r.mesh.rotation.x += r.tumble.x * dt;
      r.mesh.rotation.y += r.tumble.y * dt;
      r.mesh.rotation.z += r.tumble.z * dt;
      // Depth cue: a rock close to the ship plane glows hotter, so danger
      // reads before the rock is on top of you.
      const danger = THREE.MathUtils.clamp((r.mesh.position.z + 28) / 22, 0, 1);
      const pulse = 0.85 + 0.15 * Math.sin(this.elapsed * 8);
      r.wire.material.opacity = 0.22 + danger * 0.5 * pulse;
      r.mesh.material.emissiveIntensity = 1 + danger * 1.2;
    }
  }

  removeRock(rock) {
    this.scene.remove(rock.mesh);
    rock.mesh.material.dispose();
    const i = this.rocks.indexOf(rock);
    if (i >= 0) this.rocks.splice(i, 1);
  }

  // Remove rocks that flew past the camera; report them so the caller can
  // score grazes. Returns the rocks that left, still in flight order.
  sweepPassed() {
    const left = [];
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i];
      if (r.mesh.position.z > CONFIG.despawnZ) {
        left.push(r);
        this.removeRock(r);
      }
    }
    return left;
  }

  split(rock, wave) {
    const kids = [];
    if (rock.scale >= CONFIG.asteroidSplitScale) {
      for (let k = 0; k < 2; k++) {
        const child = this.spawnOne(
          rock.scale * 0.55,
          rock.mesh.position.x + (Math.random() - 0.5) * 1.2,
          rock.mesh.position.y + (Math.random() - 0.5) * 1.2,
          rock.mesh.position.z + 0.5,
          Math.min(CONFIG.asteroidMaxSpeed, rock.speed * 1.15),
          wave,
        );
        child.vx = (Math.random() - 0.5) * 6;
        child.vy = (Math.random() - 0.5) * 4;
        kids.push(child);
      }
    }
    return kids;
  }
}
