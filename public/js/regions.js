// 云水堂 · 区域总表
// 34 个省级行政区（含台湾、香港、澳门）+ 全球大区
// 每个区域：所属地理分区 zone、场景带 scenery、地标剪影 landmark

// 场景带（背景画卷的画法）
export const SCENERY = {
  plain:    { name: '华北平原', desc: '沃野千里，城堞连绵' },
  water:    { name: '江南水乡', desc: '河道如网，拱桥卧波' },
  mountain: { name: '西南山峦', desc: '层峦叠翠，梯田入云' },
  desert:   { name: '西北大漠', desc: '大漠孤烟，长河落日' },
  grass:    { name: '塞北草原', desc: '天苍野茫，风吹草低' },
  snow:     { name: '关东雪原', desc: '林海雪原，万籁俱寂' },
  highland: { name: '雪域高原', desc: '雪山绵延，经幡猎猎' },
  coast:    { name: '南海之滨', desc: '椰影婆娑，潮起潮落' },
  metro:    { name: '都会灯火', desc: '高楼林立，灯火如星' },
  default:  { name: '远山云水', desc: '千江有水千江月' },
};

// 地标剪影类型：tower 高塔 / pagoda 宝塔 / skyline 楼群 / palace 殿宇 / mount 名山 / bridge 长桥
export const ZONES = [
  { id: 'north',     name: '华北' },
  { id: 'northeast', name: '东北' },
  { id: 'east',      name: '华东' },
  { id: 'central',   name: '华中' },
  { id: 'south',     name: '华南' },
  { id: 'southwest', name: '西南' },
  { id: 'northwest', name: '西北' },
  { id: 'gat',       name: '港澳台' },
  { id: 'global',    name: '全球山门' },
];

