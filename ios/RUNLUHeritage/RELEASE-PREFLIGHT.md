# RUNLU HERITAGE · iOS V1.0 · Release preflight

Review-only candidate. No store record, signing entitlement, production change or App Review submission is authorized by this document.

## Product metadata draft

- App name: RUNLU HERITAGE (availability not reserved); Chinese display name: 润庐传统棋苑 / 潤廬傳統棋苑.
- Version 1.0, build 2 (Build 1 confirmed installed on the older physical iPhone), existing bundle identifier `ca.runlu.heritage`; primary language English. Board Games / Strategy proposed, pending actual App Store Connect options. iOS 17 minimum; iPhone and iPad supported by current project settings; iPad needs separate layout/physical or corresponding simulator review.
- Proposed price CA$1.99 one-time purchase; no ads, accounts, subscriptions or in-app purchases. Owner approval and current paid-app agreement required before setting a price.
- Marketing URL: https://runlu.ca/heritage-games/; existing general support URL: https://runlu.ca/support.html. Dedicated privacy/support pages at `/privacy/heritage/` and `/support/heritage/` are release blockers until separately approved, published and confirmed by HTTPS. Do not submit a broken or generic placeholder policy.
- The three games are native SwiftUI boards with a bundled JavaScriptCore engine, no downloaded scripts, no remote game service. Retain the original 99-move replay and legacy saved games; new Herd games use 夹、挑、顶 (pinch, split, push) candidate and 215-move replay. Historical reconstruction remains experimental. 19 lessons in total, offline play and three local AI difficulties.

## Five-language listing text (review draft)

| Locale | Subtitle |
| --- | --- |
| en | Three timeless board games |
| zh-Hans | 三款传统棋类，乐在其中 |
| zh-Hant | 三款傳統棋類，樂在其中 |
| fr | Trois jeux de stratégie |
| es | Tres juegos de estrategia |

**English:** Discover Block the Bull, Herd the Bull and Gomoku. Play offline with a friend or against three local computer difficulty levels. Learn with 19 interactive lessons and explore two recorded comeback games. Revisit saved matches, track your progress and enjoy a quiet, ad-free board-game experience. Herd the Bull is an experimental reconstruction inspired by folk-game memories. No account is required.

**简体中文：** 体验憋死牛、赶牛蛋与五子棋。离线双人对战，或挑战三级本地电脑对手。通过19课互动教学学习规则，欣赏两份逆转棋谱，收藏对局、记录战绩。赶牛蛋为源于民间棋记忆的实验复原版本。无广告、无需账号。

**繁體中文：** 體驗憋死牛、趕牛蛋與五子棋。離線雙人對戰，或挑戰三級本機電腦對手。透過19課互動教學學習規則，欣賞兩份逆轉棋譜，收藏對局、記錄戰績。趕牛蛋是源於民間棋記憶的實驗復原版本。無廣告、無需帳號。

**Français :** Découvrez Block the Bull, Herd the Bull et le gomoku. Jouez hors ligne à deux ou contre l’ordinateur avec trois niveaux de difficulté. Apprenez grâce à 19 leçons interactives, analysez deux parties de remontée et retrouvez vos parties enregistrées et statistiques. Herd the Bull est une reconstitution expérimentale inspirée de souvenirs de jeux populaires. Sans publicité ni compte obligatoire.

**Español:** Descubre Block the Bull, Herd the Bull y el gomoku. Juega sin conexión con otra persona o contra la máquina en tres niveles de dificultad. Aprende con 19 lecciones interactivas, repasa dos partidas de remontada y consulta tus partidas guardadas y estadísticas. Herd the Bull es una reconstrucción experimental inspirada en recuerdos de juegos populares. Sin anuncios ni cuenta obligatoria.

## Privacy and review preparation

Proposed app privacy label: no data collected by the app, subject to final binary/dependency inspection. Game settings, learning progress, favorites and match history are stored locally. User-initiated website/support navigations leave the app; public website and support-contact processing have separate policies. Local data can be erased by the user via Settings; do not erase real owner data during acceptance. No tracking SDK, account, analytics or ad SDK. Review the existing privacy manifest and final App Privacy answers; owner to approve the exact declaration, age questionnaire and content rights by region. No Mainland China distribution or compliance claim without owner approval.

Review notes (draft): Launch the app without an account or network. Open each of the three games, switch human/computer modes, choose a difficulty, complete a lesson, and use the built-in replay and records views. Settings provides five languages, optional sound and haptics, and local data management. The app uses a bundled game engine and has no purchases inside the app. The Herd the Bull rules are an experimental digital reconstruction.

Before upload: check App Store name, Bundle ID, developer team and signing; validate device archive, approved screenshots and privacy/support pages; confirm age rating, rights, export compliance, app availability and release method; then obtain owner approval to upload and separately submit for review. Do not assume any prior approval for launch, pricing, agreement acceptance or production website changes.

Apple references: https://developer.apple.com/app-store/submitting/ · https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/ · https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/.

## Dedicated privacy-policy text (five-language draft; not published)

- **English:** RUNLU HERITAGE stores game records, preferences and lesson progress locally on your device. No account, advertising, tracking or analytics is used in the game. No game data is sent to RUNLU by the app. Settings lets you erase local game data. When you choose the website or support link, your browser opens a separate service governed by its own privacy notice. If you contact support, provide only the information needed to resolve your question. Contact: support@runlu.ca (owner to confirm current delivery).
- **简体中文：** 润庐传统棋苑在你的设备上本地保存棋谱、设置与教学进度。游戏不使用账号、广告、追踪或统计分析，不向润庐发送棋局数据。你可在设置中清除本地游戏数据。主动打开官网或支持链接时，将进入受独立隐私声明约束的浏览器服务。联系支持时，请仅提供解决问题所需的信息。联系：support@runlu.ca（待负责人确认可达）。
- **繁體中文：** 潤廬傳統棋苑在你的裝置上儲存棋譜、設定與教學進度。遊戲不使用帳號、廣告、追蹤或統計分析，不向潤廬傳送棋局資料。你可在設定中清除本機遊戲資料。主動開啟官網或支援連結時，將進入受獨立隱私聲明規範的瀏覽器服務。聯絡支援時，請僅提供解決問題所需的資訊。聯絡：support@runlu.ca（待負責人確認可達）。
- **Français :** RUNLU HERITAGE conserve les parties, les préférences et la progression des leçons sur votre appareil. Le jeu n’utilise ni compte, ni publicité, ni suivi, ni analyses d’utilisation. L’app n’envoie aucune donnée de partie à RUNLU. Vous pouvez effacer ces données dans les réglages. Les liens vers le site et l’assistance ouvrent un service distinct dans le navigateur, régi par sa propre politique de confidentialité. En contactant l’assistance, fournissez uniquement les informations nécessaires. Contact : support@runlu.ca (accessibilité à confirmer par le responsable).
- **Español:** RUNLU HERITAGE guarda en tu dispositivo las partidas, las preferencias y el progreso de las lecciones. El juego no utiliza cuentas, publicidad, seguimiento ni análisis de uso. La app no envía datos de partidas a RUNLU. Puedes borrar los datos locales en Ajustes. Los enlaces al sitio web y al soporte abren un servicio independiente en el navegador sujeto a su propio aviso de privacidad. Si contactas con soporte, proporciona solo la información necesaria. Contacto: support@runlu.ca (pendiente de confirmación por el responsable).

Support draft: Provide the app version/build, device model, iOS version, game and short description. Avoid sending personal account information or unrelated files. Owner must approve publication and contact address. No guaranteed response time.
