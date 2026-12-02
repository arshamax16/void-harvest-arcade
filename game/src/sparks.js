// Pooled explosion sparks and expanding shockwave rings. One Points cloud
// holds every spark; rings are a few additive torus meshes reused in turn.
export class SparkField {
  constructor(scene) {
    this.scene = scene;
    this.max = 420;
    this.positions = new Float32Array(this.max * 3);
    this.colors = new Float32Array(this.max * 3);
    this.vel = new Float32Array(this.max * 3);
    this.life = new Float32Array(this.max);
    this.head = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geo.setDrawRange(0, 0);
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.5, vertexColors: true, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.rings = [];
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1, 40),
        new THREE.MeshBasicMaterial({ color: 0xffc233, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      ring.visible = false;
      scene.add(ring);
      this.rings.push({ mesh: ring, t: 1, max: 1, size: 6 });
    }
    this._ringHead = 0;
    this.alive = 0;
  }

  clear() {
    this.life.fill(0);
    this.alive = 0;
    this.points.geometry.setDrawRange(0, 0);
    for (const r of this.rings) { r.mesh.visible = false; r.t = 1; }
  }

  burst(x, y, count, colorHex, speed) {
    const c = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = this.head;
      this.head = (this.head + 1) % this.max;
      const ang = Math.random() * Math.PI * 2;
      const spd = (2 + Math.random() * (speed || 9));
      this.positions[idx * 3] = x;
      this.positions[idx * 3 + 1] = y;
      this.positions[idx * 3 + 2] = 0.8;
      this.vel[idx * 3] = Math.cos(ang) * spd;
      this.vel[idx * 3 + 1] = Math.sin(ang) * spd;
      this.vel[idx * 3 + 2] = (Math.random() - 0.5) * 2;
      const shade = 0.7 + Math.random() * 0.5;
      this.colors[idx * 3] = Math.min(1, c.r * shade + 0.25);
      this.colors[idx * 3 + 1] = Math.min(1, c.g * shade);
      this.colors[idx * 3 + 2] = Math.min(1, c.b * shade);
      this.life[idx] = 0.5 + Math.random() * 0.5;
    }
    this.alive = this.max;
    this.points.geometry.setDrawRange(0, this.max);
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  ring(x, y, size, colorHex) {
    const r = this.rings[this._ringHead];
    this._ringHead = (this._ringHead + 1) % this.rings.length;
    r.mesh.position.set(x, y, 0.6);
    r.mesh.material.color.setHex(colorHex);
    r.t = 0; r.size = size || 7; r.max = 0.55;
    r.mesh.visible = true;
  }

  update(dt) {
    let any = false;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt;
      this.positions[i * 3] += this.vel[i * 3] * dt;
      this.positions[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.vel[i * 3] *= Math.pow(0.2, dt);
      this.vel[i * 3 + 1] *= Math.pow(0.2, dt);
      if (this.life[i] <= 0) this.positions[i * 3 + 2] = -100;
    }
    if (any) {
      this.points.geometry.attributes.position.needsUpdate = true;
    } else {
      this.points.geometry.setDrawRange(0, 0);
    }
    for (const r of this.rings) {
      if (r.t >= 1) { r.mesh.visible = false; continue; }
      r.t += dt / r.max;
      const k = Math.min(1, r.t);
      r.mesh.scale.setScalar(0.5 + k * r.size);
      r.mesh.material.opacity = (1 - k) * 0.85;
    }
  }
}
