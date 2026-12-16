# AGENTS.md —— 佐哥 OS（`zuoge-os`）专属工程开发手册

> 本目录 `D:\Repos\zuoge-os` 是佐哥个人生活控制台（PWA）的**独立前端工程仓**，对应 GitHub 公开仓库：https://github.com/yuquan1314/zuoge-os （GitHub Pages 线上地址：https://yuquan1314.github.io/zuoge-os/）。
> 以后专门迭代优化本软件时，可直接将本目录设为工作区开工。

---

## 一、核心架构与仓库边界（务必严守）

1. **三仓解耦关系**：
   - **`D:\Repos\zuoge-os`（本仓，Public 公开）**：纯静态前端 PWA（零构建依赖、零外部 CDN，HTML + CSS + Vanilla JS + Service Worker）。**严禁写入任何个人真实隐私数据（真实姓名、寝室/楼栋名、具体账单金额、体重、Token 等）**。
   - **`D:\Repos\zuoge-os-data`（Private 私有）**：高频数据仓，包含 `state.json`、`photos/YYYY-MM/*.jpg`（手机压缩上传的餐盘/跑步机/围度照片）以及 `.github/workflows/wechat-remind.yml`（通过 `cron-job.org` 精准触发的 0 元 QQ 邮箱 → 微信原生提醒）。
   - **`D:\Repos\my-agent-hub`（Private 私有）**：跨 Agent 个人大脑中枢。
2. **隐私照片机制**：
   - 手机端拍照后在前端 `<canvas>` 等比缩放到最长边 960px、JPEG 质量 0.72（~60–110 KB），通过 GitHub Contents API 上传至私有仓 `zuoge-os-data/photos/YYYY-MM/img-<ts>.jpg`；
   - 前端读取私有照片时携带本地 `Authorization: Bearer <PAT>` + `Accept: application/vnd.github.raw+json` 拉取 Blob 渲染，**绝不使用公开链接**；
   - 电脑端任意 AI 拉取 `D:\Repos\zuoge-os-data` 后，可直接读取 `photos/` 里的原图帮佐哥分析饮食与训练。

---

## 二、技术约定与设计规范（V4）

- **设计风格**：克制、清爽、无中二段位；深色暗夜质感 + 底部弹出抽屉（Bottom Sheet）收起低频表单，保证首屏透气高颜值。
- **核心模块**：
  1. `🎯 今日`：此刻时间轴（自动定位）+ 完成度/连胜卡（凌晨 04:00 逻辑切日，跨日自动归档昨日已完成任务）+ AI 留言 + 死线 + 今日任务 + 4 条防破防红线。
  2. `💰 钱包`：本周剩余/今日红线/AI 基金池 + 🎁 心愿储蓄清单（Wishlist）+ 固定月度订阅台账 + 0 负债折叠条 + 3 秒快捷记账 + 绿色入账/橙色支出混排流水（支持代付不占餐费红线 & 一键校准余额）。
  3. `🔥 减脂`：体重趋势图 + 📅 近 14 天打卡点阵日历 + 🥗 自动联动钱包当日餐饮记录 & 餐盘拍照 + 多运动打卡 + 📏 9 项身体围度档案。
  4. `💬 速记`：顶部可折叠 `📌 置顶长期备忘` + 中间类微信气泡对话流（`role: "user" | "ai"` + 图片缩略图预览 + 待整理/已入日记切换）+ 底部固定 5000 字语音输入栏与 📷 拍照按钮。
- **热更新纪律**：每次修改前端文件后，务必同步递增三处版本号：`sw.js` 的 `CACHE_NAME`（及 `ASSETS` 查询串）、`index.html` 顶部显示版本号（`#appVersion`）与 `styles.css?v=...` / `app.js?v=...`（如 `zuoge-os-v4.4` / `V4.4`），方便手机端秒级绕过缓存热更新并肉眼确认；推送前执行 `node --check app.js`、`node --check sw.js` 及公开仓隐私关键词扫描。

---

## 三、待选长期路线图（按需推进）

- [ ] 选配：在免费 Cloudflare Workers 搭一层个人专属反向代理中转，实现手机不开梯子也能 4G/5G 秒同步 `zuoge-os-data`（**避坑备忘**：`workers.dev` / `pages.dev` 在国内被阻断，落地时需绑定自定义域名，如 6–9 位纯数字 `.xyz` 约 ¥7–10/年，或托管免费二级域名；可顺手把前端挂 Cloudflare Pages 绑 `os.域名`、Worker 反代绑 `api.域名`，Worker 内严禁写死 Token，仅白名单转发 `yuquan1314/zuoge-os-data` + 校验 `Origin`）。
- [ ] 选配：等每周 3 次爬坡稳住两周后，在「减脂」Tab 加入具体力量训练课表（推胸/下拉/核心分组勾选）。
- [ ] 选配：数据按月自动拆分归档（`zuoge-os-data/archive/YYYY-MM.json`）。
