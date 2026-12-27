(() => {
'use strict';
const movie=document.querySelector('#rm-video'), select=document.querySelector('#rm-language'), toggle=document.querySelector('#rm003-caption-toggle');
if(!movie||!select||!toggle)return;
const langs={en:'en',zh:'zh-Hans','zh-Hant':'zh-Hant',fr:'fr',es:'es'};
function sync(){const lang=langs[select.value]||'en'; for(const track of Array.from(movie.textTracks)){track.mode=toggle.checked&&track.language===lang?'showing':'disabled';}}
select.addEventListener('change',sync);toggle.addEventListener('change',sync);movie.addEventListener('loadedmetadata',sync);sync();
})();
