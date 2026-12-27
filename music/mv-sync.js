/* RUNLU: independently served, unmodified signed MP3 is the master clock;
 * the complete video track is muted and synchronized. No autonomous playback.
 */
(()=>{
"use strict";
const owners=new Set(), stamp=t=>!Number.isFinite(t)?"0:00":Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
const words={
play:["Play film","播放电影","播放電影","Lire le film","Reproducir película"],
pause:["Pause","暂停","暫停","Pause","Pausa"],
audio:["Audio only","纯音频","純音訊","Audio seul","Solo audio"],
full:["Full screen / expand","全屏／放大","全螢幕／放大","Plein écran / agrandir","Pantalla completa / ampliar"],
seek:["Playback position","播放进度","播放進度","Position de lecture","Posición de reproducción"],
note:["Original AI-generated audio, preserved with provenance; full film visuals synchronized.","AI辅助生成的原声音频保留来源凭据，与完整电影画面同步。","AI輔助生成的原聲音訊保留來源憑據，與完整電影畫面同步。","Audio original généré avec l’IA et provenance préservée, synchronisé avec le film.","Audio original generado con IA y procedencia conservada, sincronizado con la película."],
download:["Original signed audio","原始带凭据音频","原始帶憑據音訊","Audio original avec provenance","Audio original con procedencia"]};
const locales=["en","zh","zh-Hant","fr","es"], attr=["en","zh","zh-hant","fr","es"];
function localized(el,k){for(let i=0;i<5;i++)el.setAttribute("data-"+attr[i],words[k][i]);el.setAttribute("data-mv-t",k);el.textContent=words[k][0];return el}
function locale(){const l=document.documentElement.dataset.runluLanguage||document.documentElement.lang;return l==="zh-CN"?"zh":locales.includes(l)?l:"en"}
function translate(root,lang=locale()){const i=Math.max(0,locales.indexOf(lang));root.querySelectorAll("[data-mv-t]").forEach(e=>{const k=e.dataset.mvT;if(e.tagName==="INPUT")e.setAttribute("aria-label",words[k][i]);else e.textContent=words[k][i]});}
function attach({card,video:v,audio:a,edition,error,controls}){
 if(!edition.video||!edition.audio||!v||!a||!controls)return false;
 v.poster=edition.poster;v.muted=true;v.defaultMuted=true;v.playsInline=true;v.controls=false;v.preload="none";v.hidden=false;
 a.controls=false;a.preload="none";a.hidden=true;controls.hidden=false;
 controls.replaceChildren();const button=k=>{const e=localized(document.createElement("button"),k);e.type="button";controls.append(e);return e};
 const play=button("play"),pause=button("pause"),audioOnly=button("audio"),expand=button("full");
 const seek=localized(document.createElement("input"),"seek");seek.type="range";seek.min=0;seek.max=1;seek.step=.05;seek.value=0;seek.disabled=true;seek.className="mv-seek";controls.append(seek);
 const clock=document.createElement("span");clock.className="mv-clock";controls.append(clock);
 const note=localized(document.createElement("p"),"note");note.className="mv-provenance";controls.append(note);const link=localized(document.createElement("a"),"download");link.href=edition.audio;link.target="_blank";link.rel="noopener";controls.append(link);
 card.classList.add("mv-sync-card");let loaded=false,videoLoaded=false,only=false,wanted=false,playing=false,blocked=false,starting=false,holding=false,epoch=0;
 const stopVideo=()=>v.pause();
 const stop=()=>{wanted=false;holding=false;epoch++;starting=false;a.pause();stopVideo();refresh()};
 const ctl={pause:stop};owners.add(ctl);
 function showError(){blocked=true;wanted=false;holding=false;if(error)error.hidden=false;a.pause();stopVideo();refresh()}
 function sync(force=false){if(only||blocked||v.readyState<1||v.seeking||!Number.isFinite(a.currentTime))return;const target=Math.min(a.currentTime,Math.max(0,v.duration||a.currentTime));if((force&&Math.abs(v.currentTime-target)>.05)||(v.readyState>=3&&Math.abs(v.currentTime-target)>.25)){try{v.currentTime=target}catch{showError()}}if(v.playbackRate!==a.playbackRate)v.playbackRate=a.playbackRate;}
 function startVideo(){if(only||blocked||starting||!wanted||a.ended||a.seeking||v.readyState<1)return;if(!v.paused){if(playing)sync();return}
 const e=epoch;starting=true;sync(true);const p=v.play();if(p?.then)p.then(()=>{if(e!==epoch||!wanted||only)stopVideo()}).catch(err=>{if(e===epoch&&err?.name!=="AbortError")showError()}).finally(()=>{if(e===epoch)starting=false});else starting=false;}
 function holdForVideo(){if(!wanted||only||blocked||holding)return;holding=true;if(!a.paused)a.pause();refresh()}
 function resume(){if(!wanted||blocked||only||!holding||v.readyState<3||v.seeking)return;holding=false;sync(true);if(a.paused)a.play()?.catch(err=>{if(err?.name!=="AbortError")showError()});refresh()}
 function init(){if(!loaded){loaded=true;a.src=edition.audio;a.load()}if(!only&&!videoLoaded){videoLoaded=true;v.preload="auto";v.src=edition.video;v.load()}}
 function refresh(){const d=Number.isFinite(a.duration)?a.duration:0;seek.max=d||1;seek.disabled=!d;if(document.activeElement!==seek||!seek.matches(":active"))seek.value=Math.min(a.currentTime||0,d);clock.textContent=stamp(a.currentTime)+" / "+stamp(d);pause.disabled=!wanted;}
 function start(asAudio){owners.forEach(x=>{if(x!==ctl)x.pause()});if(error)error.hidden=true;blocked=false;wanted=true;holding=false;only=asAudio;card.classList.toggle("mv-audio-only",only);audioOnly.setAttribute("aria-pressed",String(only));if(only)stopVideo();init();if(!only){startVideo()}if(a.paused){a.play()?.catch(err=>{if(err?.name!=="AbortError")showError()})}else{playing=true;if(!only&&v.readyState<3)holdForVideo();else if(!only)startVideo()}refresh()}
 play.onclick=()=>start(false);audioOnly.onclick=()=>start(true);pause.onclick=stop;seek.oninput=()=>{if(loaded&&Number.isFinite(a.duration)){a.currentTime=Number(seek.value);if(!only){sync(true);if(wanted)holdForVideo()}}};
 expand.onclick=async()=>{try{if(document.fullscreenElement===card){await document.exitFullscreen();return}if(card.requestFullscreen){await card.requestFullscreen();return}}catch{}card.classList.toggle("mv-expanded");expand.setAttribute("aria-pressed",String(card.classList.contains("mv-expanded")))};
 document.addEventListener("fullscreenchange",()=>expand.setAttribute("aria-pressed",String(document.fullscreenElement===card||card.classList.contains("mv-expanded"))));
 a.addEventListener("playing",()=>{playing=true;owners.forEach(x=>{if(x!==ctl)x.pause()});if(!only){startVideo();if(v.readyState<3||v.seeking)holdForVideo();else sync(true)}refresh()});
 a.addEventListener("pause",()=>{playing=false;if(!holding)stopVideo();refresh()});
 a.addEventListener("ended",stop);a.addEventListener("error",showError);
 for(const ev of ["waiting","stalled","seeking"])a.addEventListener(ev,()=>{playing=false;if(!holding)stopVideo();refresh()});
 a.addEventListener("seeked",()=>{if(!only){sync(true);startVideo();resume()}if(!a.paused&&a.readyState>=3){playing=true;if(!only&&v.readyState<3)holdForVideo()}refresh()});
 for(const ev of ["loadedmetadata","durationchange","timeupdate","ratechange"])a.addEventListener(ev,()=>{refresh();if(playing)sync()});
 v.addEventListener("loadedmetadata",()=>{startVideo();if(wanted&&!only&&v.readyState<3)holdForVideo()});
 for(const ev of ["canplay","playing","seeked"])v.addEventListener(ev,()=>{if(!wanted||only)return;if(holding)resume();else if(playing)startVideo()});
 v.addEventListener("waiting",()=>{if(wanted&&!only)holdForVideo()});v.addEventListener("error",()=>{if(videoLoaded)showError()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){sync(true);startVideo();resume()}});
 const timer=setInterval(()=>{if(wanted&&!only){if(holding){startVideo();resume()}else if(playing&&!a.paused&&!a.seeking){if(v.readyState<3||v.seeking)holdForVideo();else{sync();startVideo()}}}else stopVideo()},125);
 window.addEventListener("pagehide",stop);window.addEventListener("unload",()=>clearInterval(timer));
 document.querySelectorAll("select[data-runlu-language-select],#rcx-locale,#language").forEach(x=>x.addEventListener("change",()=>setTimeout(()=>translate(card),0)));
 translate(card);refresh();return true;
}
window.RUNLUMVSync=Object.freeze({attach,translate});
})();
