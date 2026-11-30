// 云水堂主程序 —— 串起场景 / 角色 / 音效 / 联机 / UI

import * as THREE from 'three';
import { buildScene } from './scene.js';
import { createAvatar, ROBE_COLORS } from './avatar.js';
import { Smoke, Motes, Lanterns, Ripples } from './fx.js';
import { HallAudio } from './audio.js';
import { Net } from './net.js';
import { REGIONS, ZONES, SCENERY, regionById } from './regions.js';

// ---------- 今日偈语（每日轮换） ----------
const VERSES = [
  '青山无一尘，青天无一云',
  '千江有水千江月，万里无云万里天',
  '竹密不妨流水过，山高岂碍白云飞',
  '行到水穷处，坐看云起时',
  '春有百花秋有月，夏有凉风冬有雪',
  '若无闲事挂心头，便是人间好时节',
  '万籁此都寂，但余钟磬音',
  '掬水月在手，弄花香满衣',
  '不是风动，不是幡动，仁者心动',
  '心随万境转，转处实能幽',
  '一念放下，万般自在',
  '坐看云卷云舒，静听花开花落',
];
{
  const day = Math.floor(Date.now() / 86400000);
  const poem = document.getElementById('enter-poem');
  if (poem) poem.textContent = VERSES[day % VERSES.length];
}

// ---------- 山门：room / instance / region（对齐 Sansa 的 URL 体验） ----------
const params = new URLSearchParams(location.search);
const urlRoom = params.get('room') || '';
const urlInstance = params.get('instance');
const urlRegion = params.get('region') || '';
const ROOM_IDS = ['lianhua', 'qingyun', 'mingxin'];
const ROOM_NAMES = { lianhua: '莲花堂', qingyun: '青云堂', mingxin: '明心堂' };
const CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const cnNum = (n) => (n < CN_NUM.length ? CN_NUM[n] : String(n));
const REGION_NAMES = { apac: '亚太', na: '北美', eu: '欧洲', sa: '南美', af: '非洲', me: '中东' };
// 我的堂院状态（onInit 后由服务端回填确认值）
const myHall = {
  room: ROOM_IDS.includes(urlRoom) ? urlRoom : '',
  instance: urlInstance !== null && urlInstance !== '' ? Math.max(0, parseInt(urlInstance, 10) || 0) : null, // null = 随缘
  region: params.get('region') || '',
};

