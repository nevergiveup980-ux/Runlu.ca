# RUNLU PLAY V1.0 · RP-001

RUNLU PLAY 使用原有 `/play/` 地址。栏目聚合游戏、测试版本与反馈入口。目录源为 `catalog.mjs`，`node play/build.mjs` 生成静态页面，`node play/build.mjs --check` 验证生成文件。四语页面使用主站的 `runlu-language.js` 与共享语言偏好。

## 永久开发规范

- **娱乐性是基础。** 让玩家能快速开局，并在操作、选择和反馈中享受游戏。
- **可玩性是生命力。** 用实战和回归检查检验规则是否清楚、选择是否有意义、是否值得重玩。
- **原创性是特色。** 明确原创机制、历史来源和实验复原的边界，保留可追溯的创作依据。
- **思想性是深度。** 让体会从规则、局面和玩家决定中产生。教学可用真实棋谱，介绍不应成为开局障碍。
- **人文价值是长远追求。** 保持对玩家、对手和不同文化的尊重，让游戏中的发现能回到生活。

民间棋的专门约定仍见 [Heritage Games 永久创作规范](../heritage-games/DESIGN-PRINCIPLES.md)。

## 资产盘点与发行证据

| 游戏 | 类别及状态 | 已有入口和依据 | 缩略图 |
| --- | --- | --- | --- |
| BLOCK THE BULL · 憋死牛 | 民间棋，免费在线 | `/heritage-games/block.html`，现有浏览器游戏，#561 已合并。继承 #563 四语界面。 | 实际棋盘截图 |
| HERD THE BULL · 赶牛蛋 | 民间棋，免费实验复原版 | `/heritage-games/herd.html`。RHG-012 的让路机制、99 手棋谱与补充规则随 #564 审阅。 | 实际棋盘截图 |
| PICK & PINCH · 润庐挑挤棋 | 原创，免费网页版测试 | `/play/pick-pinch/?mode=ai`、`?mode=duel`。当前 `v1.11.2-beta.1`。历史 v1.9 归档仅作回归基线。 | 实际棋盘截图 |
| RUNLU SHIFT | 原创，已发行的 iPhone 付费 App | [Apple 商品页](https://apps.apple.com/app/runlu-shift/id6821770917)；`/runlu-shift.html`、`/support/shift/`、`/privacy/shift/` 保留。 | 原数字产品展示图 |
| Just Fit | 益智，已发行的 iPhone App | [Apple 商品页](https://apps.apple.com/app/id6813957942)；前三关免费，其余关卡在 App 内解锁。原介绍、支持与隐私页保留。 | 原数字产品展示图 |
| RUNLU TWIST · 脑筋急转弯 | 益智，开发测试 | [候选版本 PR #375](https://github.com/nevergiveup980-ux/Runlu.ca/pull/375)。较早的 Build 3 送审记录和 Build 5 待实机验证属不同阶段。未确认正式上架，展示现有隐私页，无下载按钮。 | 原数字产品展示图 |
| RUNLU GOUJI · 够级 | 传统棋牌，现有网页版测试 | [现有 Vercel 别名](https://runlu-gouji.vercel.app/)指向分仓 `nevergiveup980-ux/runlu-gouji` 的 V6.3 移动测试构建，生产分支提交 `c52106c`。V10 测试分支另有预览，未替换已有入口。Vercel 项目配置了访问保护，是否可匿名进入待实机确认。 | V6.3 实际牌桌截图 |

本次检查覆盖目标仓库已跟踪页面、产品与支持页面、可核实的未发布 PR、App Store 商品页及够级分仓。游戏实验室承接原反馈入口，并连接已有通用原型页 `/lab.html`。原 `/play/index.html`、`#feedback-title`、`#game-title`、`#heritage-title`，以及数字页 `#runlu-twist`、`#runlu-shift` 均保留。未删除游戏地址、产品介绍、支持、隐私或 App Store 商品页。

## 发布顺序

本 PR 叠加于 #564，#564 叠加于 #563。授权后的顺序为 **#563 → #564 → RP-001**。每次在前置 PR 合并后重新核对下一项的目标和差异。若采用 squash 合并，应先将后续提交移植到新基线，再重跑检查，避免重复带入上一级导航或语言差异。两步让路补充规则仍须用户单独确认。当前不合并或更新正式网站。

## 验证方式

- `node play/build.mjs --check` 检查静态生成。主页快捷入口、支付静态保护与四语扫描使用现有仓库命令。
- 使用 Playwright 提供允许列出的静态验收页面。设置 `PREVIEW_ORIGIN` 后用 `node play/browser.test.mjs` 复测，设置 `PREVIEW_URL` 到同一主机的 `/heritage-games/` 后用 `node heritage-games/browser.test.mjs` 复测民间棋交互。两者均支持 `BROWSER_ENGINE=chromium` 或 `webkit`。
- iPhone 五项验收为入口名称与位置、四语跨页与刷新、游戏和商店链接、从民间棋返回与 99 手棋谱、移动布局与实验室反馈入口。无需提交实际反馈或购买。

## 测试报告

| 检查 | RP-001 结果 |
| --- | --- |
| Chromium 141 与 WebKit 26.0 | 桌面与 iPhone 13 触控模拟通过。七张缩略图解码、四语名称和状态、类别导航、语言刷新保留、返回路径、旧入口和所测布局均通过。 |
| 游戏与支持入口 | 本地入口及介绍、支持、隐私、反馈页返回 HTTP 200。Apple 商品页通过 Apple 公开页面核实。够级别名及 V6.3 版本通过 Vercel 部署记录核对，克隆同一提交在 iPhone 模拟验证六座、显示手牌及重新发牌。执行环境的出口代理拒绝直接连接够级别名，匿名访问待真机验证。 |
| 民间棋 | 57 个憋死牛状态、2,000 个赶牛蛋回合、10 课教学和 99 手棋谱通过。两个浏览器引擎再次验证 RHG-012A 四语寄语、让路教学、窗口内布局与返回 RUNLU PLAY。 |
| PICK & PINCH | v1.9 现有归档和引擎无文件变更。原有两套 550,473 项累计断言、现行四套 561,713 项累计断言通过。 |
| 全站和支付 | 四语审计结果与 #564 基线逐字节一致，仍有 13 项既有 Frontiers/VIEW 问题。首页快捷路径与支付静态保护通过，未执行购买或发送反馈。 |
