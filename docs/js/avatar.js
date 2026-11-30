// 云水堂香客 —— 低多边形童子形象 + 动作动画
// 结构: root(脚底) ├ robe ├ torso(pivot) ├ head/bun/arms └ nameSprite

import * as THREE from 'three';

export const ROBE_COLORS = [
  0x5a6b7a, // 青灰
  0x7a5a44, // 褐
  0x4a6b5d, // 苍绿
  0x6b5a7a, // 紫檀
  0x8a6a4a, // 驼
  0x53586a, // 黛蓝
];

export function createAvatar(THREE, { color = 0x5a6b7a, name = '', self = false } = {}) {
  const SKIN = 0xf0c8a0;

  const root = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.34, 0.62, 10), robeMat);
  robe.position.y = 0.31;
  root.add(robe);

  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.032, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 1 })
  );
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.46;
  root.add(sash);

  // 上身（叩拜的枢轴）
  const torso = new THREE.Group();
  torso.position.y = 0.6;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12),
    new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.9 }));
  head.position.y = 0.16;
  torso.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 1 })
  );
  hair.position.y = 0.165;
  torso.add(hair);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 1 }));
  bun.position.y = 0.34;
  torso.add(bun);

  const armMat = new THREE.MeshStandardMaterial({ color, roughness: 0.95 });
  const handMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.9 });
  const arms = {};
  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sign * 0.19, 0.06, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.3, 8), armMat);
    arm.position.y = -0.15;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), handMat);
    hand.position.y = -0.32;
    shoulder.add(arm, hand);
    shoulder.rotation.z = sign * 0.3;
    torso.add(shoulder);
    arms[side] = shoulder;
  }

  // 随身一盏暖光（暗堂中互相可见）
  const glow = new THREE.PointLight(0xffd9a0, 0.75, 4.5, 2);
  glow.position.y = 1.05;
  root.add(glow);

  // 名牌（恒定屏幕尺寸：远处同样可读）
  let nameSprite = null;
  function setName(text) {
    if (nameSprite) { nameSprite.material.map.dispose(); nameSprite.material.dispose(); root.remove(nameSprite); }
    if (!text) return;
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const g = canvas.getContext('2d');
    g.font = '34px "Songti SC","STSong","STKaiti","KaiTi",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(10,8,5,0.62)';
    const w = g.measureText(text).width + 36;
    g.fillRect(128 - w / 2, 8, w, 48);
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(0,0,0,0.75)';
    g.strokeText(text, 128, 34);
    g.fillStyle = self ? '#e8c987' : 'rgba(244,238,224,0.95)';
    g.fillText(text, 128, 34);
    const tex = new THREE.CanvasTexture(canvas);
    nameSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false, sizeAttenuation: false,
    }));
    nameSprite.scale.set(0.21, 0.0525, 1);
    nameSprite.position.y = 1.18;
    root.add(nameSprite);
  }
  setName(name);

  // 影子
  const shadowTex = makeShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.72),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.32, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  root.add(shadow);

  // ---------- 动画状态 ----------
  const av = {
    group: root,
    nameSprite: () => nameSprite,
    setName,
    walking: false,
    sitting: false,
    action: null,   // { name, t, dur, loops }
    phase: Math.random() * Math.PI * 2,

    play(name, { loops = 1, dur = 1 } = {}) {
      if (name === 'sit') { this.sitting = true; this.action = null; return; }
      if (name === 'stand') { this.sitting = false; this.action = null; return; }
      this.action = { name, t: 0, dur, loops, loop: 0 };
    },

    update(dt, t) {
      const p = this.phase + t;
      // 行走/待机的起伏
      const bobAmp = this.walking ? 0.05 : 0.015;
      const bobSpeed = this.walking ? 11 : 2.2;
      let baseY = Math.abs(Math.sin(p * bobSpeed)) * bobAmp;

      // 静坐姿态
      if (this.sitting) {
        robe.scale.y = 0.78;
        sash.position.y = 0.38;
        torso.position.y = 0.48;
        arms.L.rotation.set(0.9, 0, -0.35);
        arms.R.rotation.set(0.9, 0, 0.35);
        head.position.y = 0.15;
        baseY = -0.06 + Math.sin(p * 1.2) * 0.008; // 观呼吸
      } else {
        robe.scale.y = 1;
        sash.position.y = 0.46;
        torso.position.y = 0.6;
        head.position.y = 0.16;
        if (!this.action) {
          arms.L.rotation.set(0, 0, -0.3);
          arms.R.rotation.set(0, 0, 0.3);
        }
      }

      // 一次性动作
      let bowAngle = 0;
      if (this.action) {
        const a = this.action;
        a.t += dt;
        const k = Math.min(1, a.t / a.dur);
        if (a.name === 'bow') {
          // 三起三落叩首
          const seg = Math.min(1, k * 3 % 1);
          const cycle = Math.floor(k * 3);
          const up = (cycle === 0 && seg < 0.15) || (cycle > 0 && cycle < 3 && seg < 0.1);
          bowAngle = up ? 0 : Math.sin(Math.min(1, (seg - 0.12) / 0.6) * Math.PI) * 1.15;
          arms.L.rotation.set(bowAngle * 0.8, 0, -0.5);
          arms.R.rotation.set(bowAngle * 0.8, 0, 0.5);
        } else if (a.name === 'knock') {
          // 击木鱼/击磬：右臂两次俯击
          const seg = Math.min(1, k * 2 % 1);
          const swing = seg < 0.3 ? seg / 0.3 : Math.max(0, 1 - (seg - 0.3) / 0.35);
          arms.R.rotation.set(-1.9 * swing, 0, 0.15);
          arms.L.rotation.set(0.2 * swing, 0, -0.3);
          bowAngle = swing * 0.18;
        } else if (a.name === 'incense') {
          // 插香：双手前送
          const seg = Math.sin(k * Math.PI);
          arms.L.rotation.set(1.3 * seg, 0, -0.15);
          arms.R.rotation.set(1.3 * seg, 0, 0.15);
          bowAngle = seg * 0.3;
        }
        if (a.t >= a.dur) {
          a.loop++;
          if (a.loop >= a.loops) {
            this.action = null;
            if (!this.sitting) { arms.L.rotation.set(0, 0, -0.3); arms.R.rotation.set(0, 0, 0.3); }
          } else a.t = 0;
        }
      }
      torso.rotation.x = torso.rotation.x + (bowAngle - torso.rotation.x) * Math.min(1, dt * 18);

      root.position.y = baseY;
      // 走路时袍角轻摆
      robe.rotation.z = this.walking ? Math.sin(p * 11) * 0.05 : 0;
    },
  };

  return av;
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.7)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
