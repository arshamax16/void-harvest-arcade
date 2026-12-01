// VOID HARVEST — the 3D world: renderer, camera rig, lights, starfield,
// the glowing grid floor and the gate rings that stream past to sell the
// speed. Everything here is scenery; gameplay lives in the other files.
import { CONFIG } from './config.js';

function makeGlowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGridTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#05010d';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(0,229,255,0.55)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, 254, 254);
  g.strokeStyle = 'rgba(0,229,255,0.14)';
  g.lineWidth = 1;
  for (let i = 64; i < 256; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04010a);
    this.scene.fog = new THREE.FogExp2(0x0a0618, 0.011);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 260);
    this.camera.position.set(0, CONFIG.cameraY, CONFIG.cameraZ);

    const ambient = new THREE.AmbientLight(0x445577, 2.1);
    this.scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(6, 12, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x00e5ff, 0.9);
    rim.position.set(-8, -4, -6);
    this.scene.add(rim);
    this.shipLight = new THREE.PointLight(0x00e5ff, 1.4, 26);
    this.shipLight.position.set(0, 0, 2);
    this.scene.add(this.shipLight);

    this.buildStars();
    this.buildNebulae();
    this.buildFloor();
    this.buildRings();
    this.gateEvents = [];
    this.cameraShake = 0;

    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  buildStars() {
    const count = 900;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 220;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 2] = -Math.random() * 200 - 10;
      const pick = Math.random();
      if (pick < 0.6) c.setHex(0xffffff);
      else if (pick < 0.8) c.setHex(0x9fd8ff);
      else c.setHex(0xffc9a3);
      const b = 0.45 + Math.random() * 0.55;
      col[i * 3] = c.r * b;
      col[i * 3 + 1] = c.g * b;
      col[i * 3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.55, vertexColors: true, sizeAttenuation: true, fog: false });
    this.stars = new THREE.Points(geo, mat);
    this.scene.add(this.stars);
  }

  buildNebulae() {
    this.nebulae = [];
    const defs = [
      { color: ['rgba(124,58,237,0.55)', 'rgba(124,58,237,0.12)'], pos: [-38, 14, -150], scale: 90 },
      { color: ['rgba(0,229,255,0.4)', 'rgba(0,229,255,0.08)'], pos: [42, -12, -170], scale: 110 },
      { color: ['rgba(255,77,141,0.35)', 'rgba(255,77,141,0.06)'], pos: [8, 26, -190], scale: 80 },
    ];
    for (const d of defs) {
      const tex = makeGlowTexture(d.color[0], d.color[1]);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...d.pos);
      sprite.scale.set(d.scale, d.scale * 0.7, 1);
      this.scene.add(sprite);
      this.nebulae.push(sprite);
    }
  }

  buildFloor() {
    const geo = new THREE.PlaneGeometry(70, 260);
    const mat = new THREE.MeshBasicMaterial({ map: makeGridTexture(), transparent: true, opacity: 0.85 });
    this.floor = new THREE.Mesh(geo, mat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.set(0, -9.5, -110);
    this.scene.add(this.floor);
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 260),
      new THREE.MeshBasicMaterial({ map: makeGridTexture(), transparent: true, opacity: 0.35 }),
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 10.5, -110);
    this.scene.add(ceil);
    this.ceil = ceil;
  }

  buildRings() {
    this.rings = [];
    const geo = new THREE.TorusGeometry(7, 0.09, 8, 48);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00e5ff : 0xff4d8d, transparent: true, opacity: 0.3 });
      const ring = new THREE.Mesh(geo, mat);
      ring.position.set(0, 0.5, -26 - i * 14);
      ring.userData.armed = true;
      ring.userData.passed = false;
      this.scene.add(ring);
      this.rings.push(ring);
    }
  }

  addShake(amount) {
    this.cameraShake = Math.min(0.9, this.cameraShake + amount);
  }

  // dt: seconds; shipX/shipY: where the player is, so the camera trails
  // them; speed: how fast the world streams past this frame.
  update(dt, shipX, shipY, speed, time) {
    const tx = shipX * 0.32;
    const ty = CONFIG.cameraY + shipY * 0.28;
    this.camera.position.x += (tx - this.camera.position.x) * Math.min(1, dt * 5);
    this.camera.position.y += (ty - this.camera.position.y) * Math.min(1, dt * 5);
    this.camera.lookAt(shipX * 0.55, shipY * 0.55, -24);
    if (this.cameraShake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.7;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.7;
      this.cameraShake *= Math.pow(0.02, dt);
    }
    this.stars.position.z += speed * dt * 0.35;
    if (this.stars.position.z > 30) this.stars.position.z -= 40;
    for (const ring of this.rings) {
      const prevZ = ring.position.z;
      ring.position.z += speed * dt;
      ring.rotation.z += dt * 0.25;
      if (prevZ < 0 && ring.position.z >= 0 && ring.userData.armed) {
        ring.userData.armed = false;
        ring.userData.passed = true;
      }
      if (ring.position.z > 12) {
        ring.position.z -= 112;
        ring.userData.armed = true;
      }
      if (ring.userData.passed) {
        this.gateEvents.push({ x: 0, y: 0.5 });
        ring.userData.passed = false;
      }
    }
    const floorTex = this.floor.material.map;
    floorTex.offset.y -= (speed * dt) / 10;
    this.ceil.material.map.offset.y -= (speed * dt) / 10;
    this.shipLight.position.set(shipX, shipY, 2);
    this.shipLight.intensity = 1.3 + Math.sin(time * 6) * 0.15;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

export { makeGlowTexture };