export const REGIONS = [
  // —— 华北 ——
  { id: 'beijing',    name: '北京',   zone: 'north',     scenery: 'plain',    landmark: { type: 'palace',  name: '故宫角楼' } },
  { id: 'tianjin',    name: '天津',   zone: 'north',     scenery: 'plain',    landmark: { type: 'bridge',  name: '海河之眼' } },
  { id: 'hebei',      name: '河北',   zone: 'north',     scenery: 'plain',    landmark: { type: 'palace',  name: '山海关' } },
  { id: 'shanxi',     name: '山西',   zone: 'north',     scenery: 'plain',    landmark: { type: 'pagoda',  name: '应县木塔' } },
  { id: 'neimenggu',  name: '内蒙古', zone: 'north',     scenery: 'grass',    landmark: { type: 'mount',   name: '敕勒川' } },
  // —— 东北 ——
  { id: 'liaoning',   name: '辽宁',   zone: 'northeast', scenery: 'snow',     landmark: { type: 'palace',  name: '沈阳故宫' } },
  { id: 'jilin',      name: '吉林',   zone: 'northeast', scenery: 'snow',     landmark: { type: 'mount',   name: '长白山' } },
  { id: 'heilongjiang', name: '黑龙江', zone: 'northeast', scenery: 'snow',   landmark: { type: 'bridge',  name: '松花江' } },
  // —— 华东 ——
  { id: 'shanghai',   name: '上海',   zone: 'east',      scenery: 'metro',    landmark: { type: 'tower',   name: '东方明珠' } },
  { id: 'jiangsu',    name: '江苏',   zone: 'east',      scenery: 'water',    landmark: { type: 'pagoda',  name: '虎丘塔' } },
  { id: 'zhejiang',   name: '浙江',   zone: 'east',      scenery: 'water',    landmark: { type: 'tower',   name: '雷峰塔' } },
  { id: 'anhui',      name: '安徽',   zone: 'east',      scenery: 'water',    landmark: { type: 'mount',   name: '黄山' } },
  { id: 'fujian',     name: '福建',   zone: 'east',      scenery: 'coast',    landmark: { type: 'pagoda',  name: '鼓浪屿' } },
  { id: 'jiangxi',    name: '江西',   zone: 'east',      scenery: 'water',    landmark: { type: 'tower',   name: '滕王阁' } },
  { id: 'shandong',   name: '山东',   zone: 'east',      scenery: 'plain',    landmark: { type: 'mount',   name: '泰山' } },
  // —— 华中 ——
  { id: 'henan',      name: '河南',   zone: 'central',   scenery: 'plain',    landmark: { type: 'pagoda',  name: '少林寺塔' } },
  { id: 'hubei',      name: '湖北',   zone: 'central',   scenery: 'water',    landmark: { type: 'tower',   name: '黄鹤楼' } },
  { id: 'hunan',      name: '湖南',   zone: 'central',   scenery: 'water',    landmark: { type: 'tower',   name: '岳阳楼' } },
  // —— 华南 ——
  { id: 'guangdong',  name: '广东',   zone: 'south',     scenery: 'coast',    landmark: { type: 'tower',   name: '广州塔' } },
  { id: 'guangxi',    name: '广西',   zone: 'south',     scenery: 'mountain', landmark: { type: 'bridge',  name: '漓江' } },
  { id: 'hainan',     name: '海南',   zone: 'south',     scenery: 'coast',    landmark: { type: 'mount',   name: '五指山' } },
  // —— 西南 ——
  { id: 'chongqing',  name: '重庆',   zone: 'southwest', scenery: 'mountain', landmark: { type: 'skyline', name: '山城夜色' } },
  { id: 'sichuan',    name: '四川',   zone: 'southwest', scenery: 'mountain', landmark: { type: 'mount',   name: '峨眉山' } },
  { id: 'guizhou',    name: '贵州',   zone: 'southwest', scenery: 'mountain', landmark: { type: 'mount',   name: '黄果树' } },
  { id: 'yunnan',     name: '云南',   zone: 'southwest', scenery: 'highland', landmark: { type: 'mount',   name: '玉龙雪山' } },
  { id: 'xizang',     name: '西藏',   zone: 'southwest', scenery: 'highland', landmark: { type: 'palace',  name: '布达拉宫' } },
  // —— 西北 ——
  { id: 'shaanxi',    name: '陕西',   zone: 'northwest', scenery: 'desert',   landmark: { type: 'pagoda',  name: '大雁塔' } },
  { id: 'gansu',      name: '甘肃',   zone: 'northwest', scenery: 'desert',   landmark: { type: 'palace',  name: '嘉峪关' } },
  { id: 'qinghai',    name: '青海',   zone: 'northwest', scenery: 'highland', landmark: { type: 'bridge',  name: '青海湖' } },
  { id: 'ningxia',    name: '宁夏',   zone: 'northwest', scenery: 'desert',   landmark: { type: 'mount',   name: '贺兰山' } },
  { id: 'xinjiang',   name: '新疆',   zone: 'northwest', scenery: 'desert',   landmark: { type: 'mount',   name: '天山' } },
  // —— 港澳台 ——
  { id: 'hongkong',   name: '香港',   zone: 'gat',       scenery: 'metro',    landmark: { type: 'skyline', name: '维港灯火' } },
  { id: 'macau',      name: '澳门',   zone: 'gat',       scenery: 'metro',    landmark: { type: 'palace',  name: '大三巴' } },
  { id: 'taiwan',     name: '台湾',   zone: 'gat',       scenery: 'coast',    landmark: { type: 'tower',   name: '台北101' } },
  // —— 全球 ——
  { id: 'apac', name: '亚太', zone: 'global', scenery: 'default', landmark: null },
  { id: 'na',   name: '北美', zone: 'global', scenery: 'default', landmark: null },
  { id: 'eu',   name: '欧洲', zone: 'global', scenery: 'default', landmark: null },
];

export const regionById = (id) => REGIONS.find((r) => r.id === id) || null;
export const REGION_IDS = REGIONS.map((r) => r.id);
