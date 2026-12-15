# RH-IOS-002 · 原生构建与实机验收准备

## 构建与签名资源

| 项目 | 实际核查 |
| --- | --- |
| RUNLU TWIST | 草稿 #375 的 iOS 工作流已有 macOS 15 免签名 Xcode 构建记录。Build 4 的文档记录曾在本地签名、导出开发 IPA，并在 iPhone 16 Pro Max 做有限冒烟测试。该记录的 App ID 属于 TWIST，未验证 Heritage 的签名授权。 |
| JUST FIT | 确认有 App Store 产品及网站支持资产。在主分支、已批准分支及产品页面分支的工程调查中未确认可复用的 iOS 签名工作流。 |
| RUNLU SHIFT | 确认有 App Store 产品及网站支持资产。在可见仓库及分支中未确认可复用的 iOS 构建或签名工作流。 |
| RUNLU HERITAGE | 公开仓库的标准 GitHub 托管 Runner `macos-26`（ARM64）。实际 Xcode 26.6（17F113），iOS Simulator SDK 26.5。工作流仅需仓库内容只读权限，构建不使用签名。工程 Bundle ID 暂为 `ca.runlu.heritage`，最低 iOS 17。Apple Developer 中的标识符归属、配置描述文件、证书、设备注册和 TestFlight 权限待账户所有者确认。 |

