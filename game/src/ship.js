// VOID HARVEST — the player's harvester ship: built from primitives, a
// dart nose, swept wings and a cyan engine glow. Movement is acceleration
// based with banking, so it feels weighty but answers in the same frame.
import { CONFIG } from './config.js';
import { makeGlowTexture } from './world.js';

export class Ship {
  constructor(scene) {
    this.group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x2b3a55, metalness: 0.75, roughness: 0.35, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00b8d4, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.6, roughness: 0.5, flatShading: true });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.7, 6), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -0.9;
    this.group.add(nose);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 1.5), hullMat);
    body.position.z = 0.15;
    this.group.add(body);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), trimMat);
    cockpit.scale.set(1, 0.55, 1.6);
    cockpit.position.set(0, 0.24, -0.15);
    this.group.add(cockpit);

    const wingGeo = new THREE.BoxGeometry(1.5, 0.09, 0.85);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, darkMat);
      wing.position.set(side * 1.05, -0.05, 0.55);
      wing.rotation.z = side * -0.16;
      this.group.add(wing);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.8), trimMat);
      tip.position.set(side * 1.82, -0.17, 0.55);
      this.group.add(tip);
    }

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.7), darkMat);
    fin.position.set(0, 0.32, 0.62);
    this.group.add(fin);

    const glowTex = makeGlowTexture('rgba(255,255,255,0.95)', 'rgba(255,255,255,0.2)');
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.engineGlow = new THREE.Sprite(glowMat);
    this.engineGlow.scale.set(1.5, 1.5, 1);
    this.engineGlow.position.set(0, 0, 1.15);
    this.group.add(this.engineGlow);

    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    this.group.position.set(0, 0, CONFIG.shipZ);
    this.group.scale.setScalar(1.25);
    scene.add(this.group);

    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.bank = 0;
    this.invulnerableUntil = 0;
    this.blink = 0;
    this.alive = true;
  }

  reset() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.bank = 0;
    this.alive = true;
    this.group.visible = true;
    this.group.position.set(0, 0, CONFIG.shipZ);
  }

  hide() {
    this.alive = false;
    this.group.visible = false;
  }

  grantInvulnerability(seconds, now) {
    this.invulnerableUntil = now + seconds;
  }

  isInvulnerable(now) {
    return now < this.invulnerableUntil;
  }

  // axis: {x, y} from the input tracker, dt seconds, now seconds.
  update(axis, dt, now, overdrive) {
    const ax = axis.x * CONFIG.shipAccel;
    const ay = axis.y * CONFIG.shipAccel;
    this.vx += ax * dt;
    this.vy += ay * dt;
    const damp = Math.exp(-dt * 7.5);
    if (axis.x === 0) this.vx *= damp;
    if (axis.y === 0) this.vy *= damp;
    const sp = CONFIG.shipSpeed;
    this.vx = Math.max(-sp, Math.min(sp, this.vx));
    this.vy = Math.max(-sp, Math.min(sp, this.vy));
    this.x = Math.max(-CONFIG.arenaHalfWidth, Math.min(CONFIG.arenaHalfWidth, this.x + this.vx * dt));
    this.y = Math.max(-CONFIG.arenaHalfHeight, Math.min(CONFIG.arenaHalfHeight, this.y + this.vy * dt));
    if (this.x <= -CONFIG.arenaHalfWidth || this.x >= CONFIG.arenaHalfWidth) this.vx = 0;
    if (this.y <= -CONFIG.arenaHalfHeight || this.y >= CONFIG.arenaHalfHeight) this.vy = 0;

    this.group.position.set(this.x, this.y, CONFIG.shipZ);
    const targetBank = -this.vx * 0.028;
    this.bank += (targetBank - this.bank) * Math.min(1, dt * 10);
    this.group.rotation.z = this.bank;
    this.group.rotation.x = -this.vy * 0.012;
    const flicker = 1.25 + Math.sin(now * 31) * 0.2 + (overdrive ? 0.5 : 0);
    this.engineGlow.scale.set(flicker, flicker, 1);
    this.engineGlow.material.color.setHex(overdrive ? 0xff8c1a : 0x00e5ff);

    if (this.isInvulnerable(now)) {
      this.blink += dt;
      this.group.visible = Math.floor(this.blink * 12) % 2 === 0;
    } else {
      this.group.visible = this.alive;
    }
  }

  setShieldVisible(on) {
    this.shieldMesh.visible = on;
  }
}
