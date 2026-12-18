// Release requires verified public media URLs AND explicit approval. Never put secrets here.
export const release = Object.freeze({
  streamingApproved: true,
  downloadApproved: true,
  video: "https://media.runlu.ca/videos/2026/half-a-life-of-storms-lyric-mv-v1-1.mp4",
  audio: "https://media.runlu.ca/videos/2026/half-a-life-of-storms.mp3",
  poster: null,
  videoDownload: "https://media.runlu.ca/videos/2026/half-a-life-of-storms-lyric-mv-v1-1.mp4?download=1",
  audioDownload: "https://media.runlu.ca/videos/2026/half-a-life-of-storms.mp3?download=1"
});
export function publicMedia(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.origin === "https://media.runlu.ca" && !url.username && !url.password &&
      /^\/(videos|audio|images|downloads)\/2026\/[a-z0-9][a-z0-9.-]*\.(mp4|mp3|jpg|webp)$/.test(url.pathname) &&
      !url.search && !url.hash;
  } catch { return false; }
}
export function publicDownload(value) {
  if (typeof value !== "string") return false;
  return [release.video, release.audio].some(source =>
    publicMedia(source) && value === source + "?download=1"
  );
}
const ready = release.streamingApproved === true && publicMedia(release.video);
const entry = document.querySelector("#music-video-entry");
if (entry) entry.hidden = !ready;
const player = document.querySelector("#mv-player");
if (player && ready) {
  const video = document.querySelector("#mv-video");
  if (publicMedia(release.poster)) video.poster = release.poster;
  video.src = release.video;
  video.addEventListener("error", () => { document.querySelector("#mv-error").hidden = false; });
  player.hidden = false;
  document.querySelector("#mv-pending").hidden = true;
  const videoOpen = document.getElementById("mv-open-video");
  const audioOpen = document.getElementById("mv-open-audio");
  videoOpen.href = release.video;
  if (publicMedia(release.audio)) {
    audioOpen.href = release.audio;
    audioOpen.hidden = false;
  }
  // Download objects must have server-side Content-Disposition: attachment.
  if (release.downloadApproved === true) {
    for (const [id, url] of [["mv-download-video", release.videoDownload], ["mv-download-audio", release.audioDownload]]) {
      if (!publicDownload(url)) continue;
      const a = document.getElementById(id);
      a.href = url;
      a.hidden = false;
      document.getElementById("mv-downloads").hidden = false;
    }
  }
}
