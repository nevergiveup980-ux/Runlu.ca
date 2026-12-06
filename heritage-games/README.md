# RUNLU HERITAGE GAMES V1.1 · RHG-011

`index.html` 是民间棋主页，`block.html` 是憋死牛，`herd.html` 是赶牛蛋。三个页面使用主站的 `runlu-language.js`、标准四语下拉菜单和 `runlu_site_language` 偏好。游戏通过 `runlu:languagechange` 更新界面，保留棋局、难度、教学进度及等待中的电脑回合。刷新保留语言偏好。游戏 HTML 仍内联棋盘、样式和游戏脚本，单独打开游戏文件时也能选语言。

发行界面增加从实际开局生成的棋盘缩略图、免费畅玩按钮及返回导航。润庐首页的桌面及移动导航、RUNLU PLAY 游戏中心均有四语入口。两款棋的规则引擎保持原样，赶牛蛋的菱形中心保持在对阵方向侧边正中央，并标明实验复原版本。

## 构建与复测

在本目录执行以下命令。生成的三个静态页面均检入 Git。esbuild 仅在开发构建时使用。

```sh
set -o pipefail
npm exec --yes --package=esbuild@0.21.5 -- esbuild game.mjs --bundle --format=iife --target=safari12 --supported:inline-script=false | node build.mjs
node --check game.mjs
node rhg006.test.mjs
node tutorial.test.mjs
```

把生成命令的末尾改成 `node build.mjs --check` 可检查检入页面是否与源码一致。使用 Playwright 1.56.1 从仓库根目录提供整个站点的本地 HTTPS 服务，运行 `browser.test.mjs`。`PREVIEW_URL` 指向 `/heritage-games/`，`BROWSER_ENGINE` 分别设为 `chromium` 和 `webkit`。本次本地测试使用自签名证书，设置 `LOCAL_SELF_SIGNED=1`，另用 `LOCAL_GAME_DIR` 测试独立文件加载。托管副本用于 iPhone 真机验收。

## 测试报告

| 检查 | 结果 |
| --- | --- |
| 主站四语检查 | 移除三个民间棋例外。候选分支与同期 `main` 的输出逐字节一致，均有 13 个既有 Frontiers/VIEW 问题。主页快捷路径检查通过。 |
| 桌面及移动端 | Chromium 141、WebKit 26.0 的桌面与 iPhone 13 触控模拟通过。验证四语菜单、规则、状态、棋点无障碍标签、胜负、和棋、六课教学、偏好刷新保留及跨游戏中心导航。各语言无水平溢出。 |
| 本地 AI 与交互 | 两款游戏的双人走棋、合法提示、三级 AI、悔棋和重开通过。语言切换保持走棋结果、对战模式、难度以及教学步骤和完成状态。 |
| 启动 | 两引擎通过独立 `file://` 加载、禁用脚本的棋盘和控件回退、注入故障后显示法语错误。 |
| 规则与棋盘 | 憋死牛 57 个可达状态，赶牛蛋 64 条边及 2,000 个随机或中级 AI 回合通过。六课走法、夹子、挑子和围堵胜局通过。浏览器验证菱形中心纵坐标 160，等于双方开局边中点。 |
| PICK & PINCH v1.9 | 游戏、测试、基线归档及工作流与 `main` 无差异。ZIP 校验通过，源码 SHA-256 为 `8d646717f303f1bc06197fdd6c4c7889f3431b8dced23c329a1668d4448d053f`。原套件 550,473 项累计断言通过，现行四套共 561,713 项累计断言通过。 |

## 五项 iPhone Safari 实机验收

1. 从测试首页或 RUNLU PLAY 打开民间棋，检查两张缩略图和免费畅玩按钮，两款游戏均可进入。
2. 轮换四种语言，检查标题、菜单、规则和返回导航，跨页和刷新后偏好仍一致。
3. 走棋后切换语言，检查走法提示、当前棋局、AI 难度、悔棋和重开。
4. 完成两款游戏的六课教学，切换语言后继续当前步骤，退出后恢复原对局。
5. 检查胜负与和棋反馈，确认赶牛蛋的菱形牛蛋仍居侧边中央，实验说明随语言切换。

真机验收与正式发布授权待用户确认。

## 系列创作规范

未来的设计、教学和发行评审遵循 [RUNLU 民间棋系列永久创作规范](DESIGN-PRINCIPLES.md)。
