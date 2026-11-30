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

### 两层结构：接入节点 × 省堂枢纽

| 层 | 作用 | 谁是 |
|---|---|---|
| 接入节点（`REGION`） | 就近连接、降低长连接延迟；承载全球大区堂（亚太/北美/欧洲） | apac / na / eu … |
| 省堂枢纽（`PROVINCE_HUB`） | 承载全部 35 个省级行政区堂 | 缺省 = 本节点 `REGION` |

之所以分开：省份堂若各节点各存一份，同一省的人会按所在大区被拆成互不相通的几间堂。统一挂到省堂枢纽后，无论从哪个节点进来，广东人都在**同一间广东堂**。

### 路由规则（客户端，无需 IP 库）

1. 选了省级行政区 → 去 **省堂枢纽**（保留 `room`/`instance` 参数）
2. 未选 / 选全球大区 → 按浏览器**时区**就近接入（`Asia/*、Australia/*、Pacific/* → apac`；`Europe/*、Africa/* → eu`；`America/* → na`）
3. 同一目标只跳一次（`sessionStorage` 记录），杜绝循环
4. 单节点部署（缺省）不跳转，只显示「已按你的时区自动接入」

### 部署脚本

三节点 Fly 配置已备好，见 [`deploy/`](deploy/)：

```bash
fly deploy --config deploy/fly.apac.toml   # 亚太 + 省堂枢纽
fly deploy --config deploy/fly.na.toml     # 北美
fly deploy --config deploy/fly.eu.toml     # 欧洲
```

手动运行也一样：

```bash
# 亚太（同时做省堂枢纽）
REGION=apac PROVINCE_HUB=apac \
REGIONS='apac,na=https://na.your-domain.com,eu=https://eu.your-domain.com' node server.js

# 北美（省堂仍回亚太）
REGION=na PROVINCE_HUB=apac \
REGIONS='apac=https://apac.your-domain.com,na,eu=https://eu.your-domain.com' node server.js
```

想让省堂离中国用户更近，只需把 `PROVINCE_HUB` 指向离大陆最近的那个节点——**改一个环境变量即可**，不用改代码。

建议再配 Cloudflare GeoDNS 把主域名直接解析到最近节点，连跳转都省了。


## 技术栈

- **服务端**：Node.js 原生 http + ws，单文件（`server.js`）
  - 静态托管 `docs/`
  - WebSocket 房间：在场名单 / 移动（8Hz 节流）/ 动作广播 / 天灯许愿 / 全堂功德累计
  - 心跳清理僵尸连接；每 15 秒广播名单，客户端自动对账自愈
- **客户端**：Three.js r180（本地 `docs/js/vendor/three.module.js`，MIT）+ 原生 ES Modules，零构建
  - 场景全程序化建模：月洞门、匾额、佛/道挂轴、楹联、香案、铜炉、烛台、木鱼、磬、蒲团阵、檐下灯笼
  - 所有贴图由 Canvas 现场绘制（木地板、远山、匾额字、挂轴字），无任何外部资源
  - 粒子特效：香烟、殿内浮尘、载愿天灯
  - 音效全部 WebAudio 实时合成：木鱼 tok、磬泛音、远钟、天灯风铃、低频氛围嗡鸣（无音频文件）
  - 断线自动降级为单机模式，静默重连
- **数据**：个人功德存 localStorage；全堂功德存服务端内存

## 目录

```
server.js            服务端（静态 + WebSocket 房间）
docs/index.html    页面骨架 + UI + 样式
docs/js/main.js    主程序：输入/行走/动作/相机/循环
docs/js/scene.js   场景搭建与 Canvas 贴图
docs/js/avatar.js  香客角色建模与动作动画
docs/js/fx.js      烟/尘/天灯粒子
docs/js/audio.js   WebAudio 合成音效
docs/js/net.js     WebSocket 客户端（断线降级单机）
docs/js/vendor/    Three.js 0.180.0 本地依赖（three.module.js + three.core.js，MIT）
```

## GitHub Pages 预览（单机模式）

仓库已按 Pages 要求把前端放在 `docs/`，在 **Settings → Pages** 选 `main` 分支的 `/docs` 目录即可直接预览。

**能力边界**：Pages 只能托管静态文件，没有 Node 进程，因此

| 在 Pages 上 | |
|---|---|
| 3D 禅堂场景、35 个区域切换、九种地貌与地标 | ✅ 可用 |
| 敲木鱼 / 击磬 / 叩拜 / 静坐呼吸 / 放天灯、本地功德 | ✅ 可用 |
| 与他人同处一堂、全堂功德、入堂风铃 | ❌ 需 Node 服务端（见下文） |

客户端检测到 WebSocket 不可用会自动降级单机并显示「独坐堂中」，不会报错。

## 部署到公网

**⚠️ 完整多人功能需要常驻 Node 进程承载 WebSocket 同步**，Pages 不足以支撑（仅能单机预览，见上节）。

仓库已内置三种部署方式。

### 1. Docker（任意支持 WebSocket 的主机 / VPS）

```bash
docker build -t yunshui-tang .
docker run -d -p 8923:8923 \
  -e REGION=apac -e CAP=120 \
  -v yunshui_data:/data -e MERIT_FILE=/data/merit.json \
  --name yunshui-tang yunshui-tang
```

镜像基于 `node:22-alpine`，非 root 运行，内置 `/api/regions` 健康检查。

### 2. Fly.io（推荐：可多区域，配合上文全球部署）

```bash
fly launch --no-deploy --copy-config     # 改 fly.toml 里的 app 名
fly volumes create yunshui_data --size 1 --region sin
fly deploy
```

`fly.toml` 已预设：常驻不停机（长连接）、`shared-cpu-1x / 256MB`、新加坡区域、volume 挂 `/data` 保存功德。多区域复制时每份设不同 `REGION`，并把入口互相登记进 `REGIONS`。

### 3. Render（最省事）

控制台 → **New → Blueprint** → 选本仓库，`render.yaml` 自动创建服务（新加坡、免费档）。

注意：Render 免费档无持久磁盘，重启/重部署后**全堂功德归零**；需长期保留请升级带 Disk 的套餐并设 `MERIT_FILE=/data/merit.json`。

### 环境变量

| 变量 | 说明 | 缺省 |
|---|---|---|
| `PORT` | 监听端口（平台通常自动注入） | 8923 |
| `REGION` | 本节点所属全球大区 | apac |
| `CAP` | 每院限员 | 120 |
| `REGIONS` | 全球区域入口表，如 `apac,na=https://na.x.com` | 只有本区域 |
| `MERIT_FILE` | 功德落盘路径 | `./merit.json` |

### 冒烟测试

```bash
bash scripts/smoke.sh          # 默认端口 8931
bash scripts/smoke.sh 9000     # 指定端口
```

检查项：语法 → 启动服务 → `/api/regions` → `/api/hall?region=guangdong` → 首页 200 → **真实 WebSocket 握手并校验 `init` 回包**。退出码非 0 即失败，可直接接进任何 CI。

> 想用 GitHub Actions 跑同一个脚本？需要给 gh token 补 `workflow` 权限（`gh auth refresh -s workflow`）后把 workflow 文件加入仓库；脚本本身已就绪，接入只需几行 YAML。
