// The harvester ship: a gold-trimmed dart with a glowing engine, a
// cockpit dome and twin side scoops. Flies on thrust with drag, faces the
// mouse aim, and banks into its turns.
export class Ship {
  constructor(scene) {
    this.group = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xd8a020, metalness: 0.85, roughness: 0.3, emissive: 0x332200, emissiveIntensity: 0.5 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b2118, metalness: 0.7, roughness: 0.45 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x7fe7ff, metalness: 0.2, roughness: 0.1, emissive: 0x2a7a99, emissiveIntensity: 0.9 });

    // Hull: a flattened cone pointing +X, the nose.
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.9, 6), gold);
    nose.rotation.z = -Math.PI / 2;
    nose.rotation.x = Math.PI / 6;
    nose.position.x = 0.9;
    nose.scale.y = 0.55;
    this.group.add(nose);
    // Body block.
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.9), dark);
    body.position.x = -0.35;
    this.group.add(body);
    // Cockpit dome.
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), glass);
    dome.scale.set(1.2, 0.8, 0.9);
    dome.position.set(0.25, 0.28, 0);
    this.group.add(dome);
    // Swept wings with gold tips.
    const wingGeo = new THREE.BoxGeometry(0.9, 0.12, 1.5);
    const wingL = new THREE.Mesh(wingGeo, dark);
    wingL.position.set(-0.75, 0, 0.95);
    wingL.rotation.y = 0.5;
    this.group.add(wingL);
    const wingR = new THREE.Mesh(wingGeo, dark);
    wingR.position.set(-0.75, 0, -0.95);
    wingR.rotation.y = -0.5;
    this.group.add(wingR);
    const tipGeo = new THREE.BoxGeometry(0.22, 0.14, 0.3);
    const tipL = new THREE.Mesh(tipGeo, gold);
    tipL.position.set(-1.15, 0, 1.35);
    this.group.add(tipL);
    const tipR = new THREE.Mesh(tipGeo, gold);
    tipR.position.set(-1.15, 0, -1.35);
    this.group.add(tipR);
    // Twin scoop prongs at the nose (the harvester mouth).
    const prongGeo = new THREE.BoxGeometry(0.9, 0.1, 0.12);
    const prongL = new THREE.Mesh(prongGeo, gold);
    prongL.position.set(1.55, 0, 0.55);
    this.group.add(prongL);
    const prongR = new THREE.Mesh(prongGeo, gold);
    prongR.position.set(1.55, 0, -0.55);
    this.group.add(prongR);

    // Engine flame: additive cone that stretches with thrust.
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.4, 8), flameMat);
    this.flame.rotation.z = Math.PI / 2;
    this.flame.position.x = -1.5;
    this.group.add(this.flame);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    this.flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8), coreMat);
    this.flameCore.rotation.z = Math.PI / 2;
    this.flameCore.position.x = -1.35;
    this.group.add(this.flameCore);

    // Shield bubble, hidden until a shield is banked. Kept faint so the
    // ship always reads through it.
    const bubbleMat = new THREE.MeshBasicMaterial({ color: 0x7fe7ff, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.7, 18, 12), bubbleMat);
    this.bubble.visible = false;
    this.group.add(this.bubble);

    scene.add(this.group);
    // The ship is the hero: scale it up so it reads at a glance.
    this.group.scale.setScalar(1.3);
    this.x = 0; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.angle = 0;
    this.thrusting = false;
    this.invuln = 0;
    this._blink = 0;
  }

  reset() {
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.angle = 0; this.invuln = 0;
  }

  setShield(on) {
    this.bubble.visible = on;
  }

  update(dt, input, aimX, aimY, cfg, bounds) {
    const ax = input.thrustX, ay = input.thrustY;
    this.thrusting = ax !== 0 || ay !== 0;
    if (this.thrusting) {
      const len = Math.hypot(ax, ay) || 1;
      this.vx += (ax / len) * cfg.accel * dt;
      this.vy += (ay / len) * cfg.accel * dt;
    }
    const drag = Math.pow(cfg.drag, dt * 60);
    this.vx *= drag; this.vy *= drag;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > cfg.maxSpeed) {
      this.vx = (this.vx / speed) * cfg.maxSpeed;
      this.vy = (this.vy / speed) * cfg.maxSpeed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Soft arena bounds: bounce back in.
    if (this.x > bounds.x) { this.x = bounds.x; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.x < -bounds.x) { this.x = -bounds.x; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.y > bounds.y) { this.y = bounds.y; this.vy = -Math.abs(this.vy) * 0.5; }
    if (this.y < -bounds.y) { this.y = -bounds.y; this.vy = Math.abs(this.vy) * 0.5; }
    // Face the aim point; bank into lateral motion.
    const target = Math.atan2(aimY - this.y, aimX - this.x);
    let diff = target - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, dt * 14);
    const bank = Math.max(-0.5, Math.min(0.5, (this.vx * Math.sin(this.angle) - this.vy * Math.cos(this.angle)) * 0.03));
    this.group.position.set(this.x, this.y, 0);
    this.group.rotation.set(0, 0, this.angle);
    this.group.rotation.x = bank;
    // Flame stretches with thrust, flickers.
    const flameLen = this.thrusting ? 1.0 + Math.random() * 0.35 : 0.35;
    this.flame.scale.set(flameLen, 1, 1);
    this.flameCore.scale.set(flameLen * 0.8, 1, 1);
    this.flame.material.opacity = this.thrusting ? 0.85 : 0.3;
    // Invulnerability blink.
    if (this.invuln > 0) {
      this.invuln -= dt;
      this._blink += dt;
      this.group.visible = Math.floor(this._blink * 14) % 2 === 0;
    } else {
      this.group.visible = true;
    }
  }
}
