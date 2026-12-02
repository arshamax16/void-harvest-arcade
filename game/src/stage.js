// The stage: renderer, camera rig, and the amber "gold rush" void itself —
// a deep brown-black sky, a huge warm sun-glow, drifting gold dust, and
// soft volumetric-style light shafts. Nothing here knows about gameplay.
export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x140b02);
    this.scene.fog = new THREE.FogExp2(0x1a0e03, 0.016);
    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 0, 30);
    this.camera.lookAt(0, 0, 0);
    this.shake = 0;
    this._time = 0;

    // Warm key light (the gold sun, up-left) + cool amber fill + ship light.
    const sun = new THREE.DirectionalLight(0xffb347, 1.5);
    sun.position.set(-14, 18, 12);
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xff7a1a, 0.55);
    fill.position.set(12, -10, 8);
    this.scene.add(fill);
    this.scene.add(new THREE.AmbientLight(0x40260a, 1.3));
    this.shipLight = new THREE.PointLight(0xffc233, 1.4, 26, 1.6);
    this.shipLight.position.set(0, 0, 4);
    this.scene.add(this.shipLight);
    // Flash light for GOLD RUSH bursts and hits.
    this.flash = new THREE.PointLight(0xffe066, 0, 60, 1.2);
    this.flash.position.set(0, 0, 6);
    this.scene.add(this.flash);

    this._buildSunGlow();
    this._buildStars();
    this._buildDust();
    this._buildShafts();

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // A big soft radial sprite: the distant gold sun the whole belt orbits.
  _glowTexture(inner, outer) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.35, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  _buildSunGlow() {
    const tex = this._glowTexture('rgba(255,220,130,0.95)', 'rgba(255,140,20,0.45)');
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.sunGlow = new THREE.Sprite(mat);
    this.sunGlow.scale.set(64, 64, 1);
    this.sunGlow.position.set(-34, 22, -42);
    this.scene.add(this.sunGlow);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(120, 120, 1);
    halo.position.copy(this.sunGlow.position);
    this.scene.add(halo);
  }

  _buildStars() {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const gold = new THREE.Color(0xffd98a);
    const pale = new THREE.Color(0xfff3d0);
    const ember = new THREE.Color(0xff9a3c);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 190;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 110;
      pos[i * 3 + 2] = -20 - Math.random() * 55;
      const c = Math.random() < 0.55 ? gold : (Math.random() < 0.5 ? pale : ember);
      const b = 0.35 + Math.random() * 0.65;
      col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.9 }));
    this.scene.add(this.stars);
  }

  // Slow-drifting gold dust motes between camera and playfield.
  _buildDust() {
    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 55;
      pos[i * 3 + 2] = -6 - Math.random() * 18;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const tex = this._glowTexture('rgba(255,200,90,1)', 'rgba(255,160,30,0.4)');
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.5, map: tex, transparent: true, opacity: 0.55,
      color: 0xffc860, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.scene.add(this.dust);
  }

  // Wide translucent shafts slanting down from the sun — volumetric feel.
  _buildShafts() {
    const geo = new THREE.PlaneGeometry(10, 90);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffb347, transparent: true, opacity: 0.05,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.shafts = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.material.opacity = 0.035 + i * 0.012;
      m.position.set(-26 + i * 22, 8, -30 - i * 4);
      m.rotation.z = 0.5;
      this.scene.add(m);
      this.shafts.push(m);
    }
  }

  addShake(amount) {
    this.shake = Math.min(this.shake + amount, 1.2);
  }

  burstFlash(x, y, strength) {
    this.flash.position.set(x, y, 6);
    this.flash.intensity = strength;
  }

  update(dt, focusX, focusY) {
    this._time += dt;
    // Camera drifts toward the ship, with decaying trauma shake.
    const tx = focusX * 0.22, ty = focusY * 0.22;
    this.camera.position.x += (tx - this.camera.position.x) * Math.min(1, dt * 2.2);
    this.camera.position.y += (ty - this.camera.position.y) * Math.min(1, dt * 2.2);
    if (this.shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 1.4;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 1.4;
      this.shake *= Math.pow(0.02, dt);
    } else this.shake = 0;
    this.camera.lookAt(this.camera.position.x * 0.6, this.camera.position.y * 0.6, 0);
    this.shipLight.position.x = focusX;
    this.shipLight.position.y = focusY;
    this.flash.intensity *= Math.pow(0.001, dt);
    // Sun breathes slowly; dust drifts.
    const s = 62 + Math.sin(this._time * 0.35) * 3;
    this.sunGlow.scale.set(s, s, 1);
    this.dust.rotation.z = Math.sin(this._time * 0.05) * 0.02;
    this.dust.position.y = Math.sin(this._time * 0.11) * 0.6;
    this.stars.position.y = Math.sin(this._time * 0.07) * 0.4;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  // World position of a screen point (mouse aim): unproject through camera.
  screenToWorld(px, py) {
    const ndc = new THREE.Vector3(
      (px / window.innerWidth) * 2 - 1,
      -(py / window.innerHeight) * 2 + 1,
      0.5,
    );
    ndc.unproject(this.camera);
    const dir = ndc.sub(this.camera.position).normalize();
    const dist = -this.camera.position.z / dir.z;
    return { x: this.camera.position.x + dir.x * dist, y: this.camera.position.y + dir.y * dist };
  }
}
