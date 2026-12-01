// Music UI translation only. Never translate authored fields or stored song data.
(()=>{
 const languages=['zh','en','fr','es'];
 const rows=[
  [
    "请点击播放器继续播放。",
    "Tap the player to resume playback.",
    "Touchez le lecteur pour reprendre la lecture.",
    "Toca el reproductor para continuar."
  ],
  [
    "男女声区分、和声、吉他音色、副歌、发音…",
    "Male/female separation, harmony, guitar tone, hook, pronunciation…",
    "Séparation des voix, harmonies, timbre de guitare, refrain, prononciation…",
    "Separación de voces, armonía, tono de guitarra, estribillo, pronunciación…"
  ],
  [
    "让旋律留下来。",
    "Let the melody stay.",
    "Que la mélodie reste.",
    "Que la melodía permanezca."
  ],
  [
    "Emotional Duet · 试听、下载、保存与重播",
    "Emotional Duet · Listen, download, save and replay",
    "Duo émouvant · Écouter, télécharger, enregistrer et réécouter",
    "Dúo emotivo · Escuchar, descargar, guardar y volver a escuchar"
  ],
  [
    "导入已有歌曲 · 免费验收",
    "Import an existing song · Free review",
    "Importer un morceau existant · Essai gratuit",
    "Importar una canción existente · Prueba gratuita"
  ],
  [
    "选择现有 V1 MP3，不会上传或触发收费生成。本页只保存到当前设备浏览器；共享此浏览器的人也可访问。清理网站数据可能删除歌曲，请保留下载备份。",
    "Select an existing V1 MP3. No upload or paid generation. Songs stay in this browser and are accessible to others sharing it. Clearing site data may delete songs; keep a downloaded backup.",
    "Sélectionnez un MP3 V1 existant. Aucun envoi ni génération payante. Les morceaux restent dans ce navigateur, accessibles à ses autres utilisateurs. Effacer les données peut les supprimer ; conservez une copie.",
    "Selecciona un MP3 V1 existente. Sin subidas ni generación de pago. Las canciones quedan en este navegador y otros usuarios del mismo pueden acceder a ellas. Borrar sus datos puede eliminarlas; conserva una copia."
  ],
  [
    "歌曲名称",
    "Song title",
    "Titre du morceau",
    "Título de la canción"
  ],
  [
    "版本（每次导入独立保存）",
    "Version (each import is saved separately)",
    "Version (chaque import est enregistré séparément)",
    "Versión (cada importación se guarda por separado)"
  ],
  [
    "MP3 文件 · 最大 50 MB",
    "MP3 file · Up to 50 MB",
    "Fichier MP3 · 50 Mo maximum",
    "Archivo MP3 · Hasta 50 MB"
  ],
  [
    "Save MP3 · 保存并试听",
    "Save MP3 · Save and listen",
    "Enregistrer le MP3 et écouter",
    "Guardar MP3 y escuchar"
  ],
  [
    "正在打开本机歌曲库…",
    "Opening the local library…",
    "Ouverture de la bibliothèque locale…",
    "Abriendo la biblioteca local…"
  ],
  [
    "我的歌曲",
    "My songs",
    "Mes morceaux",
    "Mis canciones"
  ],
  [
    "iPhone Safari 可能显示下载、音频预览或分享菜单。可通过分享 → 存储到“文件”保存；请在“文件”中确认，不代表点击后一定自动保存。",
    "iPhone Safari may show a download, audio preview or share menu. Use Share → Save to Files when available and confirm the file is saved. A click does not guarantee automatic saving.",
    "Safari sur iPhone peut afficher un téléchargement, un aperçu audio ou le partage. Utilisez Partager → Enregistrer dans Fichiers si disponible, puis vérifiez le fichier. Un clic ne garantit pas l’enregistrement automatique.",
    "Safari en iPhone puede mostrar una descarga, una vista previa o el menú Compartir. Usa Compartir → Guardar en Archivos cuando esté disponible y confirma que se guardó. Un clic no garantiza el guardado automático."
  ],
  [
    "账号私人歌曲库 · 接入验收",
    "Private account library · Integration review",
    "Bibliothèque privée du compte · Vérification",
    "Biblioteca privada de la cuenta · Verificación"
  ],
  [
    "本页为音乐工作室测试版。账号歌曲存储在私人云端；本机导入内容不会自动上传。刷新后重新登录即可读取已保存歌曲。",
    "This is the music studio test build. Account songs stay in private cloud storage; local imports are not uploaded automatically. Sign in again after refreshing to read saved songs.",
    "Version de test du studio musical. Les morceaux du compte restent privés dans le cloud ; les imports locaux ne sont pas envoyés automatiquement. Reconnectez-vous après actualisation.",
    "Versión de prueba del estudio musical. Las canciones de la cuenta se guardan en la nube privada; las importaciones locales no se suben automáticamente. Inicia sesión de nuevo tras actualizar."
  ],
  [
    "尚未登录，请使用你为 RUNLU 设置的账号密码。",
    "Not signed in. Use the password you set for your RUNLU account.",
    "Non connecté. Utilisez le mot de passe de votre compte RUNLU.",
    "Sin iniciar sesión. Usa la contraseña que configuraste para tu cuenta RUNLU."
  ],
  [
    "RUNLU 账号邮箱",
    "RUNLU account email",
    "Adresse e-mail du compte RUNLU",
    "Correo de la cuenta RUNLU"
  ],
  [
    "密码",
    "Password",
    "Mot de passe",
    "Contraseña"
  ],
  [
    "登录并读取私人歌曲库",
    "Sign in and open private library",
    "Se connecter et ouvrir la bibliothèque privée",
    "Iniciar sesión y abrir la biblioteca privada"
  ],
  [
    "忘记 RUNLU 密码？前往账号页找回",
    "Forgot your RUNLU password? Open the account page",
    "Mot de passe RUNLU oublié ? Ouvrir la page du compte",
    "¿Olvidaste tu contraseña RUNLU? Abrir la página de cuenta"
  ],
  [
    "刷新账号歌曲",
    "Refresh account songs",
    "Actualiser les morceaux du compte",
    "Actualizar canciones de la cuenta"
  ],
  [
    "退出本页账号",
    "Sign out of this page",
    "Se déconnecter de cette page",
    "Cerrar sesión en esta página"
  ],
  [
    "加载更多",
    "Load more",
    "Charger plus",
    "Cargar más"
  ],
  [
    "When the Lights Go Down · V2 创作配置",
    "When the Lights Go Down · V2 creative recipe",
    "When the Lights Go Down · Configuration créative V2",
    "When the Lights Go Down · Configuración creativa V2"
  ],
  [
    "72 BPM · E minor · 约 3–3.5 分钟。深情电吉他、男中低音与女中音对唱、自然交流与分层和声。",
    "72 BPM · E minor · About 3–3.5 minutes. Expressive electric guitar, baritone/alto duet, natural exchanges and layered harmonies.",
    "72 BPM · Mi mineur · Environ 3 à 3,5 minutes. Guitare électrique expressive, duo baryton/alto, échanges naturels et harmonies superposées.",
    "72 BPM · Mi menor · Unos 3–3,5 minutos. Guitarra eléctrica expresiva, dúo barítono/contralto, diálogo natural y armonías en capas."
  ],
  [
    "这些是提示词目标，尚未生成或试听验收，不保证模型精确控制声部、调性或时长。",
    "These are prompt goals. No V2 audio has been generated or reviewed; exact voices, key and duration are not guaranteed.",
    "Ce sont des objectifs de consigne. Aucun audio V2 n’a été généré ou évalué ; les voix, la tonalité et la durée exactes ne sont pas garanties.",
    "Son objetivos de la indicación. No se ha generado ni evaluado audio V2; no se garantizan voces, tonalidad ni duración exactas."
  ],
  [
    "查看 V2 歌词与制作配置（不生成）",
    "View V2 lyrics and production recipe (no generation)",
    "Voir les paroles et la configuration V2 (sans génération)",
    "Ver letra y configuración V2 (sin generar)"
  ],
  [
    "独立 V2 配置尚未载入；没有 V2 成品音频。",
    "The V2 recipe is not loaded. No finished V2 audio exists.",
    "La configuration V2 n’est pas chargée. Aucun audio V2 finalisé n’existe.",
    "La configuración V2 no está cargada. No existe audio V2 terminado."
  ],
  [
    "V2 配置 · 只读",
    "V2 recipe · Read only",
    "Configuration V2 · Lecture seule",
    "Configuración V2 · Solo lectura"
  ],
  [
    "歌词与声部安排",
    "Lyrics and vocal roles",
    "Paroles et répartition des voix",
    "Letra y reparto de voces"
  ],
  [
    "制作提示",
    "Production direction",
    "Consignes de production",
    "Indicaciones de producción"
  ],
  [
    "下载独立 V2 配置",
    "Download the separate V2 recipe",
    "Télécharger la configuration V2 indépendante",
    "Descargar la configuración V2 independiente"
  ],
  [
    "收费生成保持关闭。账号私人库已配置；请使用自己的 RUNLU 账号登录。",
    "Paid generation remains disabled. Sign in with your RUNLU account to open your private library.",
    "La génération payante reste désactivée. Connectez-vous avec votre compte RUNLU pour ouvrir votre bibliothèque privée.",
    "La generación de pago sigue desactivada. Inicia sesión con tu cuenta RUNLU para abrir tu biblioteca privada."
  ],
  [
    "未开始下载？点此打开或保存 MP3",
    "Download did not start? Open or save the MP3 here",
    "Le téléchargement n’a pas commencé ? Ouvrir ou enregistrer le MP3 ici",
    "¿No comenzó la descarga? Abrir o guardar el MP3 aquí"
  ],
  [
    "试听 / 刷新播放链接",
    "Listen / Refresh playback link",
    "Écouter / Actualiser le lien audio",
    "Escuchar / Actualizar enlace de audio"
  ],
  [
    "Download MP3",
    "Download MP3",
    "Télécharger le MP3",
    "Descargar MP3"
  ],
  [
    "尚无歌曲。导入现有 MP3 即可开始免费测试。",
    "No songs yet. Import an existing MP3 for a free test.",
    "Aucun morceau. Importez un MP3 existant pour un essai gratuit.",
    "Aún no hay canciones. Importa un MP3 existente para una prueba gratuita."
  ],
  [
    "音频不可用或文件损坏，请重新导入原始 MP3。",
    "Audio unavailable or damaged. Import the original MP3 again.",
    "Audio indisponible ou endommagé. Réimportez le MP3 original.",
    "Audio no disponible o dañado. Vuelve a importar el MP3 original."
  ],
  [
    "歌曲文件不可用，请重新导入。",
    "Song file unavailable. Import it again.",
    "Fichier audio indisponible. Réimportez-le.",
    "Archivo de canción no disponible. Impórtalo de nuevo."
  ],
  [
    "已发起下载。Safari 如显示预览，可分享并存储到“文件”。请确认文件已保存。",
    "Download requested. If Safari opens a preview, use Share to save to Files. Confirm that the file was saved.",
    "Téléchargement demandé. Si Safari ouvre un aperçu, utilisez Partager pour enregistrer dans Fichiers. Vérifiez l’enregistrement.",
    "Descarga solicitada. Si Safari abre una vista previa, usa Compartir para guardar en Archivos. Confirma que se guardó."
  ],
  [
    "已发起下载。Safari 如显示预览，可分享并存储到“文件”；请确认已保存。",
    "Download requested. If Safari opens a preview, share it to Files and confirm it is saved.",
    "Téléchargement demandé. Si Safari ouvre un aperçu, partagez-le vers Fichiers et vérifiez l’enregistrement.",
    "Descarga solicitada. Si Safari abre una vista previa, compártela en Archivos y confirma que se guardó."
  ],
  [
    "此前已发起下载（实际保存需自行确认）。",
    "Download previously requested (confirm the saved file yourself).",
    "Téléchargement déjà demandé (vérifiez vous-même le fichier enregistré).",
    "Descarga solicitada anteriormente (confirma que el archivo se guardó)."
  ],
  [
    "尚未下载",
    "Not downloaded yet",
    "Pas encore téléchargé",
    "Aún sin descargar"
  ],
  [
    "歌曲库不可用，请检查浏览器存储设置。",
    "Library unavailable. Check browser storage settings.",
    "Bibliothèque indisponible. Vérifiez le stockage du navigateur.",
    "Biblioteca no disponible. Revisa el almacenamiento del navegador."
  ],
  [
    "请输入歌曲名称。",
    "Enter a song title.",
    "Saisissez un titre.",
    "Introduce un título."
  ],
  [
    "正在验证并保存 MP3…",
    "Checking and saving MP3…",
    "Vérification et enregistrement du MP3…",
    "Verificando y guardando MP3…"
  ],
  [
    "已保存到本机。可直接试听、下载，刷新后重播。",
    "Saved locally. Listen, download and replay after refreshing.",
    "Enregistré localement. Écoutez, téléchargez et réécoutez après actualisation.",
    "Guardado localmente. Escucha, descarga y vuelve a reproducir tras actualizar."
  ],
  [
    "本机歌曲库已就绪 · 免费测试模式",
    "Local library ready · Free test mode",
    "Bibliothèque locale prête · Mode d’essai gratuit",
    "Biblioteca local lista · Modo de prueba gratuito"
  ],
  [
    "无法打开本机歌曲库，请检查浏览器存储设置。",
    "Cannot open the local library. Check browser storage settings.",
    "Impossible d’ouvrir la bibliothèque locale. Vérifiez le stockage du navigateur.",
    "No se puede abrir la biblioteca local. Revisa el almacenamiento del navegador."
  ],
  [
    "请关闭其他工作室页面后重试。",
    "Close other Studio tabs and try again.",
    "Fermez les autres onglets Studio et réessayez.",
    "Cierra las otras pestañas del estudio e inténtalo de nuevo."
  ],
  [
    "保存失败：存储空间不足或浏览器存储不可用。请保留原始 MP3。",
    "Save failed: browser storage is full or unavailable. Keep the original MP3.",
    "Échec de l’enregistrement : stockage plein ou indisponible. Conservez le MP3 original.",
    "Error al guardar: almacenamiento lleno o no disponible. Conserva el MP3 original."
  ],
  [
    "请选择有效 MP3（最大 50 MB）。",
    "Choose a valid MP3 (up to 50 MB).",
    "Choisissez un MP3 valide (50 Mo maximum).",
    "Elige un MP3 válido (hasta 50 MB)."
  ],
  [
    "文件内容不是 MP3，未保存。",
    "This file is not MP3. Nothing was saved.",
    "Ce fichier n’est pas un MP3. Rien n’a été enregistré.",
    "El archivo no es MP3. No se guardó nada."
  ],
  [
    "音频读取超时，未保存。",
    "Audio loading timed out. Nothing was saved.",
    "Chargement audio expiré. Rien n’a été enregistré.",
    "Se agotó el tiempo de carga. No se guardó nada."
  ],
  [
    "音频时长无效，未保存。",
    "Invalid audio duration. Nothing was saved.",
    "Durée audio invalide. Rien n’a été enregistré.",
    "Duración de audio no válida. No se guardó nada."
  ],
  [
    "浏览器无法播放此 MP3，未保存。",
    "The browser cannot play this MP3. Nothing was saved.",
    "Le navigateur ne peut pas lire ce MP3. Rien n’a été enregistré.",
    "El navegador no puede reproducir este MP3. No se guardó nada."
  ],
  [
    "正在载入 V2 配置…",
    "Loading the V2 recipe…",
    "Chargement de la configuration V2…",
    "Cargando la configuración V2…"
  ],
  [
    "配置文件暂不可用，请稍后重试。",
    "Recipe unavailable. Try again later.",
    "Configuration indisponible. Réessayez plus tard.",
    "Configuración no disponible. Inténtalo más tarde."
  ],
  [
    "V2 配置不完整，未载入。",
    "Incomplete V2 recipe. Not loaded.",
    "Configuration V2 incomplète. Non chargée.",
    "Configuración V2 incompleta. No se cargó."
  ],
  [
    "V2 配置已载入，仅供查看；未生成音频，不会覆盖 V1。",
    "V2 recipe loaded for review only. No audio generated; V1 is preserved.",
    "Configuration V2 chargée en lecture seule. Aucun audio généré ; V1 est préservée.",
    "Configuración V2 cargada solo para consultar. No se generó audio; V1 se conserva."
  ],
  [
    "会话已过期，请重新登录。",
    "Session expired. Sign in again.",
    "Session expirée. Reconnectez-vous.",
    "La sesión caducó. Inicia sesión de nuevo."
  ],
  [
    "已登录，但无法连接本机歌曲服务。请确认验收服务器正在运行后点击刷新。",
    "Signed in, but the local song service is unreachable. Check that the review server is running, then refresh.",
    "Connecté, mais le service audio local est inaccessible. Vérifiez le serveur d’essai, puis actualisez.",
    "Sesión iniciada, pero el servicio local no responde. Comprueba el servidor de pruebas y actualiza."
  ],
  [
    "登录已失效，请重新登录。",
    "Sign-in expired. Sign in again.",
    "Connexion expirée. Reconnectez-vous.",
    "El acceso caducó. Inicia sesión de nuevo."
  ],
  [
    "歌曲不存在或无权访问。",
    "Song not found or access denied.",
    "Morceau introuvable ou accès refusé.",
    "Canción no encontrada o acceso denegado."
  ],
  [
    "歌曲尚未保存为可播放音频。",
    "The song has no saved playable audio yet.",
    "Le morceau n’a pas encore d’audio enregistré lisible.",
    "La canción aún no tiene audio reproducible guardado."
  ],
  [
    "歌曲服务暂不可用，请在本机验收服务器打开本页。",
    "Song service unavailable. Open this page on the local review server.",
    "Service audio indisponible. Ouvrez cette page sur le serveur local d’essai.",
    "Servicio de canciones no disponible. Abre esta página en el servidor local de pruebas."
  ],
  [
    "请求失败，请重试。",
    "Request failed. Try again.",
    "Échec de la demande. Réessayez.",
    "La solicitud falló. Inténtalo de nuevo."
  ],
  [
    "等待音频",
    "Waiting for audio",
    "En attente d’audio",
    "Esperando audio"
  ],
  [
    "播放链接可能已过期，点击“刷新播放链接”重新获取，无需重新生成。",
    "The audio link may have expired. Refresh the playback link; do not generate again.",
    "Le lien audio a peut-être expiré. Actualisez-le sans générer de nouveau.",
    "El enlace de audio puede haber caducado. Actualízalo sin volver a generar."
  ],
  [
    "链接已更新，请点击播放器播放。",
    "Link refreshed. Press play in the player.",
    "Lien actualisé. Lancez la lecture dans le lecteur.",
    "Enlace actualizado. Pulsa reproducir en el reproductor."
  ],
  [
    "下载地址无效。",
    "Invalid download address.",
    "Adresse de téléchargement invalide.",
    "Dirección de descarga no válida."
  ],
  [
    "下载失败或链接已过期，请重试。",
    "Download failed or link expired. Try again.",
    "Téléchargement échoué ou lien expiré. Réessayez.",
    "La descarga falló o el enlace caducó. Inténtalo de nuevo."
  ],
  [
    "未返回有效 MP3。",
    "No valid MP3 was returned.",
    "Aucun MP3 valide n’a été reçu.",
    "No se recibió un MP3 válido."
  ],
  [
    "已读取账号私人歌曲库。",
    "Private account library loaded.",
    "Bibliothèque privée du compte chargée.",
    "Biblioteca privada de la cuenta cargada."
  ],
  [
    "账号歌曲库暂无已保存歌曲。本机歌曲不会自动上传。",
    "No saved account songs yet. Local songs are not uploaded automatically.",
    "Aucun morceau enregistré dans le compte. Les morceaux locaux ne sont pas envoyés automatiquement.",
    "La cuenta aún no tiene canciones guardadas. Las canciones locales no se suben automáticamente."
  ],
  [
    "正在登录…",
    "Signing in…",
    "Connexion…",
    "Iniciando sesión…"
  ],
  [
    "账号服务响应异常，请稍后重试。",
    "Unexpected account service response. Try again later.",
    "Réponse inattendue du service de compte. Réessayez plus tard.",
    "Respuesta inesperada del servicio de cuenta. Inténtalo más tarde."
  ],
  [
    "邮箱或 RUNLU 密码不正确。忘记密码可通过下方账号页找回。",
    "Incorrect email or RUNLU password. Use the account link below to recover your password.",
    "Adresse e-mail ou mot de passe RUNLU incorrect. Utilisez le lien du compte pour récupérer le mot de passe.",
    "Correo o contraseña RUNLU incorrectos. Usa el enlace de cuenta para recuperar la contraseña."
  ],
  [
    "请先在邮箱中确认 RUNLU 注册邮件，再登录。",
    "Confirm your RUNLU registration email before signing in.",
    "Confirmez votre inscription RUNLU par e-mail avant de vous connecter.",
    "Confirma el correo de registro RUNLU antes de iniciar sesión."
  ],
  [
    "此账号暂时不可用，请联系 RUNLU 支持。",
    "This account is unavailable. Contact RUNLU support.",
    "Ce compte est indisponible. Contactez l’assistance RUNLU.",
    "Esta cuenta no está disponible. Contacta con soporte de RUNLU."
  ],
  [
    "登录尝试过于频繁，请稍后再试。",
    "Too many sign-in attempts. Try again later.",
    "Trop de tentatives de connexion. Réessayez plus tard.",
    "Demasiados intentos de acceso. Inténtalo más tarde."
  ],
  [
    "登录未成功，请通过下方 RUNLU 账号页检查账号状态。",
    "Sign-in unsuccessful. Check your account using the RUNLU account link below.",
    "Connexion non aboutie. Vérifiez votre compte via le lien RUNLU ci-dessous.",
    "No se pudo iniciar sesión. Revisa tu cuenta mediante el enlace RUNLU inferior."
  ],
  [
    "请使用已注册的 RUNLU 账号登录。",
    "Sign in with a registered RUNLU account.",
    "Connectez-vous avec un compte RUNLU enregistré.",
    "Inicia sesión con una cuenta RUNLU registrada."
  ],
  [
    "此账号需要多因素验证，请使用现有账号页面完成验证后再接入。",
    "This account requires multi-factor verification. Complete it through the existing account flow before connecting.",
    "Ce compte nécessite une vérification multifacteur. Effectuez-la via la page du compte avant la connexion.",
    "Esta cuenta requiere verificación multifactor. Complétala mediante la página de cuenta antes de conectar."
  ],
  [
    "已登录，正在读取私人歌曲库…",
    "Signed in. Loading the private library…",
    "Connecté. Chargement de la bibliothèque privée…",
    "Sesión iniciada. Cargando la biblioteca privada…"
  ],
  [
    "无法连接 RUNLU 账号服务，请检查网络后再试。",
    "Cannot reach the RUNLU account service. Check your network and try again.",
    "Service de compte RUNLU inaccessible. Vérifiez votre réseau et réessayez.",
    "No se puede conectar al servicio de cuenta RUNLU. Revisa la red e inténtalo de nuevo."
  ],
  [
    "已清除本页会话与私人播放链接。",
    "This page's session and private playback links were cleared.",
    "La session de cette page et les liens audio privés ont été effacés.",
    "Se borraron la sesión de esta página y los enlaces privados de reproducción."
  ],
  [
    "本页已退出；远端退出请求未确认。",
    "Signed out locally; remote sign-out was not confirmed.",
    "Déconnexion locale effectuée ; déconnexion distante non confirmée.",
    "Sesión local cerrada; no se confirmó el cierre remoto."
  ],
  [
    "Golden Echoes · 原创对唱工作室 · 离线预览",
    "Golden Echoes · Original Duet Workshop · Offline Preview",
    "Golden Echoes · Atelier de duo original · Aperçu hors ligne",
    "Golden Echoes · Taller de dúo original · Vista previa sin conexión"
  ],
  [
    "写作、排练及比较本机样音。本页不会生成人声或上传文件。",
    "Write, rehearse and compare local demo recordings. This page does not generate AI vocals or upload your files.",
    "Écrivez, répétez et comparez des démos locales. Cette page ne génère pas de voix et n’envoie pas vos fichiers.",
    "Escribe, ensaya y compara grabaciones locales. Esta página no genera voces ni sube archivos."
  ],
  [
    "01 · 歌曲蓝图",
    "01 · Song blueprint",
    "01 · Plan du morceau",
    "01 · Plan de la canción"
  ],
  [
    "BPM",
    "BPM",
    "BPM",
    "BPM"
  ],
  [
    "调性",
    "Key",
    "Tonalité",
    "Tonalidad"
  ],
  [
    "对唱歌词 / 声部提示",
    "Duet lyrics / singer cues",
    "Paroles du duo / indications vocales",
    "Letra del dúo / indicaciones vocales"
  ],
  [
    "制作提示词",
    "Production prompt",
    "Consigne de production",
    "Indicación de producción"
  ],
  [
    "保存在此 iPhone",
    "Save on this iPhone",
    "Enregistrer sur cet iPhone",
    "Guardar en este iPhone"
  ],
  [
    "导出制作方案 JSON",
    "Export project JSON",
    "Exporter le projet JSON",
    "Exportar proyecto JSON"
  ],
  [
    "复制制作提示词",
    "Copy production prompt",
    "Copier la consigne",
    "Copiar indicación de producción"
  ],
  [
    "就绪 · 仅本机",
    "Ready · local only",
    "Prêt · local uniquement",
    "Listo · solo local"
  ],
  [
    "02 · A/B 试听",
    "02 · A/B listening",
    "02 · Écoute A/B",
    "02 · Escucha A/B"
  ],
  [
    "导入自己的样音文件，仅在当前浏览器会话中保留。",
    "Import your own demo audio files. They stay in this browser session.",
    "Importez vos démos audio. Elles restent dans cette session du navigateur.",
    "Importa tus archivos de demostración. Permanecen en esta sesión del navegador."
  ],
  [
    "样音 A",
    "Demo A",
    "Démo A",
    "Demo A"
  ],
  [
    "样音 B",
    "Demo B",
    "Démo B",
    "Demo B"
  ],
  [
    "切换 A / B",
    "Switch A / B",
    "Basculer A / B",
    "Cambiar A / B"
  ],
  [
    "尚未载入样音",
    "No demo loaded",
    "Aucune démo chargée",
    "Sin demo cargada"
  ],
  [
    "03 · 试听笔记",
    "03 · Review notes",
    "03 · Notes d’écoute",
    "03 · Notas de escucha"
  ],
  [
    "改进之处",
    "What to improve",
    "Points à améliorer",
    "Qué mejorar"
  ],
  [
    "保存笔记",
    "Save notes",
    "Enregistrer les notes",
    "Guardar notas"
  ],
  [
    "LocalStorage 仅保存文字。刷新后需重新导入音频。清理 Safari 数据前请先导出 JSON 备份。",
    "LocalStorage saves text only. Audio files must be re-imported after refreshing. Export a JSON backup before clearing Safari data.",
    "Le stockage local ne conserve que le texte. Réimportez l’audio après actualisation. Exportez une sauvegarde JSON avant d’effacer les données Safari.",
    "El almacenamiento local solo guarda texto. Vuelve a importar el audio tras actualizar. Exporta una copia JSON antes de borrar datos de Safari."
  ],
  [
    "← 原 RUNLU MUSIC 离线播放器",
    "← Original RUNLU MUSIC offline player",
    "← Lecteur hors ligne RUNLU MUSIC d’origine",
    "← Reproductor sin conexión RUNLU MUSIC original"
  ],
  [
    "已保存在此设备",
    "Saved locally on this device",
    "Enregistré localement sur cet appareil",
    "Guardado localmente en este dispositivo"
  ],
  [
    "本机保存不可用，请导出 JSON",
    "Local save unavailable; use Export JSON",
    "Enregistrement local indisponible ; exportez le JSON",
    "Guardado local no disponible; exporta JSON"
  ],
  [
    "提示词已复制",
    "Prompt copied",
    "Consigne copiée",
    "Indicación copiada"
  ],
  [
    "请选择并复制高亮提示词",
    "Select and copy the highlighted prompt",
    "Sélectionnez et copiez la consigne surlignée",
    "Selecciona y copia la indicación resaltada"
  ],
  [
    "可一次选择多首 MP3；单首使用上方歌曲名称，多首使用各自文件名。每首独立保存，失败文件不会影响其他歌曲。",
    "Select several MP3s at once. A single file uses the title above; multiple files use their filenames. Each saves separately; a failed file does not stop the others.",
    "Sélectionnez plusieurs MP3. Un seul fichier utilise le titre ci-dessus ; plusieurs utilisent leurs noms de fichier. Chaque morceau est enregistré séparément ; un échec ne bloque pas les autres.",
    "Selecciona varios MP3. Un archivo usa el título de arriba; varios usan sus nombres de archivo. Se guardan por separado; un fallo no bloquea los demás."
  ],
  [
    "导入处理完成，请查看每首歌曲的结果。",
    "Import processing finished. Check the result for each song.",
    "Import terminé. Consultez le résultat de chaque morceau.",
    "Importación finalizada. Revisa el resultado de cada canción."
  ],
  [
    "上一首",
    "Previous",
    "Précédent",
    "Anterior"
  ],
  [
    "下一首",
    "Next",
    "Suivant",
    "Siguiente"
  ],
  [
    "后退 10 秒",
    "Back 10s",
    "Reculer 10 s",
    "Retroceder 10 s"
  ],
  [
    "前进 10 秒",
    "Forward 10s",
    "Avancer 10 s",
    "Avanzar 10 s"
  ],
  [
    "播放",
    "Play",
    "Lire",
    "Reproducir"
  ],
  [
    "暂停",
    "Pause",
    "Pause",
    "Pausar"
  ],
  [
    "重复：关闭",
    "Repeat: Off",
    "Répéter : non",
    "Repetir: no"
  ],
  [
    "重复：单曲",
    "Repeat: One",
    "Répéter : un",
    "Repetir: una"
  ],
  [
    "重复：全部",
    "Repeat: All",
    "Répéter : tout",
    "Repetir: todas"
  ],
  [
    "无法开始播放，请点击该歌曲播放器重试。",
    "Could not start playback. Tap this song’s player to retry.",
    "Lecture impossible. Touchez le lecteur du morceau pour réessayer.",
    "No se pudo reproducir. Toca el reproductor de la canción para reintentar."
  ],
  [
    "把想法，写成一首歌。",
    "Turn an idea into a song.",
    "Transformez une idée en chanson.",
    "Convierte una idea en canción."
  ],
  [
    "描述你的故事与声音，开始创作。",
    "Describe your story and sound.",
    "Décrivez votre histoire et votre son.",
    "Describe tu historia y tu sonido."
  ],
  [
    "创作歌曲",
    "Create a song",
    "Créer une chanson",
    "Crear una canción"
  ],
  [
    "账号歌曲库",
    "Account library",
    "Bibliothèque du compte",
    "Biblioteca de la cuenta"
  ],
  [
    "CREATE · 创作",
    "CREATE · Your song",
    "CRÉER · Votre chanson",
    "CREAR · Tu canción"
  ],
  [
    "你想创作怎样的歌曲？",
    "What song would you like to create?",
    "Quelle chanson voulez-vous créer ?",
    "¿Qué canción quieres crear?"
  ],
  [
    "从一句想法开始，补充曲风、人声和歌词。可以先免费检查并保存草稿。",
    "Start with an idea. Add style, voice and lyrics. Check and save a draft for free.",
    "Décrivez une idée, puis le style, la voix et les paroles. Vérifiez et enregistrez gratuitement.",
    "Describe una idea, el estilo, la voz y la letra. Revisa y guarda un borrador gratis."
  ],
  [
    "歌曲想法与提示词",
    "Song idea and prompt",
    "Idée et consigne",
    "Idea e indicaciones"
  ],
  [
    "歌曲名称（可选）",
    "Song title (optional)",
    "Titre (facultatif)",
    "Título (opcional)"
  ],
  [
    "曲风",
    "Style",
    "Style",
    "Estilo"
  ],
  [
    "人声方向",
    "Vocal direction",
    "Voix souhaitée",
    "Dirección vocal"
  ],
  [
    "歌曲语言",
    "Song language",
    "Langue de la chanson",
    "Idioma de la canción"
  ],
  [
    "添加自己的歌词（可选）",
    "Add your lyrics (optional)",
    "Ajouter vos paroles (facultatif)",
    "Añadir tu letra (opcional)"
  ],
  [
    "歌词",
    "Lyrics",
    "Paroles",
    "Letra"
  ],
  [
    "免费检查创作内容",
    "Check my draft · Free",
    "Vérifier · Gratuit",
    "Revisar borrador · Gratis"
  ],
  [
    "生成歌曲 · 尚未启用",
    "Generate song · Not enabled yet",
    "Générer · Pas encore activé",
    "Generar · Aún no disponible"
  ],
  [
    "等待你的歌曲想法。",
    "Ready for your song idea.",
    "Décrivez votre chanson.",
    "Esperando tu idea."
  ],
  [
    "查看创作草稿",
    "View creation draft",
    "Voir le brouillon",
    "Ver borrador"
  ],
  [
    "保存创作草稿",
    "Save creation draft",
    "Enregistrer le brouillon",
    "Guardar borrador"
  ],
  [
    "导出创作草稿",
    "Export creation draft",
    "Exporter le brouillon",
    "Exportar borrador"
  ],
  [
    "使用 V2 对唱示例",
    "Use V2 duet example",
    "Utiliser le duo V2",
    "Usar el ejemplo de dúo V2"
  ],
  [
    "描述歌曲",
    "Describe your song",
    "Décrire la chanson",
    "Describir la canción"
  ],
  [
    "检查并保存草稿",
    "Check and save draft",
    "Vérifier et enregistrer",
    "Revisar y guardar"
  ],
  [
    "生成歌曲（待接入）",
    "Generate song (integration pending)",
    "Générer (intégration en attente)",
    "Generar (integración pendiente)"
  ],
  [
    "试听、下载与归档（等待成品）",
    "Listen, download and archive (awaiting audio)",
    "Écouter et archiver (en attente audio)",
    "Escuchar y archivar (esperando audio)"
  ],
  [
    "人声、调性和时长属于创作目标，无法保证模型精确遵循。未填歌词时，后续生成需支持从想法创作歌词。",
    "Voices, key and duration are goals, not guarantees. Without lyrics, generation needs support for writing them from your idea.",
    "Voix, tonalité et durée sont des objectifs sans garantie. Sans paroles, il faudra pouvoir les créer à partir de votre idée.",
    "Las voces, tonalidad y duración son objetivos sin garantía. Sin letra, se necesitará crearla a partir de tu idea."
  ],
  [
    "真实收费生成未启用。可以先提交免费联调任务检查服务流程；验证完成不会产生歌曲或音频。",
    "Paid generation is disabled. Submit a free task to test the service flow; validation does not produce songs or audio.",
    "La génération payante est désactivée. Testez le service gratuitement ; la validation ne produit ni chanson ni audio.",
    "La generación de pago está desactivada. Prueba el servicio gratis; la validación no produce canciones ni audio."
  ],
  [
    "草稿仅在点击保存后存于当前浏览器，不自动上传。共享设备上的其他人可读取；清理网站数据会删除草稿，请导出备份。",
    "Drafts stay in this browser after you save them; no automatic upload. Others sharing the device can read them. Export a backup before clearing site data.",
    "Les brouillons restent dans ce navigateur après enregistrement, sans envoi automatique. Les autres utilisateurs peuvent les lire. Exportez une copie avant d’effacer les données.",
    "Los borradores quedan en este navegador al guardar, sin subidas automáticas. Otros usuarios pueden leerlos. Exporta una copia antes de borrar los datos."
  ],
  [
    "例如：一首关于重逢的深情男女对唱，电吉他、温暖和声，副歌让人难忘。",
    "For example: an emotional reunion duet, electric guitar, warm harmonies and a memorable chorus.",
    "Par exemple : un duo sur les retrouvailles, guitare électrique, harmonies chaleureuses et refrain mémorable.",
    "Por ejemplo: un dúo sobre un reencuentro, guitarra eléctrica, armonías cálidas y un estribillo memorable."
  ],
  [
    "草稿已更改，请重新检查。",
    "Draft changed. Please check again.",
    "Brouillon modifié. Vérifiez à nouveau.",
    "Borrador modificado. Revísalo de nuevo."
  ],
  [
    "创作内容检查完成。尚未提交生成任务，也没有生成音频。",
    "Draft checked. No generation job submitted and no audio generated.",
    "Brouillon vérifié. Aucune tâche soumise ni audio généré.",
    "Borrador revisado. No se envió tarea ni se generó audio."
  ],
  [
    "创作草稿已保存在此浏览器。",
    "Creation draft saved in this browser.",
    "Brouillon enregistré dans ce navigateur.",
    "Borrador guardado en este navegador."
  ],
  [
    "已导出创作草稿，没有提交生成任务。",
    "Draft exported. No generation job submitted.",
    "Brouillon exporté. Aucune tâche soumise.",
    "Borrador exportado. No se envió ninguna tarea."
  ],
  [
    "草稿保存失败，请导出备份。",
    "Draft could not be saved. Export a backup.",
    "Enregistrement impossible. Exportez une copie.",
    "No se pudo guardar. Exporta una copia."
  ],
  [
    "已填入 V2 示例，可修改后检查；尚未生成歌曲。",
    "V2 example loaded. Edit and check; no song generated.",
    "Exemple V2 chargé. Modifiez et vérifiez ; aucune chanson générée.",
    "Ejemplo V2 cargado. Edítalo y revísalo; no se generó canción."
  ],
  [
    "已恢复此浏览器中的创作草稿。",
    "Restored the creation draft from this browser.",
    "Brouillon de ce navigateur restauré.",
    "Borrador de este navegador restaurado."
  ],
  [
    "旧草稿无法读取，请重新填写或使用导出的备份。",
    "Saved draft could not be read. Start again or use your exported backup.",
    "Brouillon illisible. Recommencez ou utilisez votre copie.",
    "No se pudo leer el borrador. Empieza de nuevo o usa tu copia."
  ],
  [
    "请先描述你想创作的歌曲。",
    "Describe the song you want to create first.",
    "Décrivez d’abord la chanson souhaitée.",
    "Primero describe la canción que quieres crear."
  ],
  [
    "创作内容超出长度限制。",
    "Draft exceeds the length limit.",
    "Le brouillon dépasse la longueur autorisée.",
    "El borrador supera el límite de longitud."
  ],
  [
    "创作内容无效，请重新填写。",
    "Invalid draft. Please fill it in again.",
    "Brouillon invalide. Remplissez-le à nouveau.",
    "Borrador no válido. Vuelve a completarlo."
  ],
  [
    "请选择有效的风格、人声和歌曲语言。",
    "Choose a valid style, voice and song language.",
    "Choisissez un style, une voix et une langue valides.",
    "Elige un estilo, voz e idioma válidos."
  ],
  [
    "免费任务联调 · 不生成歌曲",
    "Free task test · No song generation",
    "Test gratuit · Aucune chanson générée",
    "Prueba gratuita · No genera canciones"
  ],
  [
    "提交后创作内容会发送到本人的私人任务记录；只检查参数，不调用收费模型。",
    "Submitting sends your draft to your private task record. Only parameters are checked; no paid model is called.",
    "Votre brouillon est envoyé à votre tâche privée pour vérifier les paramètres, sans modèle payant.",
    "El borrador se envía a tu tarea privada para revisar los parámetros, sin modelos de pago."
  ],
  [
    "提交免费联调任务",
    "Submit a free test task",
    "Soumettre un test gratuit",
    "Enviar tarea de prueba gratis"
  ],
  [
    "刷新或恢复任务",
    "Refresh or restore task",
    "Actualiser ou restaurer",
    "Actualizar o restaurar tarea"
  ],
  [
    "登录后可提交或恢复本人的免费任务。",
    "Sign in to submit or restore your free tasks.",
    "Connectez-vous pour soumettre ou restaurer vos tests.",
    "Inicia sesión para enviar o restaurar tus tareas."
  ],
  [
    "任务 ID：",
    "Task ID:",
    "ID de tâche :",
    "ID de tarea:"
  ],
  [
    "免费任务已排队，尚未生成歌曲。",
    "Free task queued. No song generated.",
    "Test en attente. Aucune chanson générée.",
    "Tarea en cola. No se generó canción."
  ],
  [
    "正在执行免费参数检查，未调用音乐模型。",
    "Checking parameters for free. No music model called.",
    "Vérification gratuite des paramètres, sans modèle musical.",
    "Revisando parámetros gratis, sin modelo musical."
  ],
  [
    "免费任务验证完成，没有生成音频，也没有扣费。",
    "Free task validated. No audio generated and no charge.",
    "Test validé. Aucun audio généré ni frais.",
    "Tarea validada. Sin audio generado ni cobros."
  ],
  [
    "免费任务检查失败，请修改创作内容后重试。",
    "Free validation failed. Edit your draft and try again.",
    "Échec du test. Modifiez le brouillon et réessayez.",
    "La validación falló. Edita el borrador y reintenta."
  ],
  [
    "任务中断，需要人工核查；不会自动重新执行。",
    "Task interrupted. Manual review required; no automatic retry.",
    "Tâche interrompue. Vérification manuelle, sans nouvel essai automatique.",
    "Tarea interrumpida. Revisión manual, sin reintentos automáticos."
  ],
  [
    "任务状态无法识别，请手动刷新。",
    "Unknown task status. Refresh manually.",
    "État inconnu. Actualisez manuellement.",
    "Estado desconocido. Actualiza manualmente."
  ],
  [
    "免费任务服务尚待配置，请联系管理员。",
    "Free task service needs configuration. Contact the administrator.",
    "Le service de test doit être configuré. Contactez un administrateur.",
    "Falta configurar el servicio de prueba. Contacta al administrador."
  ],
  [
    "任务服务暂不可用，请稍后手动重试。",
    "Task service unavailable. Try again manually later.",
    "Service indisponible. Réessayez manuellement plus tard.",
    "Servicio no disponible. Reintenta manualmente más tarde."
  ],
  [
    "正在提交免费联调任务，不会生成音频或扣费。",
    "Submitting a free test task. No audio generation or charge.",
    "Envoi du test gratuit, sans audio ni frais.",
    "Enviando tarea gratis, sin generar audio ni cobrar."
  ],
  [
    "尚无可恢复的任务，请先提交免费任务。",
    "No task to restore. Submit a free task first.",
    "Aucune tâche à restaurer. Soumettez un test gratuit.",
    "No hay tarea para restaurar. Envía una tarea gratuita."
  ],
  [
    "任务服务响应异常，请手动刷新。",
    "Unexpected task response. Refresh manually.",
    "Réponse inattendue. Actualisez manuellement.",
    "Respuesta inesperada. Actualiza manualmente."
  ],
  [
    "收费生成保持关闭。",
    "Paid generation remains disabled.",
    "La génération payante reste désactivée.",
    "La generación de pago sigue desactivada."
  ],
  [
    "同一任务的内容发生冲突，请修改后重新提交。",
    "Task content conflicts. Edit and resubmit.",
    "Contenu de tâche en conflit. Modifiez et renvoyez.",
    "Conflicto en el contenido. Edita y vuelve a enviar."
  ],
  [
    "创作内容无效，请重新检查。",
    "Invalid draft. Please check it again.",
    "Brouillon invalide. Vérifiez-le.",
    "Borrador no válido. Revísalo de nuevo."
  ],
  [
    "任务不存在或无权访问。",
    "Task not found or access denied.",
    "Tâche introuvable ou accès refusé.",
    "Tarea inexistente o acceso denegado."
  ],
  [
    "任务请求未确认，请稍后手动重试；不会自动提交新任务。",
    "Task request unconfirmed. Retry manually later; no automatic new submission.",
    "Requête non confirmée. Réessayez manuellement ; aucun nouvel envoi automatique.",
    "Solicitud sin confirmar. Reintenta manualmente; no se enviará otra automáticamente."
  ],
  [
    "已登录，但无法连接歌曲服务，请稍后点击刷新。",
    "Signed in, but the song service is unreachable. Refresh later.",
    "Connecté, mais le service musical est inaccessible. Actualisez plus tard.",
    "Sesión iniciada, pero el servicio musical no responde. Actualiza más tarde."
  ],
  [
    "已达到 24 小时内 20 个免费任务上限，请稍后再试。",
    "Limit of 20 free tasks per 24 hours reached. Try later.",
    "Limite de 20 tests gratuits en 24 heures atteinte. Réessayez plus tard.",
    "Límite de 20 tareas gratis en 24 horas alcanzado. Reintenta más tarde."
  ],
  [
    "我的云端歌曲库",
    "My cloud library",
    "Ma bibliothèque cloud",
    "Mi biblioteca en la nube"
  ],
  [
    "用自己的邮箱登录；新用户可以创建账号。",
    "Sign in with your own email, or create an account.",
    "Connectez-vous avec votre e-mail ou créez un compte.",
    "Inicia sesión con tu correo o crea una cuenta."
  ],
  [
    "邮箱",
    "Email",
    "E-mail",
    "Correo electrónico"
  ],
  [
    "登录并打开歌曲库",
    "Sign in and open my library",
    "Se connecter et ouvrir ma bibliothèque",
    "Iniciar sesión y abrir mi biblioteca"
  ],
  [
    "邮箱登录",
    "Email sign-in",
    "Connexion par e-mail",
    "Acceso por correo"
  ],
  [
    "创建账号",
    "Create account",
    "Créer un compte",
    "Crear cuenta"
  ],
  [
    "创建我的账号",
    "Create my account",
    "Créer mon compte",
    "Crear mi cuenta"
  ],
  [
    "再次输入密码",
    "Confirm password",
    "Confirmer le mot de passe",
    "Confirmar contraseña"
  ],
  [
    "使用你自己的邮箱注册。按邮件提示完成验证后，回到此页面登录。",
    "Register with your own email. Follow the verification email, then return here to sign in.",
    "Inscrivez-vous avec votre e-mail. Validez le message reçu, puis revenez vous connecter.",
    "Regístrate con tu correo. Verifica el mensaje y vuelve aquí para iniciar sesión."
  ],
  [
    "忘记密码？发送重置邮件",
    "Forgot password? Send reset email",
    "Mot de passe oublié ? Envoyer un e-mail",
    "¿Olvidaste la contraseña? Enviar correo"
  ],
  [
    "填写上方邮箱后可申请重置。邮件链接会打开现有账号页，完成后请返回音乐工作室登录。",
    "Enter your email above to request a reset. The email opens the existing account page; return to the studio to sign in after resetting.",
    "Saisissez votre e-mail pour réinitialiser le mot de passe. Le lien ouvre la page de compte ; revenez ensuite au studio.",
    "Introduce tu correo para restablecer la contraseña. El enlace abre la página de cuenta; vuelve al estudio al terminar."
  ],
  [
    "打开账号管理页",
    "Open account settings",
    "Ouvrir la page de compte",
    "Abrir ajustes de cuenta"
  ],
  [
    "请先填写有效的邮箱地址。",
    "Enter a valid email address first.",
    "Saisissez une adresse e-mail valide.",
    "Primero introduce un correo válido."
  ],
  [
    "两次输入的密码不一致。",
    "The passwords do not match.",
    "Les mots de passe ne correspondent pas.",
    "Las contraseñas no coinciden."
  ],
  [
    "如果该邮箱已注册，你会收到重置邮件。完成后请回到工作室登录。",
    "If this email is registered, you will receive reset instructions. Return to the studio to sign in afterward.",
    "Si cet e-mail est inscrit, vous recevrez les instructions. Revenez ensuite vous connecter au studio.",
    "Si el correo está registrado, recibirás instrucciones. Vuelve al estudio para iniciar sesión después."
  ],
  [
    "注册申请已提交。请按邮件提示验证邮箱；如已有账号，请直接登录。",
    "Registration requested. Follow the email verification instructions; if you already have an account, sign in.",
    "Inscription demandée. Suivez la vérification par e-mail ; si vous avez un compte, connectez-vous.",
    "Registro solicitado. Sigue la verificación por correo; si ya tienes cuenta, inicia sesión."
  ],
  [
    "账号已创建，请使用邮箱和密码登录。",
    "Account created. Sign in with your email and password.",
    "Compte créé. Connectez-vous avec votre e-mail et mot de passe.",
    "Cuenta creada. Accede con tu correo y contraseña."
  ],
  [
    "目前暂未开放新用户注册，请稍后再试。",
    "New registrations are currently closed. Try later.",
    "Les inscriptions sont fermées. Réessayez plus tard.",
    "Los registros están cerrados. Reintenta más tarde."
  ],
  [
    "邮件服务暂未开放公众投递，请联系管理员。",
    "Public email delivery is not available yet. Contact the administrator.",
    "L’envoi public d’e-mails est indisponible. Contactez un administrateur.",
    "El envío público de correo no está disponible. Contacta al administrador."
  ],
  [
    "邮件发送过于频繁，请稍后再试。",
    "Too many email requests. Try later.",
    "Trop de demandes d’e-mail. Réessayez plus tard.",
    "Demasiadas solicitudes de correo. Reintenta más tarde."
  ],
  [
    "请求过于频繁，请稍后再试。",
    "Too many requests. Try later.",
    "Trop de demandes. Réessayez plus tard.",
    "Demasiadas solicitudes. Reintenta más tarde."
  ],
  [
    "请填写有效的邮箱地址。",
    "Enter a valid email address.",
    "Saisissez une adresse e-mail valide.",
    "Introduce un correo válido."
  ],
  [
    "密码不符合要求，请至少使用 8 个字符并增强强度。",
    "Use at least 8 characters and a stronger password.",
    "Utilisez au moins 8 caractères et un mot de passe plus fort.",
    "Usa al menos 8 caracteres y una contraseña más segura."
  ],
  [
    "需要完成验证码验证，请前往账号页或联系管理员。",
    "CAPTCHA verification is required. Open the account page or contact the administrator.",
    "Une vérification CAPTCHA est requise. Ouvrez la page de compte ou contactez un administrateur.",
    "Se requiere CAPTCHA. Abre la página de cuenta o contacta al administrador."
  ],
  [
    "申请未完成，请稍后重试或前往账号页。",
    "Request not completed. Try later or open the account page.",
    "Demande non terminée. Réessayez ou ouvrez la page de compte.",
    "Solicitud incompleta. Reintenta o abre la página de cuenta."
  ],
  [
    "无法连接账号服务，请检查网络后再试。",
    "Cannot reach account services. Check your connection.",
    "Service de compte inaccessible. Vérifiez la connexion.",
    "No se puede conectar. Revisa tu conexión."
  ],
  [
    "邮箱或密码不正确。可以申请重置密码。",
    "Incorrect email or password. You can request a password reset.",
    "E-mail ou mot de passe incorrect. Demandez une réinitialisation.",
    "Correo o contraseña incorrectos. Puedes solicitar un restablecimiento."
  ],
  [
    "请先完成邮箱验证，再登录。",
    "Verify your email before signing in.",
    "Vérifiez votre e-mail avant de vous connecter.",
    "Verifica tu correo antes de iniciar sesión."
  ],
  [
    "登录未成功，请检查账号状态或申请重置密码。",
    "Sign-in failed. Check your account or reset your password.",
    "Connexion impossible. Vérifiez votre compte ou réinitialisez le mot de passe.",
    "No se pudo acceder. Revisa tu cuenta o restablece la contraseña."
  ],
  [
    "请先使用自己的邮箱创建账号，再登录。",
    "Create an account with your own email, then sign in.",
    "Créez un compte avec votre e-mail, puis connectez-vous.",
    "Crea una cuenta con tu correo y luego inicia sesión."
  ],
  [
    "正在创建账号…",
    "Creating your account…",
    "Création du compte…",
    "Creando tu cuenta…"
  ],
  [
    "登录／注册",
    "Sign in / Sign up",
    "Connexion / Inscription",
    "Acceder / Registrarse"
  ],
  [
    "我的账号",
    "My account",
    "Mon compte",
    "Mi cuenta"
  ],
  [
    "请输入密码。",
    "Enter your password.",
    "Saisissez votre mot de passe.",
    "Introduce tu contraseña."
  ],
  [
    "注册密码至少需要 8 个字符。",
    "Use at least 8 characters for your new password.",
    "Utilisez au moins 8 caractères pour le nouveau mot de passe.",
    "Usa al menos 8 caracteres para la nueva contraseña."
  ],
  [
    "账号功能正在加载，请稍候…",
    "Loading account controls. Please wait…",
    "Chargement du compte. Veuillez patienter…",
    "Cargando controles de cuenta. Espera…"
  ],
  [
    "查看错误代码（便于反馈）",
    "Show error code for support",
    "Voir le code pour assistance",
    "Ver código para soporte"
  ],
  [
    "正在发送申请…",
    "Sending your request…",
    "Envoi de la demande…",
    "Enviando solicitud…"
  ],
  [
    "页面已切换，请求结果尚未确认。请先检查邮箱，再手动登录；不会自动重发。",
    "Page changed before the result was confirmed. Check your email, then sign in manually. Nothing is resent automatically.",
    "Page quittée avant confirmation. Vérifiez vos e-mails, puis connectez-vous. Aucun renvoi automatique.",
    "La página cambió antes de confirmar el resultado. Revisa tu correo y accede manualmente. No se reenvía automáticamente."
  ],
  [
    "账号请求超时，结果尚未确认。请检查邮箱后再手动登录，勿连续重复注册。",
    "Account request timed out; the result is unconfirmed. Check your email, then sign in manually. Avoid repeated registration requests.",
    "Demande expirée, résultat non confirmé. Vérifiez vos e-mails puis connectez-vous manuellement. Évitez les inscriptions répétées.",
    "La solicitud agotó el tiempo; el resultado no está confirmado. Revisa tu correo y accede manualmente. Evita registros repetidos."
  ]
];
 const dictionary=new Map();for(const row of rows)for(const text of row)dictionary.set(text,row);
 const saved=new WeakMap(),placeholders=new WeakMap();
 const language=()=>window.RUNLULanguage?.get()||'en';
 const choose=row=>row[languages.indexOf(language())]||row[1];
 function text(source){
  if(dictionary.has(source))return choose(dictionary.get(source));
  const prefixes=[['下载失败：',['下载失败：','Download failed: ','Échec du téléchargement : ','Error de descarga: ']],['载入失败：',['载入失败：','Loading failed: ','Échec du chargement : ','Error al cargar: ']],['已登录：',['已登录：','Signed in: ','Connecté : ','Sesión iniciada: ']]];
  for(const [prefix,labels] of prefixes)if(source.startsWith(prefix))return choose(labels)+text(source.slice(prefix.length));
  if(/^.+ · \d+ 秒 · [a-z_]+$/.test(source))return source.replace(/(\d+) 秒/,(_,n)=>n+choose([' 秒',' seconds',' secondes',' segundos']));
  if(source.startsWith('Song ID: '))return source.replace('本机已保存',choose(['本机已保存','Saved locally','Enregistré localement','Guardado localmente']));
  if(/^.+ · V2 · English · 男中低音 \/ 女中音对唱$/.test(source))return source.replace('男中低音 / 女中音对唱',choose(['男中低音 / 女中音对唱','Baritone / alto duet','Duo baryton / alto','Dúo barítono / contralto']));
  if(/^Selected: Demo [AB]/.test(source))return source.replace('Selected: Demo ',choose(['已选：样音 ','Selected: Demo ','Sélection : Démo ','Selección: Demo ']));
  if(/^Import Demo [AB] first$/.test(source))return choose(['请先导入样音 ','Import Demo ','Importez la démo ','Importa Demo '])+source.match(/[AB]/)[0]+choose(['',' first',' d’abord',' primero']);
  if(/^Tap play on Demo [AB]$/.test(source))return choose(['请点击播放样音 ','Tap play on Demo ','Lancez la démo ','Pulsa reproducir en Demo '])+source.match(/[AB]/)[0];
  return source;
 }
 function render(){
  document.querySelectorAll('[placeholder]').forEach(element=>{if(!placeholders.has(element))placeholders.set(element,element.placeholder);element.placeholder=text(placeholders.get(element));});
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  for(let node=walk.nextNode();node;node=walk.nextNode()){
   if(node.parentElement?.closest('script,style,textarea,input,select,pre,audio,video,[data-music-authored]'))continue;
   let record=saved.get(node);
   if(!record||node.data!==record.output){record={source:node.data,output:node.data};saved.set(node,record);}
   const match=record.source.match(/^(\s*)([\s\S]*?)(\s*)$/),output=match[1]+text(match[2])+match[3];
   record.output=output;if(node.data!==output)node.data=output;
  }
 }
 let queued=false;
 const queue=()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;render();});};
 window.addEventListener('runlu:languagechange',queue);
 new MutationObserver(queue).observe(document.body,{subtree:true,childList:true,characterData:true});
 render();
})();
