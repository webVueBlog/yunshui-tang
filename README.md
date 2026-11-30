# 云水堂 · 在线静修

道佛共处一堂的多人在线静修之所——致敬韩国爆火的虚拟寺庙 Sansa（sansatemple.com），中式版本。

打开网页即入堂：无需注册、无需言语，与各地香客静默共处。可以敲木鱼、击磬、上香、叩拜、静坐观呼吸、放一盏载愿天灯。

## 运行

```bash
npm install        # 首次（只需 ws 一个依赖）
npm start          # 等价于 node server.js，默认 8923 端口；可用 PORT=xxx 指定
```

浏览器打开 <http://127.0.0.1:8923> 。开多个标签页/窗口即可看到彼此。

## 架构：room × instance × region（对齐 Sansa 的 URL 体验）

```
/?room=lianhua&instance=0&region=apac
```

| 层 | 含义 | 行为 |
|---|---|---|
| `room` | 堂（莲花堂/青云堂/明心堂） | 各堂独立在场/聊天区/功德池；URL 不带 room = 随缘入堂 |
| `instance` | 同堂分院 | 不带参数=随缘（服务端自动安排空院）；指定院满员时自动移步下一院（URL 同步更新） |
| `region` | 全球区域 | 客户端按**时区**本地判定区域（无需 IP 库），多区域部署时自动跳最近山门（会话级防循环） |

- 每院限员默认 120（`CAP` 环境变量），满员自动开新院
- **全堂功德跨院共享**（同堂各院同步），堂与堂独立持久化到 `merit.json`
- `/api/regions` 区域表、`/api/hall?room=xx` 堂况（人数/院/功德）
- 名单对账 15s/院、心跳 30s 清僵尸连接

## 全球化部署

每个区域部署一个节点，互相在环境变量里登记入口即可自动路由：

```bash
# 亚太节点（如新加坡）
REGION=apac PORT=80 REGIONS='apac,na=https://na.your-domain.com,eu=https://eu.your-domain.com' node server.js

# 北美节点
REGION=na PORT=80 REGIONS='apac=https://apac.your-domain.com,na,eu=https://eu.your-domain.com' node server.js

# 欧洲节点
REGION=eu PORT=80 REGIONS='apac=https://apac.your-domain.com,na=https://na.your-domain.com,eu' node server.js
```

- 用户打开任一节点：浏览器时区判定最近区域 → 若不是当前节点则自动跳转（保留 room/instance 参数）
- 单节点也能跑：缺省 `REGION=apac`，不跳转，只显示探测文案
- 建议配 GeoDNS（如 Cloudflare 的地理路由）把 `sansa.your-domain.com` 直接解析到最近节点，连跳转都省了


## 技术栈

- **服务端**：Node.js 原生 http + ws，单文件（`server.js`）
  - 静态托管 `public/`
  - WebSocket 房间：在场名单 / 移动（8Hz 节流）/ 动作广播 / 天灯许愿 / 全堂功德累计
  - 心跳清理僵尸连接；每 15 秒广播名单，客户端自动对账自愈
- **客户端**：Three.js r180（本地 `public/js/vendor/three.module.js`，MIT）+ 原生 ES Modules，零构建
  - 场景全程序化建模：月洞门、匾额、佛/道挂轴、楹联、香案、铜炉、烛台、木鱼、磬、蒲团阵、檐下灯笼
  - 所有贴图由 Canvas 现场绘制（木地板、远山、匾额字、挂轴字），无任何外部资源
  - 粒子特效：香烟、殿内浮尘、载愿天灯
  - 音效全部 WebAudio 实时合成：木鱼 tok、磬泛音、远钟、天灯风铃、低频氛围嗡鸣（无音频文件）
  - 断线自动降级为单机模式，静默重连
- **数据**：个人功德存 localStorage；全堂功德存服务端内存

## 目录

```
server.js            服务端（静态 + WebSocket 房间）
public/index.html    页面骨架 + UI + 样式
public/js/main.js    主程序：输入/行走/动作/相机/循环
public/js/scene.js   场景搭建与 Canvas 贴图
public/js/avatar.js  香客角色建模与动作动画
public/js/fx.js      烟/尘/天灯粒子
public/js/audio.js   WebAudio 合成音效
public/js/net.js     WebSocket 客户端（断线降级单机）
public/js/vendor/    Three.js 0.180.0 本地依赖（three.module.js + three.core.js，MIT）
```

## 部署到公网

任何支持 WebSocket 的 Node 主机都能跑（Render / Railway / Fly.io / 自有 VPS，多区域见上文）。若套 HTTPS，客户端会自动使用 wss://。
