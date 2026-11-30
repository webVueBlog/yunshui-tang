// 云水堂 —— 静修堂多人共处服务端
// 架构（对齐 Sansa: ?room=maru&instance=0&region=apac）：
//   region  全球区域，本进程是一个区域节点（env REGION，默认 apac）
//   room    堂（莲花堂/青云堂/明心堂），URL ?room=xxx
//   instance 同堂分院，满员自动开新院（env CAP，默认 120）
// 静态文件 + WebSocket 房间同步（在场、移动、动作、天灯、功德）
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8923;
const REGION = process.env.REGION || 'apac';           // 本节点所在区域
const CAP = parseInt(process.env.CAP || '120', 10);    // 每院限员
// 全球区域表（env）：REGIONS='apac,na=https://na.example.com,eu=https://eu.example.com'
// 缺省只有本区域；部署多节点时填各区域入口，客户端按时区自动跳最近山门
const PUBLIC_DIR = path.join(__dirname, 'public');

const ROOMS = [
  { id: 'lianhua', name: '莲花堂' },
  { id: 'qingyun', name: '青云堂' },
  { id: 'mingxin', name: '明心堂' },
];
const DEFAULT_ROOM = 'lianhua';
const ACTIONS = new Set(['muyu', 'qing', 'bow', 'sit', 'stand', 'incense']);

// 区域 id 全集（与 public/js/regions.js 保持同步）
const REGION_IDS = [
  'beijing', 'tianjin', 'hebei', 'shanxi', 'neimenggu',
  'liaoning', 'jilin', 'heilongjiang',
  'shanghai', 'jiangsu', 'zhejiang', 'anhui', 'fujian', 'jiangxi', 'shandong',
  'henan', 'hubei', 'hunan',
  'guangdong', 'guangxi', 'hainan',
  'chongqing', 'sichuan', 'guizhou', 'yunnan', 'xizang',
  'shaanxi', 'gansu', 'qinghai', 'ningxia', 'xinjiang',
  'hongkong', 'macau', 'taiwan',
  'apac', 'na', 'eu',
];
const validRegion = (id) => (REGION_IDS.includes(id) ? id : '');
const roomName = (id) => (ROOMS.find((r) => r.id === id) || { name: '莲花堂' }).name;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function parseRegions() {
  const out = {};
  for (const part of String(process.env.REGIONS || REGION).split(',')) {
    const [id, url] = part.split('=');
    if (id) out[id.trim()] = (url || '').trim();
  }
  return out;
}
const REGIONS = parseRegions();
// 省级堂枢纽：所有省份堂统一落在这个节点，避免同一省份按接入大区被拆成多个互不相通的堂
const PROVINCE_HUB = process.env.PROVINCE_HUB || REGION;

// ---------- 状态 ----------
// 池 key：`region:room` —— 同区同堂才共处（区 = 全球大区或某省级行政区）
// halls: poolKey -> { merit, instances: Map<instIdx, Map<id, user>> }
const halls = new Map();
const getHall = (poolKey) => {
  if (!halls.has(poolKey)) halls.set(poolKey, { merit: 0, instances: new Map() });
  return halls.get(poolKey);
};
const users = new Map(); // id -> { ws, poolKey, region, roomId, inst, name, x, z, r, action, alive }
let nextId = 1;

// 功德持久化（按 区:堂 分开；兼容两代旧格式）
// MERIT_FILE 可指向数据卷（如容器内 /data/merit.json），缺省写在项目目录
const MERIT_FILE = process.env.MERIT_FILE || path.join(__dirname, 'merit.json');
try {
  const saved = JSON.parse(fs.readFileSync(MERIT_FILE, 'utf8'));
  if (typeof saved.totalMerit === 'number') {
    getHall(`apac:${DEFAULT_ROOM}`).merit = saved.totalMerit; // 第一代：单一数字
  } else {
    for (const [k, v] of Object.entries(saved)) {
      if (ROOMS.some((r) => r.id === k)) getHall(`apac:${k}`).merit = v || 0; // 第二代：按堂
      else halls.set(k, { merit: v || 0, instances: new Map() });            // 第三代：按区:堂
    }
  }
} catch { /* 首次启动 */ }
function persistMerit(cb) {
  const dump = {};
  for (const [k, h] of halls) if (h.merit > 0) dump[k] = h.merit;
  const tmp = MERIT_FILE + '.tmp';
  fs.writeFile(tmp, JSON.stringify(dump), (err) => {
    if (err) { console.error('merit 写入失败', err.message); if (cb) cb(err); return; }
    fs.rename(tmp, MERIT_FILE, (renameErr) => {
      if (renameErr) console.error('merit 替换失败', renameErr.message);
      if (cb) cb(renameErr || null);
    });
  });
}
setInterval(() => persistMerit(), 30000);
process.on('SIGINT', () => { persistMerit(() => process.exit(0)); });
process.on('SIGTERM', () => { persistMerit(() => process.exit(0)); });

