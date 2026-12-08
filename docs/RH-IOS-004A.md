# RH-IOS-004A · 对战模式与难度交互

草稿 PR [#569](https://github.com/nevergiveup980-ux/Runlu.ca/pull/569) 沿用 iOS 工程和既有签名路径。此次只修改原生比赛设置、四语文案和测试工作流。

## 实机操作

- 棋盘上方可直接选人机或双人。没有本地对局记录的游戏默认使用人机、中级、蓝方或黑方。此前保存的对局及设置继续恢复。
- 人机显示三级难度及两种执子颜色。双人隐藏这两组控件，保留各游戏上次使用的难度及颜色，以便切回人机。
- 模式、颜色和重新开局在已有落子时先确认。难度更新沿用当前棋局和已下棋步。如果 AI 正在思考，旧结果失效并用新难度计算当前尚未完成的回合。
- 教学期间沿用原有教学界面。退出教学后继续原对局。

## 回归结果

- 冻结规则包重新生成一致。规则桥接覆盖憋死牛 57 个可达状态、赶牛蛋 99 手和五子棋终局，16 课全部通过。
- 网页源码无差异。原有民间棋规则、让路、逆转棋谱、五子棋 1,506 项断言和四语集成测试通过。
- 第一轮 Xcode 构建和四项原生逻辑测试通过。界面测试发现系统确认面板折叠了取消按钮，已改为有明确取消选项的弹窗。 [首轮日志](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47699859390)

- 最终测试提交 `e985b6c` 使用 Xcode 26.6 和 iPhone 17 Pro Simulator（iOS 26.5），构建成功，5 项 XCTest 全部通过。覆盖默认设置、每款游戏偏好恢复、难度变更时取消过期 AI、双人控件隐藏、模式确认与取消、颜色选择与确认提示、五子棋判胜及进程重启恢复。
- 构建包的 `screenshots/` 内有 5 张实际模拟器 PNG。使用同目录的 `manifest.json` 辨认三款棋的人机界面、五子棋双人界面以及胜局。产物保留至 2026-12-13 21:12 UTC。

[最终 Xcode 与 XCTest 日志](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47701020767) · [截图及构建产物 ZIP](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47701020767/artifacts/16009124395) · [已测源码 ZIP](https://api.github.com/repos/nevergiveup980-ux/Runlu.ca/zipball/e985b6c454beaf553a31538625d3e9d633cd79bb)

## 安装新版

1. 在 Mac 解压本轮 PR 提交的源码 ZIP，双击 `ios/RUNLUHeritage/RUNLUHeritage.xcodeproj`。
2. 连接并解锁已注册的 iPhone。在 Xcode 的 Signing & Capabilities 使用原开发 Team 和现有 `ca.runlu.heritage` 签名资源。若手机已有同 Team、同 Bundle ID 的旧版，直接覆盖安装以保留应用数据。
3. 选共享 scheme **RUNLUHeritage** 与实体 iPhone 并点 **Run**。如系统要求启用开发者模式，由设备持有人在手机上确认。CI 的免签名 Simulator App 供复核界面。
4. 依次检查三款棋的首次设置、双人隐藏控件、模式及换色的取消和确认、走棋后修改难度、重开后设置保留，最后强退并逐款返回确认对局和偏好恢复。

[Apple 真机开发安装说明](https://developer.apple.com/documentation/xcode/distributing-apps-to-your-development-devices)
