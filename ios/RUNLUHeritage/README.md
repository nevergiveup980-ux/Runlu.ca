# RUNLU HERITAGE iOS V1.0 · 润庐传统棋苑

独立 SwiftUI 开发候选工程。使用随包 JavaScriptCore 引擎运行憋死牛、赶牛蛋和五子棋，网站目录不参与 iOS 构建。应用内没有联网玩法、账号、广告、订阅或购买入口。网站免费版本不受影响。

## 在 Mac 上构建

1. 使用 Xcode 26 或更新版本，安装 iOS Simulator runtime。设备最低版本暂定 iOS 17，App target 的 Bundle ID 暂用 `ca.runlu.heritage`。
2. 打开 `RUNLUHeritage.xcodeproj`，选择共享 scheme **RUNLUHeritage**，选一台 iPhone Simulator 后 Run。仓库已包含本地 JS 包、图标和隐私清单，无需下载 Swift 依赖。
3. 命令行无签名构建可以使用：

```sh
cd ios/RUNLUHeritage
xcodebuild -project RUNLUHeritage.xcodeproj -scheme RUNLUHeritage \
  -configuration Debug -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath /tmp/runlu-heritage-build CODE_SIGNING_ALLOWED=NO build
```

4. 真机开发安装由账户所有者在 Signing & Capabilities 选择已授权的 Team，并确认可用 Bundle ID 和设备。可在 Xcode 直接 Run。TestFlight 上传及外测审核是另行授权的操作，当前无签名构建、IPA、安装或上传结果。

## 资产锁与复现

源码来自 [主干发行提交](https://github.com/nevergiveup980-ux/Runlu.ca/commit/4d2322ce933734d228960de37b51910c04b8711a)。`Resources/source-lock.json` 记录冻结 Git 指纹、17 个规则、棋盘、文案及测试文件、品牌 SVG 和生成引擎的 SHA-256。JavaScriptCore 通过 `Scripts/bridge.mjs` 调用原始规则与 AI，SwiftUI 自行绘制棋盘和控制器。

使用 Node 及 esbuild 0.21.5，令 `ESBUILD` 指向已安装的 esbuild，执行：

```sh
node Scripts/build-assets.mjs --check
node Tests/parity.mjs
```

不带 `--check` 会从锁定提交重新生成 `engine.js` 和指纹。品牌图取自仓库 `assets/runlu-rising-drop.svg`，Inkscape 按原比例导出 600 px 宽，再居中铺到 1024 px 无透明度、米色底的 App Store 图标。棋形、画线与标记由 SwiftUI 绘制，16 课和 99 手棋谱来自锁定的网页源码。音效为 App 内生成的短正弦衰减音，默认静音，无第三方音频。触觉调用系统反馈 API。

## 本地数据和发行元数据

当前对局按游戏分别保存在本机，收藏、已完成对局统计、复盘、四语偏好及教学进度持久化到应用沙盒 JSON，采用原子写入并排除系统备份。对局历史从原引擎逐步重建。设置内可以移除本地数据。

| 发行字段 | 候选值或预留地址 |
| --- | --- |
| 英文 / 中文显示名称 | RUNLU HERITAGE / 润庐传统棋苑 |
| Marketing URL | 拟用 `https://runlu.ca/heritage-games/`。现阶段关于页指向 `https://runlu.ca/` |
| Support URL | 现有通用支持 `https://runlu.ca/support.html`。拟预留专用 `https://runlu.ca/support/heritage/` |
| Privacy Policy URL | 拟预留 `https://runlu.ca/privacy/heritage/`，当前只有 App 内隐私说明，发行前需授权发布并验证专用页面 |
| 付费方式 | CA$1.99 为发布建议。商店一次性购买，App 内无收费逻辑 |
| 审核 | 无账号或登录门槛，审阅人员可进入三款游戏、离线 AI、16 课、收藏和内置复盘。赶牛蛋注明实验复原，完整历史考证及最终发行名称待确认 |

App Privacy 和隐私清单以最终签名版本及其依赖复核为准。App 没有遥测、网络请求、追踪或账号。关于页的官网与支持链接由玩家明确点击后才交给系统打开。

## 测试报告与真机验收

- Node 运行生成后的 JavaScriptCore 桥接脚本，逐项对比 57 个憋死牛可达状态、真实 99 手赶牛蛋逆转、五子棋终局及高级 AI、所有 16 课合法解、两个民间棋原点位与五子棋 225 个点位。三套原规则没有移植。
- 网站原生规则基线测试再次通过。憋死牛 57 状态、赶牛蛋 2,000 个回合和原十课、五子棋 1,506 项断言、新集成测试和原 99 手回放通过。
- Swift 源码语法树、共享 scheme XML、隐私 plist、图标引用和冻结包再生成一致性通过。执行环境是 Linux，缺少 Xcode 和 Apple SDK。Swift 类型检查、SwiftUI 构建、JavaScriptCore 真正运行、iOS 界面和签名仍需在 Mac 验证。Node 的桥接通过不代表已获得可安装的 iOS 构建。
- 真机依次检查：① 飞行模式下三款棋的双人和三级 AI，含绕不过的尖角及让路规则；② 四语、VoiceOver、横竖屏触控及五子棋坐标；③ 收藏、99 手快照和本地统计；④ 16 课完成、强退重开恢复、悔棋和清除数据；⑤ 默认静音、可选合成音及触觉、关于页官网与支持链接。

[第一阶段审核、竞品、商标和版权调查](AUDIT.md) · [资产指纹](Resources/source-lock.json)
