// Five-language V3-only presentation. Never change the shared site's four-language contract.
export const languages=Object.freeze(['en','zh','zh-Hant','fr','es']);
export const preferenceKey='runlu_music_v3_traditional';
const rows={
 embeddedIdle:["Choose an MP3 to check for embedded lyrics", "选择 MP3 后检查内嵌歌词", "選擇 MP3 後檢查內嵌歌詞", "Choisissez un MP3 pour vérifier les paroles intégrées", "Elige un MP3 para buscar letra incluida"],
 embeddedChecking:["Checking the MP3 for embedded lyrics…", "正在检查 MP3 内嵌歌词…", "正在檢查 MP3 內嵌歌詞…", "Recherche de paroles intégrées…", "Buscando letra incluida…"],
 embeddedNone:["No embedded lyrics. Singing recognition is not installed.", "文件未含内嵌歌词；尚未安装歌声识别引擎。", "檔案未含內嵌歌詞；尚未安裝歌聲辨識引擎。", "Aucune parole intégrée ; reconnaissance du chant non installée.", "Sin letra incluida; reconocimiento del canto no instalado."],
 embeddedPlain:["Embedded text found · generate an estimated draft or mark lines by ear", "找到内嵌文字歌词 · 可生成预估初稿或试听逐句标记", "找到內嵌文字歌詞 · 可產生預估初稿或試聽逐句標記", "Texte intégré trouvé · estimez ou marquez les phrases à l’écoute", "Letra incluida encontrada · estima o marca al escuchar"],
 embeddedTimed:["Embedded timing found · supplied timestamps, not voice recognition", "找到内嵌时间轴 · 使用文件时间点，非歌声识别", "找到內嵌時間軸 · 使用檔案時間點，非歌聲辨識", "Repères intégrés trouvés · pas de reconnaissance du chant", "Tiempos incluidos encontrados · no es reconocimiento del canto"],
 embeddedUnsupported:["This embedded lyric format is not supported", "暂不支持此内嵌歌词格式", "暫不支援此內嵌歌詞格式", "Format intégré non pris en charge", "Formato incluido no compatible"],
 embeddedInvalid:["Embedded metadata could not be read; audio remains unchanged", "无法读取内嵌元数据；音频不变", "無法讀取內嵌中繼資料；音訊不變", "Métadonnées illisibles ; audio inchangé", "Metadatos ilegibles; audio sin cambios"],
 embeddedConfirm:["Replace the current lyric draft with embedded lyrics? Saved lyrics are unchanged until you save.", "用内嵌歌词替换当前初稿？已保存歌词在主动保存前不变。", "用內嵌歌詞替換目前初稿？已儲存歌詞在主動儲存前不變。", "Remplacer le brouillon par les paroles intégrées ? La sauvegarde reste inchangée.", "¿Sustituir el borrador por la letra incluida? La copia guardada no cambia."],

 quickNoLyrics:["No lyrics yet · tap to create or import", "暂无歌词 · 点击制作或导入", "暫無歌詞 · 點擊製作或匯入", "Pas de paroles · créer ou importer", "Sin letra · crear o importar"],
 quickExact:["Supplied word timing available", "已载入文件逐字时间点", "已載入檔案逐字時間點", "Repères de mots disponibles", "Tiempos de palabras disponibles"],
 quickEstimate:["Lyrics ready · some or all word timings are estimated", "歌词已就绪 · 部分或全部逐字时间为预估", "歌詞已就緒 · 部分或全部逐字時間為預估", "Paroles prêtes · repères de mots en partie ou totalement estimés", "Letra lista · tiempos de palabras estimados total o parcialmente"],
 draftCreated:["Estimated draft · listen and adjust before saving", "预估初稿已生成 · 请试听校准后保存", "預估初稿已產生 · 請試聽校準後儲存", "Ébauche estimée · vérifiez à l’écoute avant de sauvegarder", "Borrador estimado · escucha y ajusta antes de guardar"],
 draftError:["Select a song, paste plain lyrics and check the vocal range", "请选择歌曲、粘贴纯文本歌词并检查演唱范围", "請選擇歌曲、貼上純文字歌詞並檢查演唱範圍", "Choisissez un titre, collez le texte et vérifiez les bornes", "Elige una canción, pega texto y revisa el intervalo"],
 draftConfirm:["Replace the current lyric timeline with an estimated draft? Saved lyrics remain until you explicitly save.", "用预估初稿替换当前时间轴？已收藏歌词在主动保存前不会改变。", "用預估初稿替換目前時間軸？已收藏歌詞在主動储存前不會改變。", "Remplacer les repères actuels par une ébauche ? Les paroles enregistrées restent inchangées sans sauvegarde.", "¿Sustituir los tiempos actuales por un borrador? La letra guardada no cambia hasta guardar."],
 draftExported:["SRT generated · check your downloads", "SRT 已生成 · 请检查下载", "SRT 已產生 · 請檢查下載", "SRT généré · vérifiez les téléchargements", "SRT generado · revisa las descargas"],
 draftExportError:["Could not export current lyrics", "无法导出当前歌词", "無法匯出目前歌詞", "Impossible d’exporter les paroles", "No se pudo exportar la letra"],

 play:['Play','播放','播放','Lire','Reproducir'],
 pause:['Pause','暂停','暫停','Pause','Pausa'],
 previous:['Previous song','上一曲','上一曲','Titre précédent','Canción anterior'],
 next:['Next song','下一曲','下一曲','Titre suivant','Canción siguiente'],
 seek:['Playback position','播放进度','播放進度','Position de lecture','Posición de reproducción'],
 order:['Play in order','顺序播放','順序播放','Dans l’ordre','En orden'],
 loopAll:['Repeat all','列表循环','清單循環','Répéter tout','Repetir todo'],
 loopOne:['Repeat song','单曲循环','單曲循環','Répéter le titre','Repetir canción'],
 shuffle:['Shuffle','随机播放','隨機播放','Aléatoire','Aleatorio'],
 immersive:['Immersive','沉浸','沉浸','Immersion','Inmersión'],
 exitImmersive:['Exit immersive','退出沉浸','退出沉浸','Quitter l’immersion','Salir de inmersión'],
 noTrack:['Choose a song','选择一首歌曲','選擇一首歌曲','Choisir un titre','Elige una canción'],
 temporaryTrack:['Temporary','临时','暫時','Temporaire','Temporal'],
 libraryMixed:['{n} saved · {temp} temporary; temporary songs disappear when you close this page. Open in Safari to try local saving.','已保存 {n} 首 · 临时 {temp} 首；关闭页面后临时歌曲会消失。请用 Safari 打开尝试本地保存。','已儲存 {n} 首 · 暫時 {temp} 首；關閉頁面後暫時歌曲會消失。請用 Safari 開啟嘗試本機儲存。','{n} enregistrés · {temp} temporaires, perdus à la fermeture. Essayez Safari.','{n} guardadas · {temp} temporales, se pierden al cerrar. Prueba Safari.'],
 batchMixed:['Saved {saved} · temporary {temp} · skipped {skipped} · failed {failed}','已保存 {saved} 首 · 临时 {temp} 首 · 跳过 {skipped} 首 · 失败 {failed} 首','已儲存 {saved} 首 · 暫時 {temp} 首 · 略過 {skipped} 首 · 失敗 {failed} 首','{saved} enregistrés · {temp} temporaires · {skipped} ignorés · {failed} échecs','{saved} guardadas · {temp} temporales · {skipped} omitidas · {failed} fallidas'],
 batchProgress:['Importing {done}/{total} · processed {saved}','导入中 {done}/{total} · 已处理 {saved} 首','匯入中 {done}/{total} · 已處理 {saved} 首','Importation {done}/{total} · {saved} traité(s)','Importando {done}/{total} · {saved} procesada(s)'],
 batchReport:['Saved {saved} · skipped {skipped} · failed {failed}','已保存 {saved} 首 · 跳过 {skipped} 首 · 失败 {failed} 首','已儲存 {saved} 首 · 略過 {skipped} 首 · 失敗 {failed} 首','{saved} enregistré(s) · {skipped} ignoré(s) · {failed} échec(s)','{saved} guardada(s) · {skipped} omitida(s) · {failed} fallida(s)'],
 libraryLoading:['Opening local library…','正在打开本地曲库…','正在開啟本機曲庫…','Ouverture de la bibliothèque…','Abriendo la biblioteca…'],
 libraryCount:['{n} saved songs','已保存 {n} 首歌曲','已儲存 {n} 首歌曲','{n} titres enregistrés','{n} canciones guardadas'],
 libraryFailed:['Local saving unavailable; playback still works','本地保存不可用，仍可播放','本機儲存不可用，仍可播放','Enregistrement local indisponible ; lecture possible','Guardado local no disponible; puedes reproducir'],
 librarySaving:['Saving locally…','正在本地保存…','正在本機儲存…','Enregistrement local…','Guardando localmente…'],
 libraryRemove:['Remove this song from this browser? Your original file is unaffected.','从本浏览器移除此歌曲？原始文件不受影响。','從本瀏覽器移除此歌曲？原始檔案不受影響。','Retirer ce titre du navigateur ? Le fichier original reste intact.','¿Quitar esta canción del navegador? El archivo original no cambia.'],
 libraryChoose:['Choose a saved song','选择已保存的歌曲','選擇已儲存的歌曲','Choisir un titre enregistré','Elige una canción guardada'],
 ambient:['Ambient visuals','环境动画','環境動畫','Animation ambiante','Animación ambiental'],
 mp3:['Select MP3 up to 50 MiB','请选择不超过 50 MiB 的 MP3','請選擇不超過 50 MiB 的 MP3','Sélectionnez un MP3 de 50 Mio maximum','Selecciona un MP3 de hasta 50 MiB'],
 spectrum:['Live spectrum enabled','真实频谱已开启','真實頻譜已開啟','Spectre réel activé','Espectro real activado'],
 ready:['{n} lines ready','已准备 {n} 句歌词','已準備 {n} 句歌詞','{n} lignes prêtes','{n} líneas listas'],
 marked:['Marked {n} / {total}','已标记 {n} / {total}','已標記 {n} / {total}','Repères : {n} / {total}','Marcas: {n} / {total}'],
 archiveNone:['No saved lyrics for this song','此歌曲暂无已保存歌词','此歌曲暫無已儲存歌詞','Aucune parole enregistrée','No hay letras guardadas'],
 archiveDraft:['Current lyric settings not saved','当前歌词设置尚未保存','目前歌詞設定尚未儲存','Réglages non enregistrés','Ajustes sin guardar'],
 archiveSaved:['Lyrics and offset saved on this device','歌词与偏移已保存在本机','歌詞與偏移已儲存於本機','Paroles et décalage enregistrés sur cet appareil','Letras y desfase guardados en este dispositivo'],
 archiveSession:['Lyrics saved for this session only; previous local copy may remain','歌词仅临时保存；原有本地副本可能仍保留','歌詞僅暫時儲存；原有本機副本可能仍保留','Paroles temporaires ; une ancienne copie peut subsister','Letras temporales; puede quedar una copia anterior'],
 archiveRestored:['Saved lyrics and offset restored','已恢复收藏歌词和偏移','已恢復收藏歌詞和偏移','Paroles et décalage restaurés','Letras y desfase restaurados'],
 archiveRestoredSession:['Session lyrics and offset restored','已恢复本次会话歌词和偏移','已恢復本次工作階段歌詞和偏移','Paroles et décalage de session restaurés','Letras y desfase de sesión restaurados'],
 archiveMismatch:['Song duration differs; saved lyrics not applied','歌曲时长不同，未应用收藏歌词','歌曲時長不同，未套用收藏歌詞','Durée différente ; paroles non appliquées','Duración diferente; letras no aplicadas'],
 archiveFailed:['Could not save lyrics; current playback unchanged','歌词保存失败，当前播放不变','歌詞儲存失敗，目前播放不變','Échec de sauvegarde ; lecture inchangée','No se pudieron guardar; reproducción sin cambios'],
 archiveConfirm:['Clear this song’s saved lyrics and current timeline?','清除此歌曲的收藏歌词和当前时间轴？','清除此歌曲的收藏歌詞及目前時間軸？','Effacer les paroles et repères du titre ?','¿Borrar las letras y tiempos de esta canción?'],
 archiveCleared:['Lyrics cleared; audio and film unchanged','歌词已清除，音频和影片不变','歌詞已清除，音訊和影片不變','Paroles effacées ; audio et film inchangés','Letras borradas; audio y película sin cambios'],
 archiveClearSession:['Cleared in this session; previous local copy may remain','本次会话已清除，原有本地副本可能仍保留','本次工作階段已清除，原有本機副本可能仍保留','Effacé pour cette session ; ancienne copie possible','Borrado en esta sesión; puede quedar una copia anterior'],
 timedExact:['Timed lyrics loaded: {n} lines with supplied word timings','已载入 {n} 句歌词，使用文件逐字时间点','已載入 {n} 句歌詞，使用檔案逐字時間點','{n} lignes avec repères de mots fournis','{n} líneas con tiempos de palabras incluidos'],
 timedMixed:['Timed lyrics loaded: {n} lines · {exact} with supplied word timings','已载入 {n} 句歌词 · {exact} 句含逐字时间点','已載入 {n} 句歌詞 · {exact} 句含逐字時間點','{n} lignes ; {exact} avec repères de mots','{n} líneas; {exact} con tiempos de palabras'],
 timedEstimated:['Timed lyrics loaded: {n} lines · estimated word sweep','已载入 {n} 句歌词 · 预估逐字扫色','已載入 {n} 句歌詞 · 預估逐字掃色','{n} lignes ; balayage des mots estimé','{n} líneas; barrido estimado'],
 timedInvalid:['Could not load timed lyrics. Select the song and check LRC/SRT timestamps.','时间轴歌词载入失败。请先选择歌曲并检查 LRC/SRT 时间点。','時間軸歌詞載入失敗。請先選擇歌曲並檢查 LRC/SRT 時間點。','Impossible de charger les paroles. Choisissez le titre et vérifiez les repères.','No se pudieron cargar las letras. Elige la canción y revisa los tiempos.'],
 complete:['Estimated timeline ready','预估时间轴已生成','預估時間軸已產生','Chronologie estimée prête','Cronología estimada lista'],
 allMarked:['All lines marked','所有歌词已标记','所有歌詞已標記','Toutes les lignes sont repérées','Todas las líneas están marcadas'],
 invalidLyrics:['Invalid lyrics','歌词无效','歌詞無效','Paroles non valides','Letra no válida'],
 longLyrics:['Too many or long lines','歌词行数过多或单行过长','歌詞行數過多或單行過長','Trop de lignes ou lignes trop longues','Demasiadas líneas o líneas demasiado largas'],
 invalidMark:['Invalid mark; load audio and choose a valid time','标记无效，请载入音频并选择有效时间','標記無效，請載入音訊並選擇有效時間','Repère invalide : chargez un audio et choisissez un instant valide','Marca no válida: carga un audio y elige un tiempo válido'],
 increasing:['Marks must increase','标记时间必须递增','標記時間必須遞增','Les repères doivent être croissants','Las marcas deben ser crecientes'],
 finishMarks:['Complete all marks first','请先完成所有歌词标记','請先完成所有歌詞標記','Terminez tous les repères','Completa primero todas las marcas'],
 timing:['Invalid line timing','歌词时间无效','歌詞時間無效','Synchronisation non valide','Sincronización no válida'],
 analysis:['Audio analysis unavailable','音频分析不可用','音訊分析無法使用','Analyse audio indisponible','Análisis de audio no disponible'],
 localAudio:['Load local audio first','请先载入本地音频','請先載入本機音訊','Chargez d’abord un audio local','Carga primero un audio local'],
 audioContext:['Audio context not running','音频分析尚未运行','音訊分析尚未執行','Le contexte audio est inactif','El contexto de audio no está activo'],
 spectrumFail:['Could not enable live spectrum','无法开启真实频谱','無法開啟真實頻譜','Impossible d’activer le spectre réel','No se pudo activar el espectro real'],
 mp4:['Select an MP4 or MOV up to 512 MiB','请选择不超过 512 MiB 的 MP4 或 MOV','請選擇不超過 512 MiB 的 MP4 或 MOV','Sélectionnez un MP4 ou MOV de 512 Mio maximum','Selecciona un MP4 o MOV de hasta 512 MiB'],
 movieCollection:['{n} saved · {size} MiB / 1024 MiB','已收藏 {n} 部 · {size} MiB / 1024 MiB','已收藏 {n} 部 · {size} MiB / 1024 MiB','{n} enregistré(s) · {size} Mio / 1024 Mio','{n} guardadas · {size} MiB / 1024 MiB'],
 movieStorageUnavailable:['Movie saving unavailable; session playback still works','电影本地收藏不可用，仍可临时播放','電影本機收藏不可用，仍可暫時播放','Enregistrement indisponible ; lecture temporaire possible','Guardado no disponible; lectura temporal posible'],
 movieSaving:['Saving movie… Keep this page open.','正在收藏电影…请保持页面打开。','正在收藏電影…請保持頁面開啟。','Enregistrement… gardez cette page ouverte.','Guardando… mantén esta página abierta.'],
 movieSaved:['Movie saved locally','电影已收藏到本地','電影已收藏至本機','Film enregistré localement','Película guardada localmente'],
 movieSaveFailed:['Could not save; movie remains temporary','收藏失败；电影仍可临时播放','收藏失敗；電影仍可暫時播放','Échec ; le film reste temporaire','Error de guardado; la película sigue temporal'],
 movieLimit:['Collection limit reached (1 GiB)','已达到电影收藏上限（1 GiB）','已達電影收藏上限（1 GiB）','Limite de collection atteinte (1 Gio)','Límite de colección alcanzado (1 GiB)'],
 movieSavedTag:['Saved','已收藏','已收藏','Enregistré','Guardada'],
 movieRestoreFailed:['Saved movie unavailable; import the original again','本地电影无法读取，请重新导入原文件','本機電影無法讀取，請重新匯入原檔','Film enregistré indisponible ; réimportez l’original','Película guardada no disponible; importa el original'],
 movieRemoveFailed:['Could not remove the local copy','无法移除本地副本','無法移除本機副本','Impossible de retirer la copie locale','No se pudo quitar la copia local'],
 movieRemoveSaved:['Remove this local movie copy? Your original is unaffected.','移除此本地电影副本？原始文件不受影响。','移除此本機電影副本？原始檔案不受影響。','Retirer cette copie locale ? L’original reste intact.','¿Quitar esta copia local? El original no cambia.'],
 backupIntro:['Export your links or import a backup and check the files.','导出关联，或导入备份并检查素材。','匯出關聯，或匯入備份並檢查素材。','Exportez les liens ou importez une sauvegarde.','Exporta los vínculos o importa una copia.'],
 backupInvalid:['Invalid backup; no links changed.','备份无效，未修改任何关联。','備份無效，未修改任何關聯。','Sauvegarde invalide ; aucun changement.','Copia inválida; sin cambios.'],
 backupExported:['Export prepared: {n} links · skipped {skipped}. Save the JSON or copy the text.','已生成 {n} 项关联，跳过 {skipped} 项。请保存 JSON 或复制文本。','已產生 {n} 項關聯，略過 {skipped} 項。請儲存 JSON 或複製文字。','Export : {n} liens, {skipped} ignorés. Enregistrez le JSON ou copiez le texte.','Exportación: {n} vínculos, {skipped} omitidos. Guarda el JSON o copia el texto.'],
 backupChecked:['Ready: {n} · missing {missing} · ambiguous {ambiguous} · existing {existing}','可恢复 {n} · 缺失 {missing} · 重复不明 {ambiguous} · 已绑定 {existing}','可恢復 {n} · 缺失 {missing} · 重複不明 {ambiguous} · 已綁定 {existing}','Prêts : {n} · absents {missing} · ambigus {ambiguous} · existants {existing}','Listos: {n} · faltan {missing} · ambiguos {ambiguous} · existentes {existing}'],
 backupRestored:['Restored {n} ({temporary} temporary) · missing {missing} · ambiguous {ambiguous} · existing {existing}','恢复 {n}（临时 {temporary}）· 缺失 {missing} · 重复不明 {ambiguous} · 已绑定 {existing}','恢復 {n}（暫時 {temporary}）· 缺失 {missing} · 重複不明 {ambiguous} · 已綁定 {existing}','Restaurés {n} ({temporary} temporaires) · absents {missing} · ambigus {ambiguous} · existants {existing}','Restaurados {n} ({temporary} temporales) · faltan {missing} · ambiguos {ambiguous} · existentes {existing}'],
 bindingChooseMovie:['Choose an available film','选择可用影片','選擇可用影片','Choisir un film disponible','Elige una película disponible'],
 bindingChoose:['Tap Bind current background or choose an available film','点击绑定当前背景，或选择可用影片','點擊綁定目前背景，或選擇可用影片','Associez le fond actuel ou choisissez un film','Vincula el fondo actual o elige una película'],
 bindingCurrent:['Linked film: {name}','专属影片：{name}','專屬影片：{name}','Film associé : {name}','Película vinculada: {name}'],
 bindingNone:['No linked film for this song','当前歌曲尚无专属影片','目前歌曲尚無專屬影片','Aucun film associé à ce titre','Esta canción no tiene película vinculada'],
 bindingMissing:['Linked film unavailable; select a saved film again','关联影片不可用，请重新选择收藏影片','關聯影片不可用，請重新選擇收藏影片','Film associé indisponible ; choisissez un film','Película vinculada no disponible; elige otra'],
 bindingLoading:['Loading linked film…','正在载入专属影片…','正在載入專屬影片…','Chargement du film associé…','Cargando película vinculada…'],
 bindingSaved:['Song–film link saved in this browser','音画关联已保存在本浏览器','音畫關聯已儲存於本瀏覽器','Association enregistrée dans ce navigateur','Vínculo guardado en este navegador'],
 bindingTemporary:['Linked for this session · closing the page clears temporary links','本次会话绑定成功 · 关闭页面后临时关联消失','本次工作階段綁定成功 · 關閉頁面後暫時關聯消失','Associé pour cette session · lien temporaire','Vinculado para esta sesión · vínculo temporal'],
 bindingSelectSong:['Import or select a song to bind a background','导入或选择歌曲后即可绑定背景','匯入或選擇歌曲後即可綁定背景','Importez ou sélectionnez un titre','Importa o selecciona una canción'],
 bindingRemovedTemporary:['Link removed for this session; storage update failed','本次会话已解绑；本地保存更新失败','本次工作階段已解除綁定；本機儲存更新失敗','Lien supprimé pour cette session ; échec du stockage','Vínculo eliminado para esta sesión; error de almacenamiento'],
 bindingRemoved:['Link removed; the saved film remains','关联已解除，收藏影片仍保留','關聯已解除，收藏影片仍保留','Association supprimée ; film conservé','Vínculo eliminado; película conservada'],
 backgroundIdle:['Choose a local film as the music background','选择本地影片作为歌曲背景','選擇本機影片作為歌曲背景','Choisissez un film local en fond musical','Elige un vídeo local como fondo musical'],
 backgroundLoading:['Loading cinematic background…','正在载入电影背景…','正在載入電影背景…','Chargement du fond…','Cargando fondo…'],
 backgroundReady:['Background ready · play music to animate','背景已就绪 · 播放歌曲后画面动起来','背景已就緒 · 播放歌曲後畫面動起來','Fond prêt · lancez la musique','Fondo listo · reproduce música'],
 backgroundWaiting:['Waiting for moving video frames…','正在等待动态视频画面…','正在等待動態影片畫面…','En attente des images vidéo…','Esperando imágenes en movimiento…'],
 backgroundBlocked:['Tap Play / resume to enable motion','请点击播放／恢复以启动动态画面','請點擊播放／恢復以啟動動態畫面','Touchez Lire / reprendre pour animer','Pulsa Reproducir / reanudar para animar'],
 backgroundActive:['Muted cinematic background · synced to music','静音电影背景 · 跟随歌曲','靜音電影背景 · 跟隨歌曲','Fond muet · synchronisé à la musique','Fondo silenciado · sincronizado con la música'],
 backgroundFailed:['Background unavailable; animated scene restored','背景播放不可用，已恢复动画场景','背景播放不可用，已恢復動畫場景','Fond indisponible ; scène animée restaurée','Fondo no disponible; escena animada restaurada'],
 movieList:['Choose a movie','选择电影','選擇電影','Choisir un film','Elige una película'],
 movieBatch:['Added {added} · skipped {skipped} · {total} in playlist','已导入 {added} 部 · 跳过 {skipped} 部 · 列表共 {total} 部','已匯入 {added} 部 · 略過 {skipped} 部 · 清單共 {total} 部','{added} ajouté(s) · {skipped} ignoré(s) · {total} dans la liste','{added} añadidas · {skipped} omitidas · {total} en la lista'],
 moviePrevious:['Previous movie','上一部电影','上一部電影','Film précédent','Película anterior'],
 movieNext:['Next movie','下一部电影','下一部電影','Film suivant','Película siguiente'],
 movieChoose:['Choose MP4 or MOV · original sound','选择 MP4 或 MOV · 保留原声','選擇 MP4 或 MOV · 保留原聲','Choisir MP4 ou MOV · son original','Elegir MP4 o MOV · sonido original'],
 movieLoading:['Loading movie…','正在载入电影…','正在載入電影…','Chargement du film…','Cargando película…'],
 movieReady:['Movie ready · tap Play','电影已就绪 · 点击播放','電影已就緒 · 點擊播放','Film prêt · appuyez sur Lire','Película lista · pulsa Reproducir'],
 movieCodec:['This movie could not be decoded. Try MP4 (H.264/AAC).','当前浏览器无法解码这部电影，请尝试 MP4（H.264/AAC）。','目前瀏覽器無法解碼此電影，請嘗試 MP4（H.264/AAC）。','Ce film ne peut pas être décodé. Essayez MP4 (H.264/AAC).','No se pudo decodificar la película. Prueba MP4 (H.264/AAC).'],
 videoError:['Movie playback failed','音乐电影播放失败','音樂電影播放失敗','Échec de la lecture du clip','Error al reproducir el vídeo'],
 audioError:['Audio playback failed','音频播放失败','音訊播放失敗','Échec de la lecture audio','Error al reproducir el audio'],
 visualError:['Visual animation unavailable','动态画面不可用','動態畫面無法使用','Animation indisponible','Animación no disponible'],
 unknownScene:['Unknown scene','未知场景','未知場景','Scène inconnue','Escena desconocida'],
 unknown:['Operation failed; please try again','操作失败，请重试','操作失敗，請重試','Échec de l’opération ; réessayez','La operación falló; inténtalo de nuevo'],
 noMedia:['No media selected','尚未选择媒体','尚未選擇媒體','Aucun média sélectionné','Ningún medio seleccionado'],
 audioLoaded:['Audio loaded','音频已载入','音訊已載入','Audio chargé','Audio cargado'],
 movieLoaded:['Movie loaded','音乐电影已载入','音樂電影已載入','Clip chargé','Vídeo cargado'],
 playing:['Audio playing','音频播放中','音訊播放中','Lecture audio en cours','Reproduciendo audio'],
 moviePlaying:['Movie playing','音乐电影播放中','音樂電影播放中','Lecture du clip en cours','Reproduciendo vídeo'],
 paused:['Paused','已暂停','已暫停','En pause','En pausa'],
 ended:['Playback ended','播放结束','播放結束','Lecture terminée','Reproducción finalizada'],
 language:['Choose site language','选择网站语言','選擇網站語言','Choisir la langue du site','Elegir el idioma del sitio'],
 traditional:['Switch to Traditional Chinese','切换为繁体中文','切換為繁體中文','Passer au chinois traditionnel','Cambiar a chino tradicional'],
 waves:['Golden waves','金色音浪','金色音浪','Ondes dorées','Ondas doradas'],
 particles:['Starlight','星河流光','星河流光','Lumière des étoiles','Luz estelar'],
 landscape:['Landscape','山水之间','山水之間','Paysage','Paisaje'],
 spring:['Spring rain','春雨绵绵','春雨綿綿','Pluie printanière','Lluvia primaveral'],
 summer:['Summer fireflies','夏夜流萤','夏夜流螢','Lucioles estivales','Luciérnagas de verano'],
 autumn:['Autumn leaves','秋叶飘零','秋葉飄零','Feuilles automnales','Hojas otoñales'],
 winter:['Winter snow','冬雪静落','冬雪靜落','Neige hivernale','Nieve invernal'],
 cosmos:['Cosmos','宇宙回响','宇宙迴響','Cosmos','Cosmos']
};
export const messageKeys=Object.freeze(Object.keys(rows));
export function translate(lang,key,params={}){
 const i=languages.indexOf(lang);
 const row=Object.hasOwn(rows,key)?rows[key]:rows.unknown;
 return row[i<0?0:i].replace(/\{(\w+)\}/g,(_,k)=>String(params[k]??''));
}
const errors=new Map([
 ['All lines marked','allMarked'],['Invalid lyrics','invalidLyrics'],['Too many or long lines','longLyrics'],
 ['Invalid mark','invalidMark'],['Marks must increase','increasing'],['Complete all marks first','finishMarks'],
 ['Invalid line timing','timing'],['Invalid timeline','timing'],['Invalid units','timing'],['Invalid unit','timing'],['Text mismatch','timing'],
 ['Audio analysis unavailable','analysis'],['Only local blob audio supported','localAudio'],['Audio context not running','audioContext'],
 ['Select an MP4 or MOV up to 512 MiB','mp4'],['Movie playback failed','videoError'],['Unknown scene','unknownScene'],['Canvas unavailable','visualError']
]);
export function errorKey(error,fallback='unknown'){
 const message=error?.message;
 return typeof message==='string'&&/^Invalid cue \d+$/.test(message)?'timing':errors.get(message)??fallback;
}
export function readTraditional(storage){
 try{return storage?.getItem(preferenceKey)==='1'}catch{return false}
}
export function writeTraditional(storage,active){
 try{if(active)storage?.setItem(preferenceKey,'1');else storage?.removeItem(preferenceKey);}catch{/* remain usable without storage */}
}
export function createPreviewLanguage({doc=document,win=window,storage}={}){
 if(storage===undefined)try{storage=win.localStorage}catch{}
 const scene=doc.getElementById('scene'),button=doc.getElementById('traditional'),select=doc.getElementById('language');
 let lang='en',action={key:'ambient',params:{}},playback={key:'noMedia',params:{}};
 const renderStatus=()=>{
  doc.getElementById('status').textContent=translate(lang,action.key,action.params);
  doc.getElementById('playback-status').textContent=translate(lang,playback.key,playback.params);
 };
 function apply(next){
  lang=languages.includes(next)?next:'en';
  doc.documentElement.lang=lang==='zh'?'zh-CN':lang;
  doc.documentElement.dataset.runluLanguage=lang;
  for(const element of doc.querySelectorAll('[data-en]')){
   const value=element.getAttribute('data-'+(lang==='zh-Hant'?'zh-hant':lang));
   if(value!==null)element.textContent=value;
  }
  for(const option of scene.options)option.textContent=translate(lang,option.value);
  // A blank standard selection while Traditional is active allows selecting ANY of the four.
  if(lang==='zh-Hant')select.selectedIndex=-1;else select.value=lang;
  select.setAttribute('aria-label',translate(lang,'language'));
  button.setAttribute('aria-label',translate(lang,'traditional'));
  button.setAttribute('aria-pressed',String(lang==='zh-Hant'));
  renderStatus();
  win.dispatchEvent?.(new Event('runlu:v3-language-applied'));
 }
 function onShared(e){writeTraditional(storage,false);apply(e.detail.language);}
 function onTraditional(){writeTraditional(storage,true);apply('zh-Hant');}
 function restore(){apply(readTraditional(storage)?'zh-Hant':win.RUNLULanguage?.get()??'en');}
 win.addEventListener('runlu:languagechange',onShared);
 button.addEventListener('click',onTraditional);
 // A local fallback also works if the shared engine cannot access storage.
 select.addEventListener('change',()=>{if(languages.includes(select.value)&&select.value!=='zh-Hant'&&select.value!==lang){writeTraditional(storage,false);apply(select.value);}});
 if(doc.readyState==='loading'||doc.readyState==='interactive')doc.addEventListener('DOMContentLoaded',restore,{once:true});
 restore();
 return {
  get language(){return lang;},
  setStatus(key,params={}){action={key,params};renderStatus();},
  setPlayback(key,params={}){playback={key,params};renderStatus();}
 };
}
