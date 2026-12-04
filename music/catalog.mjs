// Include only recordings cleared for public streaming. Keep private masters
// and rights records outside the website. See docs/rms-web-001/README.md.
export const recordings = [
  {
    title: {"en":"Where the Light Is Home","zh":"有光的地方，就是家","fr":"Là où la lumière est notre foyer","es":"Donde la luz es hogar"},
    version: {"en":"Mandarin duet","zh":"中文男女对唱","fr":"Duo en mandarin","es":"Dúo en mandarín"},
    description: {"en":"Two voices sing of a light left on and a home built together.","zh":"两把声音唱起一盏为彼此留着的灯，和一起慢慢筑成的家。","fr":"Deux voix chantent une lumière laissée allumée et un foyer construit ensemble.","es":"Dos voces cantan a una luz que queda encendida y a un hogar construido juntos."},
    cover: "covers/home.webp",
    lyrics: {"en":"把清晨轻轻放窗前\n让一束光落在心间\n走过风雨才更明白\n有人等候就是晴天\n\n把平凡日子慢慢织\n把未说的梦轻轻拾\n不催花开不问早晚\n陪你长成你的样子\n\n若远方还有风和浪\n就让心靠着心启航\n\n有光的地方就是家\n有你就不害怕天涯\n润庐为你留一盏灯\n让爱在岁月里发芽\n\n不必追赶别人的光\n你有自己的春与夏\n\n有光的地方就是家\n有梦就一起去抵达\n润庐与你慢慢生长\n把每个明天过成家"},
    lyricsLanguage: "zh-CN",
    audio: "recordings/where-the-light-is-home.mp3",
    streamingApproved: true,
    download: "recordings/where-the-light-is-home.mp3",
    downloadApproved: true,
  },
  {
    title: {"en":"Beyond the City Lights","zh":"灯火之外，仍有你","fr":"Au-delà des lumières de la ville","es":"Más allá de las luces de la ciudad"},
    version: {"en":"V3 B · Mandarin duet","zh":"V3 B · 中文男女对唱","fr":"V3 B · Duo en mandarin","es":"V3 B · Dúo en mandarín"},
    description: {"en":"A Mandarin rock ballad about finding someone waiting beyond the city lights.","zh":"一首中文抒情摇滚对唱，写灯火之外仍有人等你归来。","fr":"Une ballade rock en mandarin sur la personne qui nous attend au-delà des lumières de la ville.","es":"Una balada rock en mandarín sobre quien nos espera más allá de las luces de la ciudad."},
    cover: "covers/city.webp",
    lyrics: {"en":"末班车灯划过长街\n我把疲惫藏进黑夜\n窗上雨滴慢慢倾斜\n像你轻声说的理解\n\n我在窗前留盏暖灯\n等你走过风雨一程\n不用把话说得完整\n你的沉默我也会懂\n\n男：若这城市忘了姓名\n女：我用心跳给你回应\n\n灯火之外仍然有你\n接住我所有的孤寂\n让风吹散昨日叹息\n我把明天轻放手心\n\n男：不必成为耀眼星辰\n女：平凡也能彼此照明\n\n灯火之外仍然有你\n陪我走过漫长雨季\n当第一缕晨光升起\n我们就是家的意义"},
    lyricsLanguage: "zh-CN",
    audio: "recordings/beyond-city-lights-v3-b.mp3",
    streamingApproved: true,
    download: "recordings/beyond-city-lights-v3-b.mp3",
    downloadApproved: true,
  },
  {
    title: {"en":"Beyond the City Lights","zh":"灯火之外，仍有你","fr":"Au-delà des lumières de la ville","es":"Más allá de las luces de la ciudad"},
    version: {"en":"V3 C · English duet","zh":"V3 C · 英文男女对唱","fr":"V3 C · Duo en anglais","es":"V3 C · Dúo en inglés"},
    description: {"en":"An English adaptation of the song’s images of the last bus, the rain and a light by the door.","zh":"英文演绎保留了末班车、夜雨和门前一盏灯的意象。","fr":"Une adaptation anglaise qui reprend les images du dernier bus, de la pluie et d’une lumière près de la porte.","es":"Una adaptación al inglés que conserva las imágenes del último autobús, la lluvia y una luz junto a la puerta."},
    cover: "covers/city.webp",
    lyrics: {"en":"The last bus paints the empty street\nI hide the weight beneath my coat\nThe rain leans softly on the glass\nLike all the words you let me leave\n\nI leave a small light by the door\nTo guide you through the wind and rain\nYou need not find the perfect words\nI hear the heart beneath your hush\n\nIf all this town forgets my name\nMy heartbeat calls you home again\n\nBeyond the city lights, you're here\nYou hold the fears I could not name\nLet yesterday fade in the rain\nI'll put tomorrow in your hands\n\nWe need not burn like distant stars\nOur quiet love can light the way\n\nBeyond the city lights, you're here\nBeside me through the longest rain\nAnd when the morning meets our eyes\nWe find our home in who we are"},
    lyricsLanguage: "en",
    audio: "recordings/beyond-city-lights-v3-c-en.mp3",
    streamingApproved: true,
    download: "recordings/beyond-city-lights-v3-c-en.mp3",
    downloadApproved: true,
  },
  {
    title: {"en":"The Sound of RUNLU","zh":"润庐之声","fr":"Les sonorités de RUNLU","es":"El sonido de RUNLU"},
    version: {"en":"Instrumental","zh":"纯音乐","fr":"Instrumental","es":"Instrumental"},
    description: {"en":"An instrumental work based on the RUNLU musical theme.","zh":"以润庐音乐主题创作的纯音乐作品。","fr":"Une pièce instrumentale inspirée du thème musical de RUNLU.","es":"Una pieza instrumental basada en el tema musical de RUNLU."},
    cover: "covers/voice.webp",
    audio: "recordings/runlu-voice-instrumental.mp3",
    streamingApproved: true,
    download: "recordings/runlu-voice-instrumental.mp3",
    downloadApproved: true,
  },
];

export function publicAudio(path) {
  return typeof path === 'string' && /^recordings\/[a-z0-9][a-z0-9-]*\.(mp3|m4a|ogg|wav)$/i.test(path);
}

export function canStream(recording) {
  return recording.streamingApproved === true && publicAudio(recording.audio);
}

export function canDownload(recording) {
  return canStream(recording) && recording.downloadApproved === true && publicAudio(recording.download);
}
