# RHG-009C 工程预览

`block.html` 是憋死牛，`herd.html` 是赶牛蛋。两个入口各自内联棋盘、样式和游戏脚本，可独立打开。赶牛蛋标注「实验复原版本」，棋盘沿用 RHG-008 的点位与连线，菱形牛蛋的中心位于蓝红双方对阵方向的右侧正中。规则引擎、AI 和六课教学数据与原包逐字节一致。赶牛蛋的局面仍可能反复，原版三次重复判和规则继续生效。

## 初始化排查

原版 HTML 将标题、按钮及菜单选项留空，首次渲染全由 `game.mjs` 完成。Chromium 及 WebKit 直接打开原版 `file://` 页面时，模块请求被本地文件跨域限制拦截，两款游戏均复现空棋盘、空标题和空菜单项。iOS 文件预览的具体行为仍待真机验证。原版还在首次渲染使用 `Array.at()`，在进入教学时使用 `structuredClone()`，旧 WebKit 缺少这些 API 时也会中断。

新版在 HTML 中预置初始棋盘和可读控件。经典脚本置于 DOM 之后，移除上述两个 API 依赖，并使用 SVG 命名空间解析后挂载棋盘。只有渲染及事件注册成功后才启用交互并收起启动提示。脚本被限制时，棋盘、规则、控件文字和引导仍可见。可运行脚本的初始化异常会显示双语故障提示。

## 构建与测试

在 `heritage-games/` 下运行，生成文件已检入静态仓库。esbuild 仅为本地构建工具，页面运行不依赖第三方服务。

```sh
set -o pipefail
npm exec --yes --package=esbuild@0.21.5 -- esbuild game.mjs --bundle --format=iife --target=safari12 --supported:inline-script=false | node build.mjs
node --check game.mjs
node rhg006.test.mjs
node tutorial.test.mjs
```

在生成命令末尾加 `--check`（即 `node build.mjs --check`）可检查 HTML 是否与源码构建一致。通过 HTTPS 静态服务器提供本目录，用已安装的 Playwright 1.56.1 运行浏览器套件。需要时通过 `PLAYWRIGHT_MODULE` 指定本地 Playwright 包路径。

```sh
PREVIEW_URL=https://example.invalid/heritage-games/ BROWSER_ENGINE=webkit node browser.test.mjs
PREVIEW_URL=https://example.invalid/heritage-games/ BROWSER_ENGINE=chromium node browser.test.mjs
```

本次使用 Cloud 本地 HTTPS 与自签名测试证书，设置 `LOCAL_SELF_SIGNED=1`，另以 `LOCAL_GAME_DIR` 指向本地文件目录进行了独立文件加载检查。

| 检查 | 结果 |
| --- | --- |
| 规则引擎 | 通过。憋死牛 57 个可达状态，赶牛蛋 64 条边、2,000 个合法 AI 回合及牛蛋尖角胜局 |
| 六课教学 | 通过。合法走法、夹子、挑子、围堵获胜，中高级憋死牛 AI 在 24 个状态选择不同 |
| Chromium 141 与 WebKit 26.0 | 通过。两款游戏均测试桌面与 iPhone 13 触控模拟。覆盖菜单、初始棋盘、双人、走法提示、语言切换、六课流程、三级 AI、悔棋、重开及独立胜负 |
| 启动降级 | 两个引擎均通过独立 `file://` 初始化、禁用脚本时的静态棋盘及菜单检查，以及注入初始化异常后的可见提示检查 |
| 牛蛋定位 | 两引擎验证牛蛋中心纵坐标 160，等于双方起始边的纵向中点，并确认内侧顶点与右侧中点相接 |
| PICK & PINCH v1.9 | 原 ZIP 校验通过，源码 SHA-256 为 `8d646717f303f1bc06197fdd6c4c7889f3431b8dced23c329a1668d4448d053f`。原始套件 550,473 项累计断言通过。两引擎的 iPhone 13 模拟均验证原版双人棋盘、走棋与悔棋 |
| 现行 PICK & PINCH | 四套既有 Node 测试共 561,713 项累计断言通过，含 48 局完整对战。游戏、归档和其测试工作流相对 main 无差异 |
| 全站语言检查 | 三个双语工程页面按仓库的独立应用约定列入精确例外。当前结果与 main 完全相同，均有 13 项已有的 Frontiers/VIEW 问题 |

## iPhone Safari 实机验收

1. 从 HTTPS 直接打开两个入口，确认棋盘、按钮和菜单在首次进入及重载后可见。
2. 切换中英文、模式和难度，检查文字完整及触控走棋提示。
3. 完成六课教学，确认退出教学恢复原对局。
4. 验证双人和本地 AI、悔棋、重新开局及终局反馈。
5. 竖屏和横屏检查赶牛蛋的菱形位置及「实验复原版本」标记。

实机验收与正式发布授权均待用户确认。
