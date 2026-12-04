# RMS-WEB-001 · RUNLU MUSIC STUDIO Web V1.0

官网公开欣赏页位于 `/music/`。官网桌面「探索」菜单、移动菜单、页脚、站点地图和栏目索引均已接入。页面沿用 RUNLU 导航、页脚、语言偏好和已有暮色照片，播放器沿用音乐原型的浏览器原生音频机制和十秒进退行为。创作工作室的账号、私人曲库、签名链接、生成、存储和计费流程仍在既有工程分支中独立运行。

## 音乐资产核查

此次在官网工作区、已连接的 Drive 以及 GitHub 音乐分支、工作流记录和当前可见附件中查找。远端历史记录证明部分录音曾经生成或归档。2026-12-04 用户提供四首原始 MP3，并确认四首均可在 RUNLU 官网公开试听和下载。四首均为 44.1 kHz 双声道，FFmpeg 完整解码通过，SHA-256 与历史制作记录一致。

| 作品 | 本轮核查结果 |
| --- | --- |
| 一路走来，所幸有你 | 官网本地试听原型标有中文男声和英文女声《Through Every Mile》，要求听众自行选择本地文件。首个完整作品和英文女声工作流有成功记录，当前运行附件不可见，未核验文件与标称版本的对应关系。 |
| 风吹过的那些年 | 中文女声和英文女声有独立成功运行记录，当前均未返回音频附件。未找到经确认的男声成品。 |
| When the Lights Go Down | 既有工程审计记载 V1 男女对唱有私人曲库归档和历史播放、下载验证，约 182.5 秒。V2 审计记载的是创作配置。此次未从私人曲库提取音频，也未找到 V1 或 V2 的公开授权。 |
| 有光的地方，就是家 | 中文对唱版，2:55，已获准公开试听及下载。 |
| 灯火之外，仍有你 | V3 B 中文版（2:52）与 V3 C 英文版（2:51）已获准公开试听及下载。中文 A 和 C 未提交。 |
| 润庐之声 | 纯音乐版，2:50，已获准公开试听及下载。 |

核查来源

- [官网本地试听原型](https://github.com/nevergiveup980-ux/Runlu.ca/blob/main/music-living-visuals-test.html)
- [首个完整作品运行](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/42073209214) · [英文女声 Demo 02](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/42091656265)
- [中文女声运行](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/42494971784) · [英文女声运行](https://github.com/nevergiveup980-ux/Runlu.ca/actions/runs/42496045772)
- [V1 私人曲库与 V2 创作配置审计](https://github.com/nevergiveup980-ux/Runlu.ca/blob/feature/runlu-music-studio-v2/music/v2/AUDIT_2026-11-15.md)
- [《灯火之外，仍有你》生成报告](https://github.com/nevergiveup980-ux/Runlu.ca/blob/feature/runlu-music-v3-beyond-city-lights/music/v3/beyond-city-lights/GENERATION_RESULT.md) · [品牌试听包报告](https://github.com/nevergiveup980-ux/Runlu.ca/blob/feature/runlu-voice-brand-music-20261115/music/brand/runlu-voice-20261115/PACKAGE_RESULT.md)

三首有歌词的录音使用历史创作稿的原文歌词。作品封面取自官网已有暮色与日出照片，介绍和版本标签提供四语。

## 作品发布方式

每个演唱版本对应 `music/catalog.mjs` 中的一条记录。确认录音、词曲、演唱及封面等相关授权，核对可播放的源文件后，将获准公开传输的版本加入 `music/recordings/`，并设置 `streamingApproved: true`。给 `title`、`version`、`description` 及可选封面描述 `coverAlt` 提供 `en`、`zh`、`fr`、`es`。公开封面放在 `music/covers/`。原创歌词可保留原文，写入 `lyrics.en` 作为回退文本，并用 `lyricsLanguage` 标明实际原文语言。

下载入口需要单独确认下载授权，再配置 `downloadApproved: true` 和 `download`。静态在线播放 URL 可被浏览器直接读取，隐藏下载按钮无法阻止用户保存流媒体。若授权条款禁止提供可直接读取的音频 URL，该版本应继续留在私人曲库。私有母带和授权凭证留在私有存储。

## 验证与费用

- Chromium 桌面 1440×1050 和移动视口 390×844。验证官网入口、页面导航、四语切换、刷新保留、播放器进退和进度定位、循环回绕、单一播放、错误提示、下载事件和建议文件名、缺授权版本隐藏。
- 对四首真实 MP3 逐首验证 Chromium 播放进度和下载，下载文件与原文件逐字节一致。权限、进度定位、循环及失败分支另用测试专用内存 WAV 覆盖。
- 首页快捷入口、现有商务链接保护、观势访问与本地推理、站点地图和内部链接检查已运行。全站四语检查在分支与原始 `main` 上报告相同的 13 项既有错误，涉及 Frontiers 草稿和 View 048–050。
- 本次没有发起模型调用、运行生成工作流、新增订阅、充值或配置付费资源。页面使用静态资源，无生成接口及密钥。标准 GitHub PR 检查沿用仓库现有设置。
- 页面截图为候选分支的实际页面。[桌面](desktop.jpg) · [手机尺寸](mobile.jpg)

浏览器回归可在运行静态站后执行 `node tests/music-studio-browser.cjs`。脚本需要既有 Playwright 和 Chromium。可通过 `RUNLU_TEST_URL`、`CHROMIUM_EXECUTABLE` 配置目标与浏览器。

## 五项实机验收

1. 在电脑从首页「探索」进入音乐工作室，在手机从移动菜单进入。核对栏目、页脚返回、品牌文案和小屏布局。
2. 依次切换 English、中文、Français、Español，再刷新页面，核对界面和语言偏好。
3. 首批授权音频加入后，在手机和电脑试听，操作播放、暂停、拖动、十秒进退和单曲循环。
4. 核对各演唱版本对应的真实录音、封面、歌词及介绍。用手机「文件」打开授权下载，比较文件名与音频。
5. 检查曲库只展示取得公开授权的录音，下载按钮只出现在获准的版本，并确认候选页面没有创作、付款或生成入口。

真实录音已完成浏览器自动化测试，手机和电脑的实机验收由用户完成。正式站合并与发布等待用户批准。
