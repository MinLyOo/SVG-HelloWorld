# 2027年 京都 — HELLO WORLD SVG 延时摄影静态网页

基于 Vue 3 + Vite + TypeScript 构建的纯 SVG 矢量延时摄影静态网页，还原 `images/hello-world.jpg` 中的京都全景画面。

## 动画阶段（约 18 秒）

网页缓存与字体加载完毕后自动开始播放，刷新页面可重新观看（无多余界面控件）：

1. **黑线白描场景（0s - 6s）**：辅助透视线淡入，依次以黑色线条勾勒云层、远山、京都塔、远中景城市建筑、中景树带、前景民居与公寓及近景树冠。
2. **粗略上色（6s - 10s）**：天空、远山、城市与树木自左向右平涂铺色，保留清晰黑线轮廓。
3. **精细上色（10s - 15s）**：线稿柔和淡化，叠加光影渐变、建筑受光面与窗格、树冠明暗层次、空气透视雾效与右上角暖阳辉光。
4. **文案浮现（15s - 18s）**：居中浮现 `2027年 京都` 与 `4FASS K09030523+350157`。

## 本地开发

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```

构建产物输出至 `dist/` 目录。

## Cloudflare Pages 部署

### 方式一：关联 Git 仓库自动部署（推荐）
1. 将本仓库推送至 GitHub / GitLab。
2. 在 Cloudflare Dashboard 中进入 **Workers & Pages → Create → Pages → Connect to Git**。
3. 构建配置填写：
   - **Framework preset**: `Vue`（或 `Vite`）
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variables（环境变量）**：
     - `NODE_VERSION = 20`（或更高）
     - `VITE_UMAMI_SCRIPT_URL`（可选）：你的 Umami 脚本地址，例如 `https://xxx/script.js`
     - `VITE_UMAMI_WEBSITE_ID`（可选）：你的 Umami `data-website-id`
     - `VITE_UMAMI_DOMAINS`（可选）：允许上报的域名，逗号分隔（对应 `data-domains`）

### 方式二：Wrangler CLI 直接上传
```bash
npm run build
npx wrangler pages deploy dist --project-name hello-world-kyoto
```
