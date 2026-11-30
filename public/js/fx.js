// 云水堂特效 —— 香烟袅袅 / 殿内浮尘 / 载愿天灯

import { makeRadialTexture, KAI } from './scene.js';

export class Smoke {
  constructor(THREE, scene, tex) {
    this.THREE = THREE;
    this.scene = scene;
    this.tex = tex || makeRadialTexture('rgba(200,195,185,1)');
    this.pool = [];
    this.active = [];
    for (let i = 0; i < 80; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex, transparent: true, opacity: 0, depthWrite: false,
      }));
      s.visible = false;
      scene.add(s);
      this.pool.push(s);
    }
    this.emitters = []; // { x,y,z, rate, acc, life, until }
  }

  /** rate: 每秒支数；life: 发射器存活秒数（缺省永久） */
  addEmitter(x, y, z, rate = 0.8, life = Infinity) {
    this.emitters.push({ x, y, z, rate, acc: 0, until: life === Infinity ? Infinity : performance.now() / 1000 + life });
  }

  update(dt, t) {
    const now = performance.now() / 1000;
    this.emitters = this.emitters.filter((e) => e.until > now);
    for (const e of this.emitters) {
      e.acc += dt * e.rate;
      while (e.acc >= 1) { this._spawn(e.x, e.y, e.z); e.acc -= 1; }
    }
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) {
        p.sprite.visible = false;
        this.pool.push(p.sprite);
        this.active.splice(i, 1);
        continue;
      }
      p.sprite.position.x = p.x + Math.sin(p.t * 1.4 + p.seed) * 0.09 * k;
      p.sprite.position.y = p.y + p.t * p.rise;
      p.sprite.position.z = p.z + Math.cos(p.t * 1.1 + p.seed) * 0.06 * k;
      const s = p.size * (0.35 + k * 1.6);
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = 0.22 * (1 - k) * (k < 0.12 ? k / 0.12 : 1);
    }
  }

  _spawn(x, y, z) {
    const sprite = this.pool.pop();
    if (!sprite) return;
    this.active.push({
      sprite, t: 0, life: 4.5 + Math.random() * 1.5,
      x: x + (Math.random() - 0.5) * 0.06, y, z: z + (Math.random() - 0.5) * 0.06,
      rise: 0.26 + Math.random() * 0.08,
      size: 0.2 + Math.random() * 0.12,
      seed: Math.random() * 10,
    });
    sprite.visible = true;
  }
}

export class Motes {
  constructor(THREE, scene) {
    const N = 90;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11;
      pos[i * 3 + 1] = 0.5 + Math.random() * 4.5;
      pos[i * 3 + 2] = -6 + Math.random() * 12;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xd8c9a8, size: 0.035, transparent: true, opacity: 0.4,
      map: makeRadialTexture('rgba(216,201,168,1)'), depthWrite: false, sizeAttenuation: true,
    }));
    scene.add(this.points);
    this.N = N;
  }

  update(dt, t) {
    const arr = this.points.geometry.attributes.position.array;
    for (let i = 0; i < this.N; i++) {
      arr[i * 3 + 1] += Math.sin(t * 0.4 + i) * 0.0006;
      arr[i * 3] += Math.cos(t * 0.3 + i * 1.7) * 0.0005;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

/** 点击地面的金色涟漪：指哪走哪的即时确认 */
export class Ripples {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.list = [];
  }

  spawn(x, z) {
    if (this.list.length > 8) {
      const old = this.list.shift();
      this.scene.remove(old.mesh);
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
    }
    const mesh = new this.THREE.Mesh(
      new this.THREE.RingGeometry(0.16, 0.22, 28),
      new this.THREE.MeshBasicMaterial({
        color: 0xd8b878, transparent: true, opacity: 0.7, depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.02, z);
    this.scene.add(mesh);
    this.list.push({ mesh, t: 0 });
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const r = this.list[i];
      r.t += dt;
      const k = r.t / 0.7;
      if (k >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.list.splice(i, 1);
        continue;
      }
      r.mesh.scale.setScalar(1 + k * 2.6);
      r.mesh.material.opacity = 0.7 * (1 - k);
    }
  }
}

export class Lanterns {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.list = []; // { group, t, dur, wishSprite }
  }

  /** 放一盏天灯（可载愿） */
  release(text = '') {
    if (this.list.length >= 14) {
      const oldest = this.list.shift();
      this.scene.remove(oldest.group);
    }
    const THREE = this.THREE;
    const group = new THREE.Group();
    const x = (Math.random() - 0.5) * 5;
    const z = -6.5 - Math.random() * 1.2;

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 0.42, 8),
      new THREE.MeshStandardMaterial({
        color: 0xd8a05a, emissive: 0xff8c3a, emissiveIntensity: 1.1,
        transparent: true, opacity: 0.92, roughness: 0.6,
      })
    );
    group.add(body);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.16, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0x3a2416 })
    );
    cap.position.y = 0.25;
    group.add(cap);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeRadialTexture('rgba(255,170,90,1)'),
      transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.scale.set(1.4, 1.6, 1);
    group.add(glow);

    if (text) {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 64;
      const g = canvas.getContext('2d');
      g.font = `30px ${KAI}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(90,40,10,0.9)';
      g.fillText(text, 128, 32);
      const wish = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false,
      }));
      wish.scale.set(0.85, 0.22, 1);
      wish.position.z = 0.23;
      group.add(wish);
    }

    group.position.set(x, 1.3, z);
    this.scene.add(group);
    this.list.push({ group, t: 0, dur: 26 + Math.random() * 6, seed: Math.random() * 10 });
  }

  update(dt, t) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const L = this.list[i];
      L.t += dt;
      const k = L.t / L.dur;
      if (k >= 1) {
        this.scene.remove(L.group);
        this.list.splice(i, 1);
        continue;
      }
      L.group.position.y = 1.3 + k * 16;
      L.group.position.x += Math.sin(t * 0.5 + L.seed) * dt * 0.12;
      L.group.position.z -= dt * 0.05;
      L.group.rotation.y = Math.sin(t * 0.3 + L.seed) * 0.15;
      const fade = k > 0.82 ? (1 - k) / 0.18 : 1;
      // 灯随高度渐隐
      L.group.scale.setScalar(1 - k * 0.25);
      if (L.group.children[0].material) {
        L.group.children[0].material.emissiveIntensity = 1.1 * fade;
      }
      if (L.group.children[2] && L.group.children[2].material) {
        L.group.children[2].material.opacity = 0.5 * fade;
      }
    }
  }
}
