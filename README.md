# zuoge-os

个人生活控制台（纯前端 PWA 空壳应用，不含任何个人隐私数据）。

- **访问地址**：https://yuquan1314.github.io/zuoge-os/
- **隐私机制**：本仓库仅托管静态前端代码；所有真实数据（作息、任务、钱包、减脂、置顶备忘、碎碎念流）均存放在独立私有高频数据仓 `zuoge-os-data/state.json`，仅由保存在用户手机本地的 GitHub Fine-grained PAT 读写，彻底与 `my-agent-hub` 大脑中枢仓解耦。
- **更新机制**：采用 `Network-First` Service Worker，前端或数据更新后重新打开即生效，无需重装 APK。
