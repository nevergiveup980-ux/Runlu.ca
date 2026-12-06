# RUNLU GOMOKU · GAME 03 · RHG-013D

工程基线为已校验的 `RUNLU-RHG-013C.zip`。SHA-256 为 `89cc920b456b0796c2608b3044e3e8f85dda75a82e4ebe8fb937d5d22887976f`。规则引擎、六课数据及原三个测试文件逐字节保留。触控、页面和 AI 调度接入以该引擎为准。项目遵循 [RUNLU PLAY 永久开发规范](../../play/README.md)。

规则为 15×15 自由五子棋，黑先，五连或长连获胜，满盘无胜者为和棋。双人和本地三档 AI 可用。人机模式选择执黑或执白，切换模式或执子颜色时开始新局。四语切换保留棋局、教学、设置和 AI 难度。落子确认及坐标均默认关，可在棋盘下方打开。重开、悔棋及进入教学会取消排队任务或终止正在计算的 Worker。教学结束后恢复正常对局。

## 构建与复测

使用 esbuild 0.21.5 从此目录执行。生成 HTML、两个经典 JS 包与实际开局缩略图均已检入，网页运行不需要 esbuild。

```sh
sh build-bundles.sh
sh build-bundles.sh --check
node test.mjs
node tactical.test.mjs
node lessons.test.mjs
node integration.test.mjs
```

两个目录索引继续由 `play/build.mjs` 与 `heritage-games/build.mjs` 生成。从站点根目录提供本地 HTTPS，使用 Playwright 1.56.1 运行下列命令，再以 Chromium 重跑。若使用本地自签名证书，同时设置 `LOCAL_SELF_SIGNED=1`。

```sh
PREVIEW_ORIGIN=https://localhost:3450/ BROWSER_ENGINE=webkit node heritage-games/gomoku/browser.test.mjs
PREVIEW_ORIGIN=https://localhost:3450/ BROWSER_ENGINE=webkit node play/browser.test.mjs
PREVIEW_URL=https://localhost:3450/heritage-games/ BROWSER_ENGINE=webkit node heritage-games/browser.test.mjs
```

## 测试报告

| 检查 | 结果 |
| --- | --- |
| RHG-013C 原套件 | **1,506 项断言通过**。规则与模拟 1,407 项、AI 战术 46 项、教学 53 项。包括 12 局、1,368 手模拟。 |
| 新增集成测试 | 225 个交叉点、边界及舍入、满盘和棋、四语词条和六课文案完整性均通过。 |
| Chromium 141 与 WebKit 26.0 | 桌面及 iPhone 13 触控模拟均通过。覆盖缩放后边缘落子、横屏、坐标与确认、黑先和玩家执白、五连高亮、六课四语、教学恢复、重复落子保护、三档 Worker 攻防及旧回调注入。 |
| 高级 AI 可见响应 | 每个配置测量三次开局阶段的界面回合，包含输入、调度、Worker 和绘制。Chromium 桌面 194–259 ms、iPhone 模拟 146–321 ms，WebKit 桌面 143–329 ms、iPhone 模拟 147–394 ms。 |
| 原有民间棋 | 憋死牛 57 个可达状态、赶牛蛋 2,000 个模拟回合、原十课和 99 手逆转棋谱均通过。原游戏引擎、教学数据和原游戏页无差异。 |
| PICK & PINCH | v1.9 源码指纹一致，原两套 550,473 项累计断言通过，现行四套 561,713 项累计断言通过。文件无改动。 |
| 主站四语 | 对 `main` 基线 `cda9742` 的扫描逐项对比，输出一致，均存在 13 项原有 Frontiers/VIEW 问题。没有新增豁免。 |

## 验收边界

高级 AI 继承原引擎的限宽三层搜索。HTTPS 环境优先使用 Worker；Worker 不可用时回退到本地同步搜索，旧设备可能短暂阻塞界面。浏览器测试时延是模拟数据，iPhone 真机的手势、转屏和高级 AI 体感待验收。未加入禁手或音效。

## 五项 iPhone Safari 实机验收

1. 从 RUNLU PLAY 和 HERITAGE GAMES 分别进入五子棋，核对缩略图、免费入口、跨页返回，以及两处导航的语言偏好。
2. 竖屏、横屏、页面放大和滚动后，轻点四角与中心附近的交叉点。打开坐标和确认开关，测试取消与确认是否只落在对应点。
3. 人机选择执白，确认电脑黑方先走。测试三级难度、思考状态、思考时连点，以及悔棋、重开和进入教学后无旧任务补落。
4. 完成六课并测试提示、重试、下一课、切换语言与返回原对局。确认恢复盘面、执子和难度。
5. 对局中连续切换四语，核对哲学、规则与胜负文字。走出五连或长连，确认末手标记与获胜棋形高亮。

实机验收及正式发布授权待用户确认。
