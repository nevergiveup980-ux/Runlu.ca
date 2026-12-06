import { N } from './engine.mjs';

export const inset = 20;
export const step = 20;
export const size = inset * 2 + (N - 1) * step;
export const point = i => [inset + i % N * step, inset + Math.floor(i / N) * step];
export const coordinate = i => String.fromCharCode(65 + i % N) + (Math.floor(i / N) + 1);

export function intersection(x, y) {
  const col = Math.round((x - inset) / step);
  const row = Math.round((y - inset) / step);
  if (col < 0 || row < 0 || col >= N || row >= N) return -1;
  return row * N + col;
}

export function grid() {
  const end = size - inset;
  const lines = Array.from({ length: N }, (_, i) => {
    const at = inset + i * step;
    return `M${at} ${inset}V${end} M${inset} ${at}H${end}`;
  }).join(' ');
  const stars = [48, 56, 112, 168, 176].map(i => {
    const [x, y] = point(i);
    return `<circle cx="${x}" cy="${y}" r="2.6" fill="#796044"/>`;
  }).join('');
  return `<rect width="${size}" height="${size}" fill="#e2c594"/><path d="${lines}" stroke="#796044" stroke-width=".85"/>${stars}`;
}