const ZEN_WORDS = ['清心', '明尘', '云水', '静观', '无念', '拾光', '听松', '望山', '煮雪', '煮茶', '观云', '枕流', '归一', '守拙', '知常', '抱朴', '若水', '坐忘', '心斋', '见素'];
function randomName() {
  return ZEN_WORDS[Math.floor(Math.random() * ZEN_WORDS.length)] + '客';
}

const instUsers = (poolKey, inst) => {
  const hall = getHall(poolKey);
  if (!hall.instances.has(inst)) hall.instances.set(inst, new Map());
  return hall.instances.get(inst);
};
const roster = (poolKey, inst) =>
  [...instUsers(poolKey, inst).entries()].map(([id, u]) => ({ id, name: u.name, x: u.x, z: u.z, r: u.r, action: u.action }));

function toInstance(poolKey, inst, msg, exceptId = null) {
  const raw = JSON.stringify(msg);
  for (const [id, u] of instUsers(poolKey, inst)) {
    if (id === exceptId) continue;
    if (u.ws.readyState === 1) u.ws.send(raw);
  }
}
function toPool(poolKey, msg) {
  const raw = JSON.stringify(msg);
  for (const [, u] of users) {
    if (u.poolKey !== poolKey || u.ws.readyState !== 1) continue;
    u.ws.send(raw);
  }
}

// ---------- HTTP：静态 + 区域/堂信息 ----------
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/regions') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' });
    res.end(JSON.stringify({ self: REGION, provinceHub: PROVINCE_HUB, regions: REGIONS }));
    return;
  }
  if (url.pathname === '/api/hall') {
    const roomId = validRoom(url.searchParams.get('room')) || DEFAULT_ROOM;
    const region = validRegion(url.searchParams.get('region')) || 'apac';
    const poolKey = `${region}:${roomId}`;
    const hall = getHall(poolKey);
    const counts = [...hall.instances.entries()].map(([i, m]) => ({ instance: i, count: m.size }));
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' });
    res.end(JSON.stringify({ room: roomId, region, cap: CAP, instances: counts, merit: hall.merit }));
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('400');
    return;
  }
  // 防目录穿越：解析后必须仍位于 public/ 内（含编码的 ..%2f 变体）
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.resolve(PUBLIC_DIR, relative);
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404');
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('404');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const validRoom = (id) => ROOMS.some((r) => r.id === id) ? id : null;

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024, perMessageDeflate: false });

wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://localhost').searchParams;
  const roomId = validRoom(q.get('room')) || DEFAULT_ROOM;
  // 区：全球大区或省级行政区（?region=guangdong）；未带则归入本节点大区
  const region = validRegion(q.get('region')) || REGION;
  const poolKey = `${region}:${roomId}`;
  const instParam = q.get('instance');
  const hall = getHall(poolKey);

  // 选院：无 instance 参数 = 随缘（第一所有空位的院）；指定则去该院
  let inst;
  if (instParam === null || instParam === '') {
    inst = 0;
    while (instUsers(poolKey, inst).size >= CAP) inst++;
  } else {
    inst = Math.max(0, parseInt(instParam, 10) || 0);
  }
  if (instUsers(poolKey, inst).size >= CAP) {
    // 本院已满：建议下一院（客户端会自动换院重进）
    let next = inst + 1;
    while (instUsers(poolKey, next).size >= CAP) next++;
    ws.send(JSON.stringify({ t: 'full', room: roomId, suggest: next, cap: CAP }));
    ws.close();
    return;
  }

  const id = nextId++;
  const name = randomName();
  const x = (Math.random() - 0.5) * 8;
  const z = 4 + Math.random() * 1.5;
  users.set(id, { ws, poolKey, region, roomId, inst, name, x, z, r: 0, action: 'idle', alive: true });
  instUsers(poolKey, inst).set(id, users.get(id));

  ws.send(JSON.stringify({
    t: 'init', id, name,
    room: roomId, roomName: roomName(roomId), instance: inst, cap: CAP, region,
    users: roster(poolKey, inst),
    totalMerit: hall.merit,
  }));
  toInstance(poolKey, inst, { t: 'join', id, name, x, z, r: 0, action: 'idle' }, id);

  const rate = { window: Date.now(), count: 0, merit: 0, lastMerit: 0 };
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const u = users.get(id);
    if (!u) return;

    const now = Date.now();
    if (now - rate.window > 1000) { rate.window = now; rate.count = 0; rate.merit = 0; }
    rate.count++;
    if (rate.count > 60) return; // 单连接每秒最多 60 条，移动 8Hz 足够

    switch (msg.t) {
      case 'move': {
        const x = Number(msg.x), z = Number(msg.z), r = Number(msg.r);
        if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(r)) return;
        u.x = clamp(x, -6.4, 6.4);
        u.z = clamp(z, -7, 6.4);
        u.r = clamp(r, -Math.PI * 2, Math.PI * 2);
        toInstance(poolKey, inst, { t: 'move', id, x: u.x, z: u.z, r: u.r }, id);
        break;
      }
      case 'action': // muyu | qing | bow | sit | stand | incense
        if (!ACTIONS.has(msg.a)) return;
        u.action = msg.a;
        toInstance(poolKey, inst, { t: 'action', id, a: msg.a }, id);
        break;
      case 'merit': {
        if (now - rate.lastMerit < 100) return; // 单连接最多 10 次/秒
        rate.lastMerit = now;
        const n = Number(msg.n);
        if (!Number.isFinite(n)) return;
        hall.merit += Math.max(0, Math.min(10, Math.floor(n)));
        toPool(poolKey, { t: 'merit', total: hall.merit, by: id }); // 全堂共修：跨院同步
        break;
      }
      case 'lantern': {
        const text = String(msg.text || '').replace(/[\u0000-\u001f]/g, '').slice(0, 30);
        toInstance(poolKey, inst, { t: 'lantern', id, text }, id);
        break;
      }
    }
  });

  ws.on('close', () => {
    users.delete(id);
    const iu = hall.instances.get(inst);
    if (iu) { iu.delete(id); if (iu.size === 0) hall.instances.delete(inst); }
    toInstance(poolKey, inst, { t: 'leave', id });
  });
  ws.on('error', () => {});
  ws.on('pong', () => { if (users.get(id)) users.get(id).alive = true; });
});

// 每院 15 秒名单对账：客户端自愈 join/leave 丢失造成的幽灵
setInterval(() => {
  for (const [poolKey, hall] of halls) {
    for (const [inst, iu] of hall.instances) {
      if (iu.size > 0) toInstance(poolKey, inst, { t: 'roster', users: roster(poolKey, inst) });
    }
  }
}, 15000);

// 心跳：30 秒清理断线僵尸
setInterval(() => {
  for (const [id, u] of users) {
    if (!u.alive) {
      u.ws.terminate();
      const iu = halls.get(u.poolKey)?.instances.get(u.inst);
      if (iu) { iu.delete(id); if (iu.size === 0) halls.get(u.poolKey).instances.delete(u.inst); }
      users.delete(id);
      toInstance(u.poolKey, u.inst, { t: 'leave', id });
      continue;
    }
    u.alive = false;
    try { u.ws.ping(); } catch { /* ignore */ }
  }
}, 30000);

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

server.listen(PORT, () => {
  console.log(`云水堂已开山门: http://127.0.0.1:${PORT}  [区域 ${REGION} · 每院限员 ${CAP}]`);
  console.log(`堂院: ${ROOMS.map((r) => `${r.name}(${r.id})`).join(' / ')}   全球区域表: ${JSON.stringify(REGIONS)}`);
});
