# RH-IOS-001 · 第一阶段资产与发行审核

审核日期 2026-12-06。三个网站入口均已有合并记录。源码统一冻结在 `4d2322ce933734d228960de37b51910c04b8711a`。冻结指纹可在 `Resources/source-lock.json` 查阅，构建不依赖工作区后来修改的网页文件。

| 游戏 | 发行依据 | 引擎、教学与资料 |
| --- | --- | --- |
| 憋死牛 | #561 上线，#563 四语 | `heritage-games/rhg006.mjs` 及两课教学，5 点与 7 条边 |
| 赶牛蛋 | #561 上线，#563 四语，#564 RHG-012/A | 共用引擎、8 课、原 29 点与 64 条边、99 手复盘；两步让路保留实验标识 |
| 五子棋 | #566 已合并，主干提交 `4d2322c` | 原 RHG-013C 引擎、15×15、六课、三套原测试和增补集成测试 |

三套引擎和 16 课教学采用仓库已有源码。发布页面文案、棋形和棋谱应作为本项目原始资产保留来源。阵图、图标和本地合成的音效见资产清单，系统字体和触觉由系统提供。未从 App Store 同类产品或民俗资料复制其图片、音频、界面或原文。

## 名称、同类产品和版权

- 拟用 RUNLU HERITAGE / 润庐传统棋苑。公开网页与商店索引的文字检索未发现可确认的同名 App，App Store Connect 名称可用性尚未查询或保留。审核范围是公开初筛，不能据此作商标无冲突结论。正式发行前需完成加拿大 CIPO 与目标地区 WIPO/当地注册库的相似名、拼写、图形及权利人核验，优先检查 Nice 9、41 类及未注册使用。工程使用暂定名称，后续名称变更无需改规则引擎。[CIPO 商标库](https://ised-isde.canada.ca/cipo/trademark-search/srch?lang=eng) · [WIPO Global Brand Database](https://branddb.wipo.int/)
- 参考样本为 Boardset 的多棋种和教学、Boardalo 的离线联玩、Gomoku Duo 的三级离线 AI。三款中文民间棋与四语棋谱教学构成自身定位，界面及资产按 RUNLU 设计语言独立实现。[Boardset](https://apps.apple.com/ca/app/boardset-play-learn/id6824861715) · [Boardalo](https://apps.apple.com/ca/app/boardalo-chess-board-games/id6768061103) · [Gomoku Duo](https://apps.apple.com/ca/app/gomoku-duo-five-in-a-row/id6832158954)
- 赶牛蛋的让路规则依据用户童年记忆及相似民间棋公开资料。最短路径的两步让路属于数字版实验补充。发布文案、规则和教学中应明确注明，原资料图与表达未纳入 App。棋盘、项目文案、教学局面与 99 手棋谱属于 RUNLU 仓库自有资产来源，正式发行前由权利人核对归属和署名。[RHG-012 资料与规则说明](../../heritage-games/RHG-012.md) · [加拿大版权指南](https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/copyright/guide-copyright)

## Apple 与技术路线

- Apple 目前要求上传使用 Xcode 26 或更新版本及 iOS 26 SDK 或更新版本。拟将设备最低版本设为 iOS 17。App 采用纯 SwiftUI 界面，JavaScriptCore 运行本地随包签名的原引擎。离线收藏、复盘、统计、教学进度和恢复均在系统沙盒内。无 WebView、远程脚本或更新后执行的代码。着重核对完整性 2.1、代码 2.5.2、外部付款 3.1.1、最低功能 4.2、重复应用 4.3、隐私 5.1 与知识产权 5.2。[审核指南](https://developer.apple.com/app-store/review/guidelines/) · [SDK 要求](https://developer.apple.com/support/upcoming-requirements/requirement-20260428a/) · [JavaScriptCore](https://developer.apple.com/documentation/javascriptcore)
- CA$1.99 为加拿大商店拟议的一次性 App 购买价。没有应用内购或订阅，定价及 Paid Apps Agreement 留待账户所有者授权。关于页只提供可选的润庐官网链接。营销、支持及专用隐私地址保留草案，专用隐私地址在公开生效后才能填写提交。实际数据行为核对后再填写 App Privacy。TestFlight 与正式审核是不同的提交动作，均留待授权。[定价](https://developer.apple.com/help/app-store-connect/manage-app-pricing/set-a-price) · [App 信息](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/) · [隐私](https://developer.apple.com/app-store/app-privacy-details/) · [TestFlight](https://developer.apple.com/testflight/)
- 工程审核可推进离线开发候选版。名称正式清查、专用隐私地址、Apple 签名、Xcode 构建、设备体验和提交授权是发行前的待验证事项。