// 时区即区域：无需外部 IP 库，浏览器本地即可判定（全球部署时用于跳最近山门）
function tzRegion() {
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* 老浏览器 */ }
  if (/^(Asia|Australia|Pacific|Indian|Antarctica)\//.test(tz)) return 'apac';
  if (/^Europe\/|^Africa\/|^Atlantic\//.test(tz)) return 'eu';
  if (/^America\//.test(tz)) return 'na';
  return 'apac';
}

(async function regionDetect() {
  const line = document.getElementById('region-line');
  const mine = tzRegion();
  const GLOBAL_REGIONS = ['apac', 'na', 'eu', 'sa', 'af', 'me'];
  let selfRegion = mine;
  let endpoints = {};
  let provinceHub = mine;
  try {
    const res = await fetch('/api/regions');
    const data = await res.json();
    selfRegion = data.self || mine;
    endpoints = data.regions || {};
    provinceHub = data.provinceHub || selfRegion;
  } catch { /* 单机模式 */ }

  // 目标节点：省级堂 → 统一去「省堂枢纽」（否则同一省份会按接入大区被拆成互不相通的多个堂）；
  //           未选/全球大区 → 按我的时区就近接入
  const wantsProvince = !!myHall.region && !GLOBAL_REGIONS.includes(myHall.region);
  const wantNode = wantsProvince ? provinceHub : (myHall.region || mine);
  const target = endpoints[wantNode];
  const needJump = target && /^https?:\/\//.test(target) && !target.startsWith(location.origin);
  if (needJump) {
    const url = target.replace(/\/$/, '') + '/' + (location.search || '');
    if (sessionStorage.getItem('yst_redirect_to') !== url) { // 同一目标只跳一次，防循环
      sessionStorage.setItem('yst_redirect_to', url);
      location.replace(url);
      return;
    }
  }
  if (line) {
    const prov = wantsProvince ? regionById(myHall.region) : null;
    if (prov) {
      line.textContent = `山门 · ${prov.name}省堂 · 省堂枢纽 ${REGION_NAMES[provinceHub] || provinceHub}`;
    } else {
      const same = mine === selfRegion;
      line.textContent = same
        ? `山门 · ${REGION_NAMES[selfRegion] || selfRegion}（已按你的时区自动接入）`
        : `此山门在${REGION_NAMES[selfRegion] || selfRegion} · 你的时区最近是${REGION_NAMES[mine] || mine}`;
    }
  }
})();

function hallQuery() {
  const parts = [];
  if (myHall.room) parts.push(`room=${myHall.room}`);
  if (myHall.instance !== null) parts.push(`instance=${myHall.instance}`);
  if (myHall.region) parts.push(`region=${myHall.region}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

// 堂院铭牌：点击回山门换堂
document.getElementById('hall-chip').addEventListener('click', () => {
  location.href = './';
});

// 山门选区：按地理分区折叠展示全部省级行政区（含港澳台）
{
  const picker = document.getElementById('region-picker');
  const cur = params.get('region') || '';
  for (const zone of ZONES) {
    const rs = REGIONS.filter((r) => r.zone === zone.id);
    if (!rs.length) continue;
    const details = document.createElement('details');
    details.className = 'zone';
    if (cur && rs.some((r) => r.id === cur)) details.open = true;
    const summary = document.createElement('summary');
    summary.textContent = zone.name;
    details.appendChild(summary);
    const box = document.createElement('div');
    box.className = 'zone-items';
    for (const r of rs) {
      const a = document.createElement('a');
      a.className = 'hall small' + (r.id === cur ? ' primary' : '');
      a.href = `./?region=${r.id}`;
      a.title = `${SCENERY[r.scenery]?.name || ''} · ${r.landmark ? r.landmark.name : SCENERY[r.scenery]?.desc || ''}`;
      a.textContent = r.name;
      box.appendChild(a);
    }
    details.appendChild(box);
    picker.appendChild(details);
  }
}

// ---------- 基础 ----------
const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (err) {
  // WebGL 不可用时保留入场层，给出可读的降级说明，而不是白屏/静默失败
  const line = document.getElementById('region-line');
  if (line) line.textContent = '当前浏览器无法创建 WebGL 场景，请使用最新版 Chrome / Safari 或开启硬件加速。';
  const hint = document.querySelector('#enter small');
  if (hint) hint.textContent = '当前设备暂不支持 3D 场景';
  const enterBox = document.getElementById('enter');
  if (enterBox) enterBox.style.cursor = 'default';
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const { scene, camera, anchors, update: sceneUpdate } = buildScene(THREE, (() => {
  const r = regionById(params.get('region'));
  return r ? { scenery: r.scenery, landmark: r.landmark } : { scenery: 'default', landmark: null };
})());
const smoke = new Smoke(THREE, scene);
const motes = new Motes(THREE, scene);
const lanterns = new Lanterns(THREE, scene);
const ripples = new Ripples(THREE, scene);
smoke.addEmitter(anchors.smokeBase.x, anchors.smokeBase.y, anchors.smokeBase.z, 1.1); // 炉中常香

// ---------- 相机：横竖屏各自构图 ----------
let camBase = { y: 7.2, lookY: 1.3, fov: 46 };
function applyCameraMode() {
  const portrait = innerHeight / innerWidth > 1;
  camBase = portrait ? { y: 8.7, lookY: 2.1, fov: 52 } : { y: 7.2, lookY: 1.3, fov: 46 };
  camera.position.z = portrait ? 13.8 : 12.8;
  if (camera.fov !== camBase.fov) {
    camera.fov = camBase.fov;
    camera.updateProjectionMatrix();
  }
}
applyCameraMode();

// ---------- 音频 ----------
const audio = new HallAudio();
let muted = false;

// ---------- 我 ----------
const myAvatar = createAvatar(THREE, { color: 0x5a6b7a, name: '', self: true });
scene.add(myAvatar.group);
myAvatar.group.position.set((Math.random() - 0.5) * 6, 0, 5);

const me = {
  moving: false,
  target: null,        // Vector3
  heading: Math.PI,
  pendingAction: null, // { name, args }
  sitting: false,
  sitSpot: null,
};

// ---------- 其他香客 ----------
const others = new Map(); // id -> { avatar, tx, tz, tr }
function colorOf(id) { return ROBE_COLORS[id % ROBE_COLORS.length]; }

function addOther(u) {
  if (others.has(u.id) || u.id === net.id) return;
  const av = createAvatar(THREE, { color: colorOf(u.id), name: u.name });
  av.group.position.set(u.x, 0, u.z);
  av.group.rotation.y = u.r || 0;
  if (u.action === 'sit') av.play('sit');
  scene.add(av.group);
  others.set(u.id, { avatar: av, tx: u.x, tz: u.z, tr: u.r || 0 });
}
function removeOther(id) {
  const o = others.get(id);
  if (!o) return;
  scene.remove(o.avatar.group);
  others.delete(id);
}

// ---------- 联机 ----------
const onlineEl = document.getElementById('online');
const modeTag = document.getElementById('mode-tag');
let userCount = 0;
let soloHinted = false;

const net = new Net({
  onInit(msg) {
    myAvatar.setName(msg.name);
    // 堂院铭牌与标题（以服务端分派的为准：随缘入堂时回填）
    myHall.room = msg.room;
    myHall.instance = msg.instance;
    myHall.region = msg.region;
    const rn = regionById(msg.region);
    const hallText = `${rn ? rn.name + ' · ' : ''}${msg.roomName} · ${cnNum(msg.instance + 1)}院`;
    document.getElementById('hall-chip').textContent = hallText;
    document.title = `云水堂 · ${rn ? rn.name + ' · ' : ''}${msg.roomName}${msg.instance > 0 ? '（' + cnNum(msg.instance + 1) + '院）' : ''}`;
    for (const u of msg.users) {
      if (u.id === msg.id) {
        myAvatar.group.position.set(u.x, 0, u.z);
      } else {
        addOther(u);
      }
    }
    userCount = msg.users.length;
    setTotalMerit(msg.totalMerit);
    updateOnlineChip();
    modeTag.style.display = 'none';
    toast(`已入云水堂，与 ${userCount - 1} 位香客静默共处`);
  },
  onReconnected() {
    modeTag.style.display = 'none';
    updateOnlineChip();
    toast('网络波动，已回到堂中', 2000);
  },
  onRoster(list) {
    // 对账：以服务端名单为准，清幽灵、补漏网
    const alive = new Set(list.filter((u) => u.id !== net.id).map((u) => u.id));
    for (const id of [...others.keys()]) {
      if (!alive.has(id)) removeOther(id);
    }
    for (const u of list) {
      if (u.id === net.id) continue;
      if (!others.has(u.id)) addOther(u);
      else {
        const o = others.get(u.id);
        o.tx = u.x; o.tz = u.z; o.tr = u.r;
      }
    }
    userCount = list.length;
    updateOnlineChip();
  },
  onJoin(msg) {
    addOther(msg);
    userCount++;
    updateOnlineChip();
    // 有人入堂：风铃一响，边缘金光淡淡拂过
    audio.windbell();
    toast(`${msg.name} 入堂`, 1800);
    const flash = document.getElementById('edge-flash');
    flash.classList.add('on');
    setTimeout(() => flash.classList.remove('on'), 200);
  },
  onLeave(msg) {
    removeOther(msg.id);
    userCount = Math.max(0, userCount - 1);
    updateOnlineChip();
  },
  onMove(msg) {
    const o = others.get(msg.id);
    if (!o) return;
    o.tx = msg.x; o.tz = msg.z; o.tr = msg.r;
  },
  onAction(msg) {
    const o = others.get(msg.id);
    if (!o) return;
    const a = msg.a;
    if (a === 'sit') o.avatar.play('sit');
    else if (a === 'stand') o.avatar.play('stand');
    else if (a === 'muyu' || a === 'qing') o.avatar.play('knock', { dur: 0.7 });
    else if (a === 'bow') o.avatar.play('bow', { dur: 3.2 });
    else if (a === 'incense') o.avatar.play('incense', { dur: 1.6 });
    // 近处的声音才听得见
    const d = o.avatar.group.position.distanceTo(myAvatar.group.position);
    if (d < 6) {
      if (a === 'muyu') audio.tok();
      if (a === 'qing') audio.qing();
    }
  },
  onMerit(msg) { setTotalMerit(msg.total); },
  onLantern(msg) { lanterns.release(msg.text); },
  onFull(msg) {
    // 本院已满：自动移步下一院（如 Sansa 满员开新堂）
    const next = typeof msg?.suggest === 'number' ? msg.suggest : (myHall.instance || 0) + 1;
    if (next > 60) { toast('今日香客如云，且待片刻再来'); return; }
    myHall.instance = next;
    toast('本院已满，移步' + (ROOM_NAMES[myHall.room] || '新') + cnNum(next + 1) + '院');
    try {
      const u = new URL(location.href);
      u.searchParams.set('room', myHall.room);
      u.searchParams.set('instance', String(next));
      if (myHall.region) u.searchParams.set('region', myHall.region);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    setTimeout(() => net.connect(hallQuery()), 500);
  },
  onOffline() {
    modeTag.style.display = '';
    modeTag.textContent = '·单机';
    userCount = 0;
    for (const id of [...others.keys()]) removeOther(id);
    updateOnlineChip(true);
    // 静态托管（如 GitHub Pages）首次进入：说明能玩什么、缺什么
    if (!myHall.room) {
      const r = regionById(myHall.region);
      document.getElementById('hall-chip').textContent = `${r ? r.name + ' · ' : ''}单机预览`;
    }
    if (!soloHinted) {
      soloHinted = true;
      toast('单机预览 · 多人共处需部署服务端', 4200);
    }
  },
});

function updateOnlineChip(solo = false) {
  onlineEl.textContent = solo || !net.online ? '独坐堂中' : `堂内 ${userCount} 人`;
}

// ---------- 功德 ----------
const KEY = 'yst_merit';
let myMerit = parseInt(localStorage.getItem(KEY) || '0', 10) || 0;
const meritMine = document.getElementById('merit-mine');
const meritAll = document.getElementById('merit-all');
meritMine.textContent = myMerit;

function setTotalMerit(v) { meritAll.textContent = v ?? 0; }

function gainMerit(n, label = '功德') {
  myMerit += n;
  localStorage.setItem(KEY, String(myMerit));
  meritMine.textContent = myMerit;
  net.sendMerit(n);
  floatMerit(`+${n} ${label}`);
}

function floatMerit(text) {
  const v = myAvatar.group.position.clone();
  v.y += 1.4;
  v.project(camera);
  const el = document.createElement('div');
  el.className = 'merit-float';
  el.textContent = text;
  el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
  el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
  document.getElementById('hud').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

// ---------- Toast ----------
const toastEl = document.getElementById('toast');
let toastTimer = null;
function toast(text, ms = 2600) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

// ---------- 行走 ----------
const BOUND = { x: 6.2, zMin: -6.8, zMax: 6.4 };
const SPEED = 2.3;
const keys = {};

addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.key.toLowerCase()] = true;
  me.target = null;
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function clearKeys() { for (const k in keys) keys[k] = false; me.target = null; }
addEventListener('blur', clearKeys);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });

// 点击地面行走
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
canvas.addEventListener('pointerdown', (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(floorPlane, hit)) {
    hit.x = THREE.MathUtils.clamp(hit.x, -BOUND.x, BOUND.x);
    hit.z = THREE.MathUtils.clamp(hit.z, BOUND.zMin, BOUND.zMax);
    me.target = hit;
    me.pendingAction = null; // 手动走动会取消待执行的动作
    ripples.spawn(hit.x, hit.z); // 落点金色涟漪
    if (me.sitting) doStand();
  }
});

// 视角轻随鼠标
let parallax = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  parallax.x = (e.clientX / innerWidth - 0.5) * 2;
  parallax.y = (e.clientY / innerHeight - 0.5) * 2;
});

// ---------- 动作 ----------
const wishMask = document.getElementById('wish-mask');
const wishText = document.getElementById('wish-text');
const sitBtn = document.querySelector('[data-act="sit"]');

function nearestCushion() {
  let best = null, bd = 1e9;
  for (const c of anchors.cushions) {
    const d = (c.x - myAvatar.group.position.x) ** 2 + (c.z - myAvatar.group.position.z) ** 2;
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

function walkThen(name, spot, fn) {
  me.pendingAction = { name, spot, fn };
  me.target = new THREE.Vector3(spot.x, 0, spot.z);
}

let muyuCombo = 0;
let muyuLast = 0;

const ACTIONS = {
  muyu() { walkThen('muyu', anchors.muyu, () => {
    myAvatar.play('knock', { dur: 0.7 });
    // 连击手感：节奏内音高半音爬升，十连入定
    const now = performance.now();
    muyuCombo = (now - muyuLast < 1500) ? muyuCombo + 1 : 1;
    muyuLast = now;
    const pitch = Math.min(7, Math.floor((muyuCombo - 1) / 3));
    setTimeout(() => audio.tok(pitch), 220);
    navigator.vibrate?.(12);
    if (muyuCombo % 10 === 0) {
      setTimeout(() => { audio.qing(); floatMerit('入 定'); }, 500);
    }
    gainMerit(1);
    net.sendAction('muyu', anchors.muyu.x, anchors.muyu.z);
  }); },
  qing() { walkThen('qing', anchors.qing, () => {
    myAvatar.play('knock', { dur: 0.7 });
    setTimeout(() => audio.qing(), 220);
    gainMerit(2);
    net.sendAction('qing', anchors.qing.x, anchors.qing.z);
  }); },
  incense() { walkThen('incense', anchors.burner, () => {
    myAvatar.play('incense', { dur: 1.6 });
    setTimeout(() => {
      smoke.addEmitter(anchors.smokeBase.x, anchors.smokeBase.y, anchors.smokeBase.z, 0.5, 60);
      toast('香已上，心已诚', 1800);
    }, 900);
    gainMerit(3);
    net.sendAction('incense', anchors.burner.x, anchors.burner.z);
  }); },
  bow() {
    const c = nearestCushion();
    walkThen('bow', c, () => {
      myAvatar.play('bow', { dur: 3.4 });
      gainMerit(2);
      net.sendAction('bow', c.x, c.z);
    });
  },
  sit() {
    if (me.sitting) { doStand(); return; }
    const c = nearestCushion();
    walkThen('sit', c, () => doSit(c));
  },
  lantern() { openWish(); },
};

function doSit(c) {
  me.sitting = true;
  me.sitSpot = c;
  myAvatar.group.position.set(c.x, 0, c.z);
  myAvatar.group.rotation.y = Math.PI; // 面向香案
  myAvatar.play('sit');
  net.sendAction('sit', c.x, c.z);
  sitBtn.innerHTML = '起身<small>继续行脚</small>';
  sitBtn.classList.add('on');
  startBreath();
}

function doStand() {
  me.sitting = false;
  me.sitSpot = null;
  myAvatar.play('stand');
  net.sendAction('stand', myAvatar.group.position.x, myAvatar.group.position.z);
  sitBtn.innerHTML = '静坐<small>观呼吸</small>';
  sitBtn.classList.remove('on');
  stopBreath();
}

// ---------- 静坐呼吸引导（吸 4s - 停 2s - 呼 6s，一轮 +1 息） ----------
let breathTimer = null;
function startBreath() {
  const el = document.getElementById('breath');
  const ring = document.getElementById('breath-ring');
  const label = document.getElementById('breath-label');
  el.classList.add('show');
  const phases = [
    { name: '吸', dur: 4000, scale: 1 },
    { name: '停', dur: 2000, scale: 1 },
    { name: '呼', dur: 6000, scale: 0.55 },
  ];
  let i = 0;
  ring.style.transitionDuration = '0s';
  ring.style.transform = 'scale(0.55)';
  const step = () => {
    const p = phases[i % 3];
    label.textContent = p.name;
    // 强制重排后再设时长，保证首个过渡生效
    void ring.offsetWidth;
    ring.style.transitionDuration = p.dur + 'ms';
    ring.style.transform = `scale(${p.scale})`;
    breathTimer = setTimeout(() => {
      i++;
      if (i % 3 === 0) gainMerit(1, '息');
      step();
    }, p.dur);
  };
  step();
}
function stopBreath() {
  clearTimeout(breathTimer);
  document.getElementById('breath').classList.remove('show');
}

document.querySelectorAll('.act').forEach((btn) => {
  const act = btn.dataset.act;
  const cool = (act === 'muyu' || act === 'qing') ? 320 : 0; // 敲击类节流，防止连点刷功德
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    audio.ensure();
    ACTIONS[act]?.();
    if (cool) {
      btn.disabled = true;
      setTimeout(() => { btn.disabled = false; }, cool);
    }
  });
});

// ---------- 许愿 ----------
let wishTrigger = null;
function openWish() {
  wishTrigger = document.activeElement;
  wishMask.classList.add('show');
  wishText.value = '';
  const hud = document.getElementById('hud');
  if (hud) hud.inert = true;
  setTimeout(() => wishText.focus(), 50);
}
function closeWish() {
  wishMask.classList.remove('show');
  const hud = document.getElementById('hud');
  if (hud) hud.inert = false;
  if (wishTrigger && typeof wishTrigger.focus === 'function') wishTrigger.focus({ preventScroll: true });
  wishTrigger = null;
}
document.getElementById('wish-cancel').addEventListener('click', closeWish);
wishMask.addEventListener('click', (e) => { if (e.target === wishMask) closeWish(); });
document.getElementById('wish-release').addEventListener('click', releaseWish);
wishText.addEventListener('keydown', (e) => { if (e.key === 'Enter') releaseWish(); });

function releaseWish() {
  const text = wishText.value.trim().slice(0, 12);
  closeWish();
  lanterns.release(text);
  net.sendLantern(text);
  audio.chime();
  gainMerit(3, '愿');
  toast(text ? `「${text}」已随灯升起` : '空灯亦载心', 2200);
}
document.addEventListener('keydown', (e) => {
  if (!wishMask.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); closeWish(); return; }
  if (e.key !== 'Tab') return;
  const focusables = [...document.querySelectorAll('#wish button, #wish input, #wish [href], #wish [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

// ---------- 静音 ----------
const muteChip = document.getElementById('btn-mute');
muteChip.addEventListener('click', () => {
  muted = !muted;
  audio.setMuted(muted);
  document.getElementById('mute-state').textContent = muted ? '关' : '开';
  muteChip.classList.toggle('dim', muted);
  muteChip.setAttribute('aria-pressed', String(muted));
});

// ---------- 入场 ----------
const enter = document.getElementById('enter');
const hallAuto = document.getElementById('hall-auto');
let entered = false;
function enterHall() {
  if (entered) return;
  entered = true;
  audio.ensure();
  enter.classList.add('hide');
  enter.inert = true;
  enter.setAttribute('aria-hidden', 'true');
  net.connect(hallQuery());
  enter.removeEventListener('click', onEnterClick);
}
function onEnterClick(e) {
  // 选堂/选区链接与折叠面板自行处理，不触发入堂；避免“点开地区就进堂”
  if (e.target.closest('#hall-picker a, #region-picker a, #enter summary, #enter details, #enter input, #enter button')) return;
  enterHall();
}
enter.addEventListener('click', onEnterClick);
// 随缘入堂是原生 button，点击/键盘都由浏览器处理
if (hallAuto) hallAuto.addEventListener('click', enterHall);

// ---------- 主循环 ----------
const clock = new THREE.Clock();
let moveReport = 0;

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // --- 我的移动 ---
  let moved = false;
  let dirX = 0, dirZ = 0;
  if (keys['w'] || keys['arrowup']) dirZ -= 1;
  if (keys['s'] || keys['arrowdown']) dirZ += 1;
  if (keys['a'] || keys['arrowleft']) dirX -= 1;
  if (keys['d'] || keys['arrowright']) dirX += 1;

  if ((dirX || dirZ) && !me.sitting) {
    const len = Math.hypot(dirX, dirZ);
    dirX /= len; dirZ /= len;
    me.target = null;
    me.pendingAction = null;
    step(dt * SPEED * dirX, dt * SPEED * dirZ);
    me.heading = Math.atan2(dirX, dirZ);
    moved = true;
  } else if (me.target && !me.sitting) {
    const p = myAvatar.group.position;
    const dx = me.target.x - p.x, dz = me.target.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.06) {
      me.target = null;
      if (me.pendingAction) {
        const { fn } = me.pendingAction;
        me.pendingAction = null;
        fn?.();
        moved = true; // 报告最终位置
      }
    } else {
      const stepLen = Math.min(dt * SPEED, d);
      step((dx / d) * stepLen, (dz / d) * stepLen);
      me.heading = Math.atan2(dx / d, dz / d);
      moved = true;
    }
  }

  function step(dx, dz) {
    const p = myAvatar.group.position;
    p.x = THREE.MathUtils.clamp(p.x + dx, -BOUND.x, BOUND.x);
    p.z = THREE.MathUtils.clamp(p.z + dz, BOUND.zMin, BOUND.zMax);
  }

  myAvatar.walking = moved;
  // 平滑转向
  let diff = me.heading - myAvatar.group.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  myAvatar.group.rotation.y += diff * Math.min(1, dt * 10);
  myAvatar.update(dt, t);

  if (moved) {
    moveReport += dt;
    if (moveReport > 0.05) {
      net.sendMove(p2(myAvatar.group.position.x), p2(myAvatar.group.position.z), p2(myAvatar.group.rotation.y));
      moveReport = 0;
    }
  }

  // --- 其他香客 ---
  for (const o of others.values()) {
    const g = o.avatar.group.position;
    const dx = o.tx - g.x, dz = o.tz - g.z;
    const d = Math.hypot(dx, dz);
    if (d > 3) { g.set(o.tx, 0, o.tz); } // 远距瞬移（刚入堂）
    else if (d > 0.02) {
      const stepLen = Math.min(dt * SPEED, d);
      g.x += (dx / d) * stepLen;
      g.z += (dz / d) * stepLen;
      o.avatar.walking = true;
      const heading = Math.atan2(dx / d, dz / d);
      o.avatar.group.rotation.y = lerpAngle(o.avatar.group.rotation.y, heading, dt * 8);
    } else {
      o.avatar.walking = false;
      o.avatar.group.rotation.y = lerpAngle(o.avatar.group.rotation.y, o.tr, dt * 5);
    }
    o.avatar.update(dt, t);
  }

  // --- 特效与场景 ---
  smoke.update(dt, t);
  motes.update(dt, t);
  lanterns.update(dt, t);
  ripples.update(dt);
  sceneUpdate(t);

  // --- 相机视差（按横竖屏构图基准） ---
  camera.position.x += ((parallax.x * 0.55) - camera.position.x) * dt * 2;
  camera.position.y += ((camBase.y - parallax.y * 0.3) - camera.position.y) * dt * 2;
  camera.lookAt(0, camBase.lookY, -2.2);

  renderer.render(scene, camera);
}

function lerpAngle(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, k);
}
function p2(v) { return Math.round(v * 100) / 100; }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  applyCameraMode();
});

tick();