[TWIST 免签名构建](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/43619859091) · [TWIST Build 4 工程验收记录](https://github.com/nevergiveup980-ux/Runlu.ca/blob/feature/twist-apple-review-remediation/docs/TWIST-BUILD4-FINAL-ACCEPTANCE.md) · [GitHub 托管 Runner 与公开仓库费用说明](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)

## Xcode 构建记录

首次构建提交 `0bc989f7d2876e46a4c78127fe0c083afde1c89a`。Xcode 报告 `BUILD SUCCEEDED`，产物含本地规则引擎及通过 `plutil -lint` 的隐私清单。唯一观察到的编译流程警告是 AppIntents 元数据扫描因未使用该框架而跳过。

[首次 Xcode 构建日志](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47689677049) · [首次 Simulator 产物](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47689677049/artifacts/16003939243)

## iPhone Simulator 原生验证

测试提交 `814392cfa66ce39b177e1f91e0a921d76f109574` 在 iPhone 17 Pro Simulator（iOS 26.5，23F77）完成构建并通过 **4 项 XCTest，0 失败，0 跳过**。交付提交的 App、测试代码和工作流与该测试提交相同。

| XCTest | 实际覆盖 |
| --- | --- |
| 规则、AI 和教学 | Apple JavaScriptCore 加载随包引擎。三款游戏的三级 AI 在开局均产生合法走法，16 课各执行合法解，验证赶牛蛋让路、弱势方反击、实验复原棋谱相关状态和随包隐私清单。 |
| 逆转与五子棋终局 | 逐步合法重放 99 手，检查 9:1、7:3、攻守反转和最终胜方。验证五子棋边缘连五及高亮点位。 |
| 本地存储 | 经过四语设置切换后完成一局，验证战绩结果、收藏、教学进度、原对局恢复、本地存储重载、逐步复盘和清除数据。 |
| SwiftUI 交互 | 实际打开三块棋盘并核对赶牛蛋实验复原说明，点击五子棋棋盘边缘交叉点达成胜局、返回导航、终止进程后重新打开并确认胜局恢复。 |

测试无需远端游戏服务。从源码确认 App 外部 URL 仅用于关于页用户主动打开官网或支持页。飞行模式、实体触控和完整辅助功能见真机清单。

[通过的 Actions 运行](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47689928927) · [Simulator App、编译日志、测试日志与 XCTest 结果](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/47689928927/artifacts/16005580313)

产物保留至 2026-12-13 19:21 UTC。GitHub 外层归档 SHA-256 为 `3aa09ded13491eeacf3ac3621b0874685fa65ab0a07f2b483a73f161f34b331e`。下次构建可重新生成。同一次运行的 GitHub Actions 给出 checkout/upload-artifact 的 Node 20 兼容提示，Runner 使用 Node 24 执行并成功上传。

## 可复现构建

在安装了 iOS Simulator Runtime 的 Xcode 26 或更新版本中，从仓库根目录运行：

```sh
xcodebuild -project ios/RUNLUHeritage/RUNLUHeritage.xcodeproj \
  -scheme RUNLUHeritage -configuration Debug \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath /tmp/runlu-heritage-build CODE_SIGNING_ALLOWED=NO build
```

使用 `xcrun simctl list devices available` 获取已安装的 iPhone Simulator 的 UUID，然后运行：

```sh
xcodebuild -project ios/RUNLUHeritage/RUNLUHeritage.xcodeproj \
  -scheme RUNLUHeritage -configuration Debug \
  -destination 'platform=iOS Simulator,id=<模拟器 UUID>' \
  -parallel-testing-enabled NO -resultBundlePath /tmp/HeritageTests.xcresult \
  CODE_SIGNING_ALLOWED=NO test
```

构建检查包括可执行文件、随包 `engine.js`、应用和隐私 plist。CI 产物含 Simulator App ZIP、`SHA256SUMS`、编译日志和已有的 XCTest 结果。可用 `shasum -a 256 -c SHA256SUMS` 校验解压后的内部 ZIP，并通过 `xcrun simctl install booted RUNLUHeritage.app` 安装到已启动的兼容 Simulator。

## 网页回归

- 冻结源码指纹与 esbuild 0.21.5 重新打包一致。桥接对照通过，覆盖憋死牛 57 个状态、赶牛蛋 99 手棋谱、五子棋获胜与 AI、16 课。
- 网页规则通过，覆盖赶牛蛋 2,000 回合、让路、角色逆转、尖角终局及 99 手棋谱，五子棋 1,506 项现有规则、教学及战术断言，以及 225 个交叉点与四语集成。
- PICK & PINCH 四套现有测试通过，覆盖规则、开局、发行资源和四语。`heritage-games/`、`play/` 与 `tests/pick-pinch/` 对主分支无差异。

## 真机开发安装

1. 账户所有者在 Mac 上打开同一测试提交的 Xcode 工程。确认 Team 有权使用 `ca.runlu.heritage`。如标识符、证书或设备未经授权，先由所有者确认，勿创建或变更签名资源。
2. 将已获授权的 iPhone 连接到 Mac 并信任设备。由设备所有者在 iPhone 上启用「开发者模式」。在 Signing & Capabilities 选既有 Team 及适用的开发签名配置。
3. 在 Xcode 选择实机和共享 scheme `RUNLUHeritage`，执行 Run。记录 Git 提交、设备型号、iOS 版本和安装结果。如确需 IPA，可在授权后以现有开发签名配置为已登记设备导出。Simulator App 只能装到模拟器。
4. 测试时先在飞行模式下确认 Wi-Fi 和蜂窝均关闭，再冷启动应用。官网及支持链接可在恢复网络后单独验证。

### 五项 iPhone 验收

1. **三棋离线**。冷启动后分别完成双人走棋和三级 AI，检查赶牛蛋让路与尖角终局，以及五子棋连五高亮。
2. **四语和触控**。对局途中依次切四语，确认棋局、难度及教学进度保留。检查横竖屏、VoiceOver 和棋盘边缘点击。
3. **棋谱和战绩**。收藏一场完整对局，前后逐步复盘，核对胜负统计，并走查内置 99 手逆转棋谱。
4. **教学和恢复**。检查 16 课的分类与完成记录。强退、冷启动后核对断点恢复、悔棋以及清除本地数据。
5. **音效、触觉和关于页**。检查默认静音与可选反馈，恢复网络后验证官网和支持入口。

真机飞行模式、开发签名及安装目前待验。无实体设备的 Simulator 测试只能覆盖本地运行行为。此次交付保持 PR #569 为草稿；正式网站及免费网页未部署。
