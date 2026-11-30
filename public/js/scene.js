// 云水堂场景 —— 程序化搭建：月洞门、匾额、佛道挂轴、香案、木鱼、磬、蒲团
// 所有贴图均由 Canvas 现场绘制，无外部资源依赖

import * as THREE from 'three';

export function buildScene(THREE, theme = { scenery: 'default', landmark: null }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0c0a);
  scene.fog = new THREE.FogExp2(0x0d0c0a, 0.02);

  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 120);
  camera.position.set(0, 7.2, 12.8);
  camera.lookAt(0, 1.3, -2.2);

  // ---------- 灯光 ----------
  scene.add(new THREE.HemisphereLight(0x8a94a6, 0x3a2f26, 0.95));
  const sun = new THREE.DirectionalLight(0xffe0b0, 1.2);
  sun.position.set(4, 9, 5);
  scene.add(sun);
  const altarFill = new THREE.PointLight(0xffd9a0, 2.4, 13, 2);
  altarFill.position.set(0, 3.4, -4.2);
  scene.add(altarFill);
  // 堂前冷色补光，免得两侧死黑
  const frontFill = new THREE.PointLight(0x8fa3c0, 2.2, 34, 1.4);
  frontFill.position.set(0, 4.5, 3);
  scene.add(frontFill);
  for (const sx of [-1, 1]) {
    const sideFill = new THREE.PointLight(0x9aa8bd, 0.9, 16, 1.6);
    sideFill.position.set(sx * 8, 2.5, 1);
    scene.add(sideFill);
  }

  // ---------- 地面 ----------
  const woodTex = makeWoodTexture();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 15.5),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // 堂外石板延伸：柱外不再是无尽黑暗
  const sideStone = new THREE.MeshStandardMaterial({ color: 0x26241f, roughness: 1 });
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 15.5), sideStone);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(sx * 7.9, 0.005, 0);
    scene.add(strip);
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  // 门槛台阶
  const step = box(13, 0.18, 1.0, 0x2e2118, 5.2);
  step.position.set(0, 0.09, 7.6);
  scene.add(step);

  // ---------- 后墙 + 月洞门 ----------
  // 用带圆孔的整体墙面（四块方板拼接会在圆洞四角漏出天空）
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x46403a, roughness: 0.95, side: THREE.DoubleSide,
  });
  const R = 2.2, CY = 3.4; // 洞半径与圆心高
  {
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-6.6, -1.2);
    wallShape.lineTo(6.6, -1.2);
    wallShape.lineTo(6.6, 8.0);
    wallShape.lineTo(-6.6, 8.0);
    wallShape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, CY, R, 0, Math.PI * 2, true);
    wallShape.holes.push(hole);
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape, 40), wallMat);
    wall.position.set(0, 0, -7.5);
    scene.add(wall);
  }
  // 月洞门木质圆框
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.06, 0.11, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x2e1c12, roughness: 0.7 })
  );
  ring.position.set(0, CY, -7.42);
  scene.add(ring);

  // ---------- 远山背景（透过月洞门，按区域作画） ----------
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 22),
    new THREE.MeshBasicMaterial({ map: makeBackdropTexture(theme), fog: false })
  );
  backdrop.position.set(0, 6, -14);
  scene.add(backdrop);

  // 门后剪影松：透过月洞门见庭院深深（有地标画的区域把松树挪到门沿两侧，让画卷入眼）
  if (theme.scenery === 'default') {
    makePine(-2.6, -10.5, 1.15);
    makePine(2.1, -11.3, 1.45);
    makePine(0.6, -12.4, 0.8);
  } else {
    makePine(-3.8, -10.2, 1.3);
    makePine(3.8, -10.8, 1.1);
    makePine(-4.4, -12.0, 0.9);
  }

  function makePine(x, z, s) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x0d141f });
    const pine = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.09 * s, 1.2 * s, 6), mat);
    trunk.position.y = 0.6 * s;
    pine.add(trunk);
    const tiers = [1.7, 1.25, 0.85];
    tiers.forEach((r, i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * s * 0.55, 1.1 * s, 7), mat);
      cone.position.y = (0.9 + i * 0.62) * s;
      pine.add(cone);
    });
    pine.position.set(x, 0, z);
    scene.add(pine);
  }

  // ---------- 匾额：云水堂 ----------
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 1.15),
    new THREE.MeshBasicMaterial({ map: makePlaqueTexture('云水堂'), fog: false })
  );
  plaque.position.set(0, 5.0, -7.34);
  scene.add(plaque);

  // ---------- 佛 / 道 挂轴 ----------
  makeScroll('佛').then((t) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 3.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    s.position.set(-2.85, 3.3, -7.33);
    scene.add(s);
  });
  makeScroll('道').then((t) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 3.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    s.position.set(2.85, 3.3, -7.33);
    scene.add(s);
  });

  // ---------- 檐柱与楹联 ----------
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x6e3129, roughness: 0.75 });
  const pillarPos = [-5.5, 5.5];
  const pillarZ = [-6, -1, 4];
  for (const px of pillarPos) {
    for (const pz of pillarZ) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 6.5, 10), pillarMat);
      p.position.set(px, 3.25, pz);
      scene.add(p);
      const cap = box(0.72, 0.22, 0.72, 0x241611);
      cap.position.set(px, 6.55, pz);
      scene.add(cap);
    }
  }
  // 横梁（只留中、前两排，后墙处不再压顶）+ 檐下红灯笼
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.9 });
  for (const bz of [-1, 4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(12, 0.34, 0.5), beamMat);
    beam.position.set(0, 6.5, bz);
    scene.add(beam);
  }
  for (const bx of pillarPos) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 14), beamMat);
    beam.position.set(bx, 6.4, -1);
    scene.add(beam);
  }
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xc0392b, emissive: 0xff5533, emissiveIntensity: 0.55, roughness: 0.6,
  });
  for (const bz of [-1, 4]) {
    for (let lx = -4.8; lx <= 4.8; lx += 3.2) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternMat);
      l.position.set(lx, 5.5, bz);
      scene.add(l);
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 4), beamMat);
      string.position.set(lx, 5.85, bz);
      scene.add(string);
    }
  }

  // 楹联（左右檐柱内侧）
  makeCouplet('晨钟暮鼓惊醒名利客').then((t) => {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 3.4), new THREE.MeshBasicMaterial({ map: t }));
    c.position.set(-4.85, 2.9, -5.8);
    c.rotation.y = Math.PI / 2;
    scene.add(c);
  });
  makeCouplet('青灯黄卷唤回梦中人').then((t) => {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 3.4), new THREE.MeshBasicMaterial({ map: t }));
    c.position.set(4.85, 2.9, -5.8);
    c.rotation.y = -Math.PI / 2;
    scene.add(c);
  });

  // ---------- 香案 ----------
  const altarTop = box(5.6, 0.16, 1.5, 0x503222, -5.8);
  altarTop.position.set(0, 1.08, -5.8);
  scene.add(altarTop);
  const apron = box(5.2, 0.5, 0.08, 0x3a2416, -5.8);
  apron.position.set(0, 0.78, -5.12);
  scene.add(apron);
  for (const lx of [-2.5, -0.8, 0.8, 2.5]) {
    const leg = box(0.18, 1.0, 0.18, 0x3a2416, -5.8);
    leg.position.set(lx, 0.5, -5.8);
    scene.add(leg);
  }

  // ---------- 香炉 ----------
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.65, roughness: 0.4 });
  const burnerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.46, 20), bronze);
  burnerBody.position.set(0, 1.4, -5.8);
  scene.add(burnerBody);
  const burnerRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 24), bronze);
  burnerRim.rotation.x = Math.PI / 2;
  burnerRim.position.set(0, 1.63, -5.8);
  scene.add(burnerRim);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.16, 8), bronze);
    leg.position.set(Math.cos(a) * 0.32, 1.1, -5.8 + Math.sin(a) * 0.32);
    scene.add(leg);
  }
  // 炉中常明的三支香
  const stickMat = new THREE.MeshStandardMaterial({ color: 0xc9a882, roughness: 1 });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6622 });
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 0.22;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), stickMat);
    stick.position.set(Math.sin(a) * 0.12, 1.9, -5.8 + Math.cos(a * 2) * 0.05);
    stick.rotation.z = a * 0.4;
    scene.add(stick);
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), emberMat);
    ember.position.set(stick.position.x + Math.sin(a) * 0.1, 2.16, stick.position.z);
    scene.add(ember);
  }

  // ---------- 烛台两座 ----------
  const flames = [];
  const candleLights = [];
  const flameTex = makeRadialTexture('rgba(255,190,90,1)');
  const candleMat = new THREE.MeshStandardMaterial({ color: 0xa8322a, roughness: 0.8 });
  for (const cx of [-1.6, 1.6]) {
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.5, 10), candleMat);
    candle.position.set(cx, 1.41, -5.9);
    scene.add(candle);
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.06, 12), bronze);
    holder.position.set(cx, 1.14, -5.9);
    scene.add(holder);

    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    flame.scale.set(0.3, 0.5, 1);
    flame.userData.bs = [0.3, 0.5];
    flame.position.set(cx, 1.8, -5.9);
    scene.add(flame);
    flames.push(flame);

    // 烛光晕
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flameTex, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.scale.set(0.95, 1.15, 1);
    halo.position.set(cx, 1.8, -5.9);
    scene.add(halo);

    const light = new THREE.PointLight(0xff9a3c, 3.2, 7.5, 2);
    light.position.set(cx, 1.85, -5.9);
    light.userData.flicker = [3.2, 1.3];
    scene.add(light);
    candleLights.push(light);
  }

  // ---------- 木鱼案 ----------
  const muyuTableTop = box(1.1, 0.1, 0.8, 0x503222);
  muyuTableTop.position.set(-4.2, 0.72, -4.5);
  scene.add(muyuTableTop);
  for (const [lx, lz] of [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]]) {
    const leg = box(0.08, 0.68, 0.08, 0x3a2416);
    leg.position.set(-4.2 + lx, 0.34, -4.5 + lz);
    scene.add(leg);
  }
  const muyu = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.55 })
  );
  muyu.scale.set(1, 0.72, 1);
  muyu.position.set(-4.2, 0.92, -4.5);
  scene.add(muyu);
  const muyuSlit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.03, 18),
    new THREE.MeshStandardMaterial({ color: 0x2a1508, roughness: 1 })
  );
  muyuSlit.scale.set(1, 1, 0.62);
  muyuSlit.position.set(-4.2, 1.135, -4.5);
  scene.add(muyuSlit);
  const muyuPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.1, 12),
    new THREE.MeshStandardMaterial({ color: 0x6d4034, roughness: 1 })
  );
  muyuPad.position.set(-4.2, 0.83, -4.5);
  scene.add(muyuPad);
  const stickM = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.9 }));
  stickM.rotation.z = Math.PI / 2 - 0.25;
  stickM.position.set(-4.05, 0.83, -4.2);
  scene.add(stickM);

  // ---------- 磬案 ----------
  const qingTableTop = box(1.1, 0.1, 0.8, 0x503222);
  qingTableTop.position.set(4.2, 0.72, -4.5);
  scene.add(qingTableTop);
  for (const [lx, lz] of [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]]) {
    const leg = box(0.08, 0.68, 0.08, 0x3a2416);
    leg.position.set(4.2 + lx, 0.34, -4.5 + lz);
    scene.add(leg);
  }
  const qingBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x9a7a4a, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })
  );
  qingBowl.position.set(4.2, 0.82, -4.5);
  scene.add(qingBowl);
  const qingPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.26, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0x3c4a5a, roughness: 1 })
  );
  qingPad.position.set(4.2, 0.81, -4.5);
  scene.add(qingPad);
  const mallet = new THREE.Group();
  const malletStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6),
    new THREE.MeshStandardMaterial({ color: 0x9a6a3a }));
  malletStick.rotation.z = Math.PI / 2;
  const malletHead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x6d4034 }));
  malletHead.position.x = 0.16;
  mallet.add(malletStick, malletHead);
  mallet.position.set(4.45, 0.83, -4.3);
  mallet.rotation.y = 0.5;
  scene.add(mallet);

  // 两案各点一支小烛：木鱼与磬不再藏在黑暗里
  for (const tx of [-4.2, 4.2]) {
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.26, 8), candleMat);
    candle.position.set(tx + 0.34, 0.9, -4.72);
    scene.add(candle);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    flame.scale.set(0.16, 0.26, 1);
    flame.userData.bs = [0.16, 0.26];
    flame.position.set(tx + 0.34, 1.1, -4.72);
    scene.add(flame);
    flames.push(flame);
    const light = new THREE.PointLight(0xff9a3c, 1.6, 6, 2);
    light.position.set(tx + 0.34, 1.2, -4.68);
    light.userData.flicker = [1.6, 0.5];
    scene.add(light);
    candleLights.push(light);
  }

  // ---------- 蒲团阵（素净两色 + 贴地阴影） ----------
  const cushions = [];
  const cushionColors = [0x6d4034, 0x3c4a5a];
  const cushShadowTex = makeRadialTexture('rgba(0,0,0,1)');
  const rows = [-2.2, -0.6, 1.0, 2.6];
  for (let ri = 0; ri < rows.length; ri++) {
    for (let ci = 0; ci < 5; ci++) {
      const x = -3.6 + ci * 1.8;
      const shadowDisc = new THREE.Mesh(
        new THREE.PlaneGeometry(1.05, 1.05),
        new THREE.MeshBasicMaterial({ map: cushShadowTex, transparent: true, opacity: 0.38, depthWrite: false })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.set(x, 0.004, rows[ri]);
      scene.add(shadowDisc);
      const c = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.46, 0.15, 14),
        new THREE.MeshStandardMaterial({ color: cushionColors[(ri + ci) % 2], roughness: 1 })
      );
      c.position.set(x, 0.075, rows[ri]);
      scene.add(c);
      cushions.push({ x, z: rows[ri] });
    }
  }

  // ---------- 关键锚点（交互位置） ----------
  const anchors = {
    muyu: { x: -4.2, z: -3.4, r: Math.PI },
    qing: { x: 4.2, z: -3.4, r: Math.PI },
    burner: { x: 0, z: -4.2, r: Math.PI },
    cushions,
    smokeBase: { x: 0, y: 2.15, z: -5.8 },
  };

  // ---------- 每帧更新：烛焰摇曳（大小烛共用，按各自基准） ----------
  function update(t) {
    for (let i = 0; i < flames.length; i++) {
      const n = Math.sin(t * 11 + i * 7) * 0.5 + Math.sin(t * 23 + i * 3) * 0.5;
      const [bx, by] = flames[i].userData.bs;
      flames[i].scale.set(bx + n * 0.04, by + n * 0.08, 1);
      const [base, amp] = candleLights[i].userData.flicker;
      candleLights[i].intensity = base + n * amp;
    }
  }

  return { scene, camera, anchors, update };
}

