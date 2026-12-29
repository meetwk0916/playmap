# 11去哪玩

在地图上浏览 11 去过的地点，回看每次到访的打卡照和「11’s 玩后感」。

## 运行

```bash
npm run dev
```

打开 <http://127.0.0.1:4173/index.html>。应用使用原生 HTML/CSS/JavaScript 和腾讯地图 GL JS API，无自建后端。公开记录来自仓库 JSON；浏览器 `localStorage` 分别保留本地维护草稿和旧个人数据。地图与维护页共用 `assets/visit-rules.js` 解释到访记录。

运行 `npm run check:preview` 确认端口服务于当前工作树，再打开该地址定位要改的控件。并行工作树为启动、校验和测试设置各自相同的 `PLAYMAP_PORT`，例如 `PLAYMAP_PORT=4202 npm run dev`。启动和测试发现端口归属不符或服务无响应时会停止，不自动结束占用进程。

生产站点为 <https://meetwk.site/playmap/>，由 GitHub Pages 从 `main` 分支根目录发布并强制使用 HTTPS。本地维护页不发布。

## 腾讯地图配置

生产页面使用受域名限制的浏览器 Key 加载腾讯地图 GL JS，本地地点搜索降级也复用它。腾讯位置服务控制台须允许 `meetwk.site`，并为地点搜索启用 WebService API 和相应配额。本地调试在线搜索须允许实际使用的 HTTP 来源（默认 `127.0.0.1:4173`）；`file://` 不支持在线搜索。

浏览器 Key 会随页面源码公开，必须依靠域名白名单和额度限制控制使用范围。密钥与 GL JS 接入的安全红线见 `AGENTS.md`「稳定约束」。

## 验证

```bash
npm run check:design
npm test
```

本地验证推荐 Node.js 22，与 CI 一致；首次运行前执行 `npm ci` 和 `npx playwright install chromium`。`npm run check:design` 包含设计令牌门禁，以及 `npm run check:places`：公开地点 `address` 必须能被地点列表解析出「…市」。`npm test` 使用 Playwright，并自动启动或复用当前工作目录的静态服务器。

首轮本地诊断可用 `npm test -- --max-failures=1`，让运行器在首次失败后停止，避免重复启动故障。根据失败日志判断原因：`browserType.launch` 中的 Chromium 缺失、系统动态库缺失或 macOS `MachPortRendezvousServer ... Permission denied` 表示浏览器启动环境受限；浏览器已启动后的页面断言失败仍需按产品问题排查，不能把首次失败一概归为环境问题。

缺少浏览器时运行 `npx playwright install chromium`；缺少系统依赖时按 Playwright 的系统依赖提示修复；启动权限受限时说明具体限制，使用获准的执行方式或请求必要权限。未启动或未执行的测试不得标为通过。环境修复后，在最终内容上完整运行 `npm run check:design`、`npm test` 和 `git diff --check`，报告实际结果及未通过项；首次失败停止的诊断轮不能替代完整检查，也不代表部署或真人验收。

[检查工作流](.github/workflows/checks.yml) 在推送到 `main` 或向 `main` 提交 PR 时运行上述检查，并自动安装 Chromium 及系统依赖。文档改动可先跑 `npm run check:docs`，运行链接检查器的回归测试并检查已跟踪 Markdown 的相对链接与标题锚点，不访问外链。

相册辅助工具另运行 `npm run test:album`，现有 CI 已配置该项。逐项执行检查，记录命令、退出码、简短结论和完整日志路径；命令依赖前项成功时使用 `&&`。完整输出保存在仓库外，失败与未运行项分别报告，终端只展示必要摘要。

