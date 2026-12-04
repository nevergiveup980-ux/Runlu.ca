// Include only recordings cleared for public streaming. Keep private masters
// and rights records outside the website. See docs/RMS-WEB-001.md.
export const recordings = [];

export function publicAudio(path) {
  return typeof path === 'string' && /^recordings\/[a-z0-9][a-z0-9-]*\.(mp3|m4a|ogg|wav)$/i.test(path);
}

export function canStream(recording) {
  return recording.streamingApproved === true && publicAudio(recording.audio);
}

export function canDownload(recording) {
  return canStream(recording) && recording.downloadApproved === true && publicAudio(recording.download);
}