// ================= 贴图工具 =================

function box(w, h, d, color, _unused) {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

const KAI = '"STKaiti","KaiTi","Songti SC","STSong",serif';

/** 木地板 */
function makeWoodTexture() {
  const [c, g] = makeCanvas(512, 512);
  for (let y = 0; y < 512; y += 64) {
    const tone = 92 + Math.random() * 26;
    g.fillStyle = `rgb(${tone + 20},${tone - 4},${tone - 26})`;
    g.fillRect(0, y, 512, 64);
    g.strokeStyle = 'rgba(20,12,6,0.8)';
    g.lineWidth = 2;
    g.strokeRect(-2, y, 516, 64);
    // 板与板的竖缝
    const gap = 80 + Math.random() * 200;
    g.beginPath(); g.moveTo(gap, y); g.lineTo(gap, y + 64); g.stroke();
    // 木纹
    g.strokeStyle = 'rgba(30,18,10,0.18)';
    g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const yy = y + 8 + Math.random() * 50;
      g.beginPath();
      g.moveTo(0, yy);
      for (let x = 0; x <= 512; x += 64) g.lineTo(x, yy + Math.sin(x * 0.05 + y) * 2);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 远山与月 —— 按区域场景带作画（theme = { scenery, landmark }） */
function makeBackdropTexture(theme) {
  const S = theme.scenery || 'default';
  // 各场景带调色板与形态
  const P = {
    plain:    { sky: ['#2a3040', '#3a4152', '#1c1f2a'], hills: ['#242b3a', '#1b2230', '#141a26'], hillAmp: 34, ground: '#221f18', moon: 1 },
    water:    { sky: ['#22303e', '#31424f', '#141c26'], hills: ['#1f2c3a', '#17222e', '#101823'], hillAmp: 40, ground: '#1c2833', moon: 1, river: 1 },
    mountain: { sky: ['#1f2833', '#2e3a46', '#12181f'], hills: ['#1c2836', '#141f2b', '#0e161f'], hillAmp: 86, ground: '#151d24', moon: 0.7, terraces: 1 },
    desert:   { sky: ['#33281e', '#4a3a26', '#1f1810'], hills: ['#2e2416', '#241c10', '#1a140b'], hillAmp: 26, ground: '#241c10', moon: 0.8, camels: 1 },
    grass:    { sky: ['#1d2a33', '#2b3c44', '#101a20'], hills: ['#1a2a2c', '#132024', '#0d171a'], hillAmp: 18, ground: '#12202a', moon: 1, yurts: 1 },
    snow:     { sky: ['#202836', '#303c4c', '#141a24'], hills: ['#1e2939', '#182230', '#111923'], hillAmp: 70, ground: '#232c3a', moon: 1, snowcaps: 1, firs: 1 },
    highland: { sky: ['#1a2330', '#2c3948', '#10161e'], hills: ['#465062', '#2a3544', '#1a2330'], hillAmp: 96, ground: '#1a222c', moon: 1, snowcaps: 1, flags: 1 },
    coast:    { sky: ['#223140', '#324454', '#141d26'], hills: ['#1e3240', '#162834', '#101d26'], hillAmp: 30, ground: '#16262e', moon: 1, sea: 1 },
    metro:    { sky: ['#1c222e', '#2b3242', '#12151d'], hills: ['#151a26', '#10141e', '#0b0e15'], hillAmp: 24, ground: '#10141d', moon: 0.5, skylineBg: 1 },
    default:  { sky: ['#1b2434', '#293650', '#131722'], hills: ['#2c3850', '#232e44', '#1a2336'], hillAmp: 62, ground: '#161c28', moon: 1 },
  }[S] || {};

  // 门洞视野带整体提亮：夜色画卷也要看得见山水（剪影靠对比成立）
  const lighten = (hex, amt) => {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, ((n >> 16) & 255) + Math.round(255 * amt));
    const gg = Math.min(255, ((n >> 8) & 255) + Math.round(255 * amt));
    const b = Math.min(255, (n & 255) + Math.round(255 * amt));
    return `rgb(${r},${gg},${b})`;
  };
  P.sky = P.sky.map((x) => lighten(x, 0.16));
  P.hills = P.hills.map((x) => lighten(x, 0.18));
  P.ground = lighten(P.ground, 0.14);

  const [c, g] = makeCanvas(1024, 512);
  // ── 月洞门可见窗（务必把景画在这里） ──
  // 背景板 44×22 位于 z=-14，洞半径 2.2 位于 z=-7.5，相机 z=12.8；
  // 换算后只有画卷中心 (512,316)、半径约 66px 的圆能透出来。
  const WIN = { cx: 512, cy: 316, r: 66 };
  // 天空
  const sky = g.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.55, P.sky[1]); sky.addColorStop(1, P.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 512);
  // 星
  g.fillStyle = 'rgba(230,230,210,0.8)';
  const starN = S === 'metro' || S === 'desert' ? 60 : 110;
  for (let i = 0; i < starN; i++) {
    g.globalAlpha = 0.2 + Math.random() * 0.55;
    g.fillRect(Math.random() * 1024, Math.random() * 240, 1.5, 1.5);
  }
  g.globalAlpha = 1;
  // 月与晕（落在可见窗左上）
  if (P.moon) {
    const mx = WIN.cx - 40, my = WIN.cy - 38;
    const moon = g.createRadialGradient(mx, my, 8, mx, my, 46);
    moon.addColorStop(0, `rgba(238,228,204,${0.95 * P.moon})`);
    moon.addColorStop(0.3, `rgba(238,228,204,${0.4 * P.moon})`);
    moon.addColorStop(1, 'rgba(238,228,204,0)');
    g.fillStyle = moon;
    g.fillRect(mx - 46, my - 46, 92, 92);
    g.fillStyle = '#f0e8d2';
    g.beginPath(); g.arc(mx, my, 15, 0, Math.PI * 2); g.fill();
  }

  // 远山（地平线压在可见窗下半部；沙漠=平缓沙丘 / 草原=极低地平 / 高原雪山=高耸）
  const layers = [
    { color: P.hills[0], base: WIN.cy + 18, amp: P.hillAmp * 0.85 },
    { color: P.hills[1], base: WIN.cy + 34, amp: P.hillAmp },
    { color: P.hills[2], base: WIN.cy + 50, amp: P.hillAmp * 0.8 },
  ];
  const ridgeFn = S === 'desert' || S === 'grass'
    ? (x, b, a, seed) => b - (Math.sin(x * 0.004 + seed) * 0.5 + 0.5) * a - Math.sin(x * 0.013 + seed * 2) * a * 0.15
    : (x, b, a, seed) => b - Math.abs(Math.sin(x * 0.008 + seed)) * a * 0.55 - Math.sin(x * 0.03 + seed) * a * 0.28;
  for (let li = 0; li < layers.length; li++) {
    const L = layers[li];
    const seed = li * 7.3 + 2;
    g.fillStyle = L.color;
    g.beginPath();
    g.moveTo(0, 512);
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, ridgeFn(x, L.base, L.amp, seed));
    g.lineTo(1024, 512);
    g.closePath();
    g.fill();
    // 雪顶（雪原/高原）
    if (P.snowcaps && li < 2) {
      g.strokeStyle = 'rgba(214,222,232,0.5)';
      g.lineWidth = 2.5;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 16) {
        const y = ridgeFn(x, L.base, L.amp, seed);
        if (y < L.base - L.amp * 0.45) g.lineTo(x, y + 1);
        else g.moveTo(x, 512);
      }
      g.stroke();
    }
  }

  // —— 场景带专属中景（全部画在可见窗内：y ≈ 250~382） ——
  if (P.river) { // 江南：河道如镜
    g.fillStyle = '#233a46';
    g.beginPath();
    g.moveTo(0, WIN.cy + 28);
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, WIN.cy + 28 + Math.sin(x * 0.01) * 5);
    g.lineTo(1024, 512); g.lineTo(0, 512);
    g.fill();
    g.fillStyle = '#1a2b38';
    g.beginPath();
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, WIN.cy + 40 + Math.sin(x * 0.01) * 5);
    g.lineTo(1024, 512); g.lineTo(0, 512);
    g.fill();
  }
  if (P.sea) { // 海岸：海平线 + 波光
    g.fillStyle = '#263d49';
    g.fillRect(0, WIN.cy + 24, 1024, 512 - WIN.cy - 24);
    g.strokeStyle = 'rgba(200,220,230,0.32)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      const y = WIN.cy + 32 + i * 6;
      g.beginPath();
      g.moveTo(WIN.cx - 52 + (i % 3) * 22, y);
      g.lineTo(WIN.cx - 52 + (i % 3) * 22 + 20 + (i * 7) % 22, y);
      g.stroke();
    }
  }
  if (P.camels) { // 大漠：驼队
    g.fillStyle = '#171009';
    const by = WIN.cy + 44;
    for (let i = 0; i < 4; i++) {
      const x = WIN.cx - 46 + i * 20, y = by - (i % 2) * 2;
      g.fillRect(x, y, 8, 2.6);
      g.beginPath(); g.arc(x + 2.6, y - 2, 2, 0, Math.PI * 2); g.arc(x + 6, y - 2, 2, 0, Math.PI * 2); g.fill();
      g.fillRect(x + 3.4, y - 6, 1.4, 4);
    }
  }
  if (P.yurts) { // 草原：蒙古包
    g.fillStyle = '#1a2a2a';
    const by = WIN.cy + 44;
    for (const [dx, s] of [[-34, 0.9], [-4, 0.62], [26, 1.0]]) {
      const x = WIN.cx + dx, r = 11 * s;
      g.beginPath();
      g.arc(x, by, r, Math.PI, 0);
      g.lineTo(x + r, by);
      g.closePath();
      g.fill();
      g.fillRect(x - 1.6 * s, by - 6 * s, 3.2 * s, 6 * s);
    }
  }
  if (P.firs) { // 雪原：雪松排
    g.fillStyle = '#0e1520';
    const by = WIN.cy + 44;
    for (let i = 0; i < 7; i++) {
      const x = WIN.cx - 48 + i * 15 + (i % 3) * 4, h = 18 + (i % 4) * 5;
      g.beginPath();
      g.moveTo(x, by); g.lineTo(x + 4.6, by - h); g.lineTo(x + 9.2, by);
      g.closePath(); g.fill();
    }
  }
  if (P.flags) { // 高原：经幡（缩小，别抢地标）
    const by = WIN.cy + 44;
    g.strokeStyle = '#3a2a20'; g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(WIN.cx - 40, by); g.lineTo(WIN.cx - 31, by - 30);
    g.moveTo(WIN.cx + 40, by); g.lineTo(WIN.cx + 32, by - 28);
    g.stroke();
    const colors = ['#7a3030', '#7a6a30', '#30705a', '#30406a', '#6a3070'];
    colors.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(WIN.cx - 39 + i * 1.8, by - 28 + i * 5.2, 8, 5);
    });
  }
  if (P.skylineBg) { // 都市：远景楼群（压暗压低，别糊成一片灯点）
    const by = WIN.cy + 50;
    for (let i = 0; i < 11; i++) {
      const w = 10 + (i * 13) % 12, h = 16 + ((i * 37) % 30), x = WIN.cx - 60 + i * 11;
      g.fillStyle = '#141a24';
      g.fillRect(x, by - h, w, h);
      g.fillStyle = 'rgba(217,176,106,0.72)';
      for (let wy = by - h + 4; wy < by - 3; wy += 7) {
        for (let wx = x + 2; wx < x + w - 2; wx += 6) {
          if ((wx + wy + i) % 4 !== 0) g.fillRect(wx, wy, 1.8, 2.6);
        }
      }
    }
  }

  // 地面收底（先铺地，再画地标，否则地标的底部会被地面盖掉）
  g.fillStyle = P.ground;
  g.fillRect(0, WIN.cy + 46, 1024, 512 - WIN.cy - 46);

  // —— 省级地标剪影（缩放到可见窗内，避免怼满门洞） ——
  if (theme.landmark) {
    const LB = WIN.cy + 52; // 地标站在地平线上
    g.save();
    g.translate(WIN.cx, LB);
    g.scale(0.46, 0.46);
    g.translate(-WIN.cx, -LB);
    drawLandmark(g, theme.landmark);
    g.restore();
    // 地标题名：横排落在地平线下，永远不被圆窗裁切、也保证可读
    if (theme.landmark.name) {
      const label = theme.landmark.name;
      g.font = '13px "STKaiti","KaiTi","Songti SC",serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const tw = g.measureText(label).width + 12;
      const ly = WIN.cy + 60; // 地平线下方，避免压住地标本体
      g.fillStyle = 'rgba(8,12,16,0.5)';
      g.fillRect(WIN.cx - tw / 2, ly - 9, tw, 18);
      g.fillStyle = 'rgba(238,210,150,0.96)';
      g.fillText(label, WIN.cx, ly);
      g.textBaseline = 'alphabetic';
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 六类地标剪影（画在月洞门正对的中央可见窗内）
 *  tower 高塔 / pagoda 宝塔 / skyline 楼群 / palace 殿宇 / mount 名山 / bridge 长桥 */
function drawLandmark(g, lm) {
  const cx = 512, base = 400; // 中央窗（透过月洞门约 x 444~580、y 300~450 可见）
  // 远景剪影用偏蓝的灰，不要纯黑——纯黑会像一块洞
  g.fillStyle = 'rgba(24,33,45,0.92)';
  g.strokeStyle = 'rgba(24,33,45,0.92)';
  switch (lm.type) {
    case 'tower': { // 电视塔：细腰塔身 + 两球（东方明珠/广州塔通用轮廓）
      // 塔身夜里亮灯，用暖色与蓝灰楼群拉开层次
      g.fillStyle = 'rgba(120,64,56,0.92)';
      const top = base - 104, waistY = base - 56, headY = top - 14;
      g.beginPath();
      g.moveTo(cx - 20, base);
      g.quadraticCurveTo(cx - 9, waistY, cx - 13, top);   // 左腰线
      g.lineTo(cx + 13, top);                              // 塔顶
      g.quadraticCurveTo(cx + 9, waistY, cx + 20, base);   // 右腰线
      g.closePath();
      g.fill();
      // 上下两球（东方明珠的招牌造型）
      g.beginPath(); g.arc(cx, base - 40, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx, base - 78, 6.5, 0, Math.PI * 2); g.fill();
      // 天线
      g.fillRect(cx - 1, headY, 2, top - headY);
      // 塔身灯带
      g.fillStyle = 'rgba(217,176,106,0.55)';
      for (let i = 1; i <= 5; i++) {
        const y = base - i * 17;
        const w = i < 3 ? 8 + i * 2 : 12 - (i - 3) * 1.5;
        g.fillRect(cx - w, y, w * 2, 1.6);
      }
      // 塔顶航空灯
      g.fillStyle = 'rgba(255,120,90,0.9)';
      g.beginPath(); g.arc(cx, headY, 2, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'pagoda': { // 五层宝塔
      let w = 38, y = base;
      for (let i = 0; i < 5; i++) {
        const h = 15;
        g.fillRect(cx - w * 0.4, y - h, w * 0.8, h);
        g.beginPath();
        g.moveTo(cx - w / 2, y - h);
        g.quadraticCurveTo(cx, y - h - 10, cx + w / 2, y - h);
        g.lineTo(cx + w * 0.3, y - h + 3); g.lineTo(cx - w * 0.3, y - h + 3);
        g.closePath(); g.fill();
        y -= h + 7; w *= 0.82;
      }
      g.fillRect(cx - 1.5, y - 14, 3, 14);
      break;
    }
    case 'skyline': { // 楼群 + 一座带球体的电视塔（东方明珠/维港通用）
      const hs = [44, 74, 56, 86, 38];
      hs.forEach((h, i) => {
        const w = 16, x = cx - 44 + i * 20;
        g.fillRect(x, base - h, w, h);
        g.fillStyle = 'rgba(217,176,106,0.5)';
        for (let wy = base - h + 5; wy < base - 5; wy += 9) {
          for (let wx = x + 3; wx < x + w - 4; wx += 6) {
            if ((wx + wy) % 3 !== 0) g.fillRect(wx, wy, 2.2, 3.4);
          }
        }
        g.fillStyle = 'rgba(24,33,45,0.92)';
      });
      // 电视塔：粗杆 + 两球 + 尖顶（比楼群高，浅一档颜色以区分）
      g.fillStyle = 'rgba(38,50,66,0.95)';
      g.fillRect(cx + 30, base - 118, 5, 118);
      g.beginPath(); g.arc(cx + 32.5, base - 58, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx + 32.5, base - 88, 6, 0, Math.PI * 2); g.fill();
      g.fillRect(cx + 31.5, base - 130, 2, 14);
      g.fillStyle = 'rgba(255,120,90,0.85)';
      g.beginPath(); g.arc(cx + 32.5, base - 132, 1.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(24,33,45,0.92)';
      break;
    }
    case 'palace': { // 中式殿宇：重檐庑殿顶 + 台基 + 两侧配殿
      g.fillStyle = 'rgba(24,33,45,0.94)';
      // 主殿身
      g.fillRect(cx - 34, base - 46, 68, 46);
      // 重檐：飞檐用贝塞尔挑角
      g.beginPath();
      g.moveTo(cx - 62, base - 44);
      g.quadraticCurveTo(cx - 40, base - 52, cx - 22, base - 68);
      g.lineTo(cx + 22, base - 68);
      g.quadraticCurveTo(cx + 40, base - 52, cx + 62, base - 44);
      g.quadraticCurveTo(cx + 40, base - 40, cx + 26, base - 40);
      g.lineTo(cx - 26, base - 40);
      g.quadraticCurveTo(cx - 40, base - 40, cx - 62, base - 44);
      g.closePath(); g.fill();
      // 上层檐
      g.beginPath();
      g.moveTo(cx - 40, base - 66);
      g.quadraticCurveTo(cx - 18, base - 74, cx - 6, base - 86);
      g.lineTo(cx + 6, base - 86);
      g.quadraticCurveTo(cx + 18, base - 74, cx + 40, base - 66);
      g.closePath(); g.fill();
      // 台基与踏道
      g.fillRect(cx - 52, base - 6, 104, 6);
      g.fillRect(cx - 10, base - 2, 20, 4);
      // 两侧配殿
      g.fillRect(cx - 82, base - 26, 24, 26);
      g.fillRect(cx + 58, base - 26, 24, 26);
      // 檐下暖灯
      g.fillStyle = 'rgba(217,176,106,0.6)';
      for (let i = -2; i <= 2; i++) g.fillRect(cx + i * 13 - 1, base - 36, 2, 4);
      break;
    }
    case 'potala': { // 布达拉宫：阶梯白宫 + 中央红宫 + 金顶
      // 三段递升的白宫（夜色里保留一点白墙的层次）
      g.fillStyle = 'rgba(120,124,122,0.5)';
      const tiers = [
        [cx - 74, base - 34, 46],
        [cx - 30, base - 52, 52],
        [cx + 20, base - 44, 40],
      ];
      for (const [x, y, w] of tiers) g.fillRect(x, y, w, base - y);
      // 白宫窗洞
      g.fillStyle = 'rgba(12,18,24,0.8)';
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 10; i++) {
          const wx = cx - 70 + i * 15, wy = base - 30 - r * 8;
          if (wx > cx - 28 && wx < cx + 24) continue;
          g.fillRect(wx, wy, 3, 4);
        }
      }
      // 中央红宫
      g.fillStyle = 'rgba(96,42,38,0.88)';
      g.fillRect(cx - 26, base - 78, 48, 78);
      g.fillStyle = 'rgba(10,14,18,0.85)';
      for (let i = 0; i < 4; i++) g.fillRect(cx - 18 + i * 11, base - 66, 3, 5);
      // 金顶
      g.fillStyle = 'rgba(222,176,92,0.9)';
      g.fillRect(cx - 16, base - 84, 28, 6);
      g.fillRect(cx + 4, base - 90, 10, 6);
      break;
    }
    case 'mount': { // 名山 + 山顶孤松
      g.beginPath();
      g.moveTo(cx - 58, base);
      g.lineTo(cx - 14, base - 98);
      g.lineTo(cx + 6, base - 64);
      g.lineTo(cx + 22, base - 80);
      g.lineTo(cx + 60, base);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(8,10,14,0.95)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(cx - 14, base - 96); g.lineTo(cx - 18, base - 107); g.moveTo(cx - 14, base - 96); g.lineTo(cx - 7, base - 108); g.stroke();
      break;
    }
    case 'bridge': { // 多拱长桥 + 倒影
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(cx - 58, base - 4);
      g.quadraticCurveTo(cx - 36, base - 32, cx - 12, base - 4);
      g.quadraticCurveTo(cx + 10, base - 42, cx + 34, base - 4);
      g.quadraticCurveTo(cx + 46, base - 19, cx + 58, base - 4);
      g.stroke();
      g.lineWidth = 3.5;
      for (const px of [cx - 36, cx + 10]) {
        g.beginPath(); g.moveTo(px, base); g.lineTo(px, base - 22); g.stroke();
      }
      g.globalAlpha = 0.35;
      g.lineWidth = 4.5;
      g.beginPath(); g.moveTo(cx - 26, base + 9); g.quadraticCurveTo(cx + 10, base + 21, cx + 46, base + 9); g.stroke();
      g.globalAlpha = 1;
      break;
    }
  }
}

/** 匾额 */
function makePlaqueTexture(text) {
  const [c, g] = makeCanvas(660, 230);
  g.fillStyle = '#301410';
  g.fillRect(0, 0, 660, 230);
  g.strokeStyle = '#c9a86a';
  g.lineWidth = 6;
  g.strokeRect(12, 12, 636, 206);
  g.lineWidth = 2;
  g.strokeRect(26, 26, 608, 178);
  g.fillStyle = '#d8b878';
  g.font = `104px ${KAI}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const chars = text.split('');
  const spacing = 660 / (chars.length + 1);
  chars.forEach((ch, i) => g.fillText(ch, spacing * (i + 1), 122));
  // 印章
  g.fillStyle = '#a8322a';
  g.fillRect(596, 176, 26, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 佛/道挂轴 */
function makeScroll(char) {
  return document.fonts.ready.then(() => {
    const [c, g] = makeCanvas(192, 640);
    g.fillStyle = '#e7dcc2';
    g.fillRect(0, 0, 192, 640);
    const shade = g.createLinearGradient(0, 0, 192, 0);
    shade.addColorStop(0, 'rgba(90,70,40,0.18)');
    shade.addColorStop(0.5, 'rgba(90,70,40,0)');
    shade.addColorStop(1, 'rgba(90,70,40,0.22)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 192, 640);
    g.strokeStyle = 'rgba(120,90,50,0.35)';
    g.lineWidth = 2;
    g.strokeRect(14, 14, 164, 612);
    g.fillStyle = '#1e1812';
    g.font = `150px ${KAI}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(char, 96, 300);
    g.font = `26px ${KAI}`;
    g.fillStyle = 'rgba(30,24,18,0.6)';
    g.fillText('云', 96, 500);
    g.fillText('水', 96, 548);
    // 天杆地杆
    g.fillStyle = '#2a1a10';
    g.fillRect(0, 0, 192, 18);
    g.fillRect(0, 622, 192, 18);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** 楹联（竖排） */
function makeCouplet(text) {
  return document.fonts.ready.then(() => {
    const chars = text.split('');
    const [c, g] = makeCanvas(96, 768);
    g.fillStyle = '#5c1e16';
    g.fillRect(0, 0, 96, 768);
    g.strokeStyle = 'rgba(216,184,120,0.55)';
    g.lineWidth = 3;
    g.strokeRect(8, 8, 80, 752);
    g.fillStyle = '#e7d9b8';
    g.font = `52px ${KAI}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const step = 720 / (chars.length + 1);
    chars.forEach((ch, i) => g.fillText(ch, 48, 34 + step * (i + 1)));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** 柔光圆点（烟、焰通用） */
function makeRadialTexture(color) {
  const [c, g] = makeCanvas(64, 64);
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, color);
  grad.addColorStop(0.4, color.replace(/[\d.]+\)$/, '0.35)'));
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export { makeRadialTexture, KAI };