发布核验工具与本地服务身份检查的回归使用 `npm run test:release`，已接入 CI，使用本地测试服务器。生产文件核验使用 `npm run --silent verify:production -- <完整提交SHA>`，可追加 `--wait-for-pages` 同时等待目标部署；交互验证另行执行，详见[发布流程](docs/public-places.md#三步发布workbuddy-接管)。

## 产品范围

一个确切腾讯 POI 对应一个地点。有至少一次[完整到访](docs/public-places.md#地图显示条件)时，地点才在地图、足迹胶卷和按城市分组的「足迹」列表中各出现一次。胶卷按各地点最近一次完整到访的日期倒序排列。

城市与[地点类别](docs/public-places.md#地点类别)共同筛选这三个视图；切换后地图框住匹配地点（只有一处则居中）。类别条只显示当前城市有完整到访的类别，切到没有原类别的城市时回到「全部」。地点数见「足迹」入口，列表标题另显示完整到访次数。

点击地图图钉会选中相应画格；画格和「足迹」条目都可直接打开详情。默认显示最近一次完整到访；左右滑动照片或用箭头切换同一地点的到访，日期、打卡年龄、照片与可选玩后感同步更新。「上一个」「下一个地点」按筛选后的胶卷顺序切换，导航另有入口。关闭或按 Escape，从「足迹」进入时回原条目和滚动位置，从胶卷进入时回当前选中画格。点击详情上方的可用地图则回当前选中图钉；高度不足 520px 时胶卷收起，仍可从「足迹」浏览。

旧个人地点、历史评分、记录和照片继续保存在原浏览器存储中，页面不再读取其中的地点内容、自动迁移或重写它们；只有用户在「数据与隐私」中明确两次确认清空时才改变这份存储。公共记录不能由访客修改或删除，维护草稿仍与个人存储分开。

维护者可以直接把确认的到访日期和照片交给 Codex 或 WorkBuddy，也可以指定 Google Photos 相册和时间段。Agent 核对腾讯 POI，为每次确认的到访挑一张原始照片，并在维护者确认差异和选片后发布。只有视频的到访暂不配照片。详见 [11 到访内容维护](docs/public-places.md)。

地图不可用时仍可按城市与类别筛选列表并打开详情。公开页面没有搜索新地点、个人添加或个人地图入口。定位仅在访客主动点击后申请权限，不会保存为地点。界面布局和视觉约定见[地图设计](docs/11-visit-map-design.md#当前地图优先界面)。

### 足迹回放

点击地图足迹胶卷标题旁的「播放胶卷」，进入相册，从最早一次完整到访开始，每 3.8 秒换一张，最后一张停住。播放全部城市与类别的完整到访，重游按次展示。可以暂停、翻片、重播，点击地图图标返回地图。直接打开 `album.html` 时不自动播放。

## 发布边界

已核实的线上版本、待发布的本地交接和历史发布证据见[发布记录](docs/releases.md)；产品范围说明不是部署凭据。

公开内容交给 WorkBuddy 发布只需「指定相册与时间段 → 核对地点和选片 → 确认发布」，检查和上线核验由它执行；可复制指令及完成标准见 [三步发布](docs/public-places.md#三步发布workbuddy-接管)。

公开记录随 `main` 分支通过 GitHub Pages 发布；是否上线以 Pages 构建和生产页面、公开数据核对结果为准。代码测试、提交、推送、部署和真实使用反馈分别记录。旧 Wayfinder 的五家庭导航验收门槛不作为这次记录册调整的验收标准；新方向尚未制定真人验收标准或发布 v1 标签。

## 文档地图

- 本文：现役产品范围、运行、配置与验证。
- [11 到访内容维护](docs/public-places.md)：到访数据、Agent 维护和发布交接。
- [CONTEXT.md](CONTEXT.md)：领域词汇。
- [docs/adr/](docs/adr/)：仍有效的架构与产品决策。
- [docs/product-history.md](docs/product-history.md)：已退役方向及保留下来的决策。
- [AGENTS.md](AGENTS.md)：Agent 工程约束。
- [发布「11去哪玩」产品级功能 v1](https://github.com/meetwk0916/playmap/issues/4)：旧 Wayfinder 决策地图规格，保留历史背景。
