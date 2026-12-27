(()=>{
  "use strict";
  const ids=["en","zh"];
  const folders={video:"videos",poster:"images",audio:"audio"};
  const extensions={video:"mp4",poster:"(?:jpg|webp)",audio:"(?:m4a|mp3)"};
  function publicURL(value,kind){
    if(typeof value!=="string"||!Object.prototype.hasOwnProperty.call(folders,kind))return false;
    try{
      const url=new URL(value);
      const path=new RegExp("^/"+folders[kind]+"/2026/[a-z0-9][a-z0-9.-]*\\."+extensions[kind]+"$");
      return url.href===value&&url.origin==="https://media.runlu.ca"&&!url.username&&!url.password&&
        path.test(url.pathname)&&!url.search&&!url.hash;
    }catch{return false;}
  }
  // Both founding editions must be approved and complete. An independent audio
  // recording is optional; the film's existing soundtrack is never a separate dependency.
  function validate(release){
    if(release?.approved!==true||!release.editions||typeof release.editions!=="object"||
       Object.keys(release.editions).length!==ids.length)return null;
    const editions={};
    for(const id of ids){
      if(!Object.prototype.hasOwnProperty.call(release.editions,id))return null;
      const edition=release.editions[id];
      if(edition?.sync===true){
        const slug="ra-anthem-"+(id==="zh"?"cn":"en")+"-final-v3-";
        const base="https://media.runlu.ca/videos/2026/"+slug;
        if(edition.video!==base+"visual.mp4"||edition.poster!==base+"poster.jpg"||edition.audio!==base+"original.mp3")return null;
        editions[id]=Object.freeze({video:edition.video,poster:edition.poster,audio:edition.audio,sync:true});continue;
      }
      if(!edition||!publicURL(edition.video,"video")||!publicURL(edition.poster,"poster"))return null;
      if(edition.audio!=null&&!publicURL(edition.audio,"audio"))return null;
      editions[id]=Object.freeze({video:edition.video,poster:edition.poster,audio:edition.audio??null});
    }
    if(editions.en.video===editions.zh.video||editions.en.poster===editions.zh.poster)return null;
    return Object.freeze(editions);
  }
  window.RUNLUAnthemGate=Object.freeze({validate});
})();
