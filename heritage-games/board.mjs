import { edges } from './rhg006.mjs';

const blockPoints = [[100,70],[280,70],[190,160],[100,250],[280,250]];
const blockEdges = [[0,1],[0,2],[0,3],[1,2],[2,3],[2,4],[3,4]];
const herdPoints = Array.from({ length: 25 }, (_, i) =>
  [34 + (i % 5) * 50, 60 + Math.floor(i / 5) * 50]
).concat([[284,110],[284,160],[284,210],[334,160]]);

export function boardMarkup(state, herd, { selected = -1, targets = [], guide = -1, en = false, interactive = false } = {}) {
  const points = herd ? herdPoints : blockPoints;
  const links = herd ? edges : blockEdges;
  const pen = herd ? '<path id="pen" d="M234 160 L284 110 L334 160 L284 210 Z" fill="#c39d60" opacity=".4"/>' : '';
  const lines = links.map(([a, b]) => {
    const [x1, y1] = points[a];
    const [x2, y2] = points[b];
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#675039" stroke-width="2.5"/>`;
  }).join('');
  const tip = herd ? '<circle cx="334" cy="160" r="12" fill="none" stroke="#a44335" stroke-dasharray="3 3"/>' : '';
  const nodes = points.map(([x, y], i) => {
    const piece = state.b[i];
    const legal = targets.includes(i);
    const highlighted = selected === i || guide === i;
    const radius = piece ? (herd ? 16 : 23) : legal ? 9 : 3;
    const fill = ['', '#263e55', '#a44335'][piece] || (legal ? '#397b50' : '#675039');
    const label = en ? ['Empty', 'Blue', 'Red'][piece] : ['空位', '蓝方', '红方'][piece];
    const attrs = interactive ? `role="button" tabindex="0" aria-label="${en ? 'Point' : '棋点'} ${i + 1} · ${label}"` : '';
    return `<g data-i="${i}" data-piece="${piece}" data-legal="${legal}" ${attrs}>
      <circle class="hit" cx="${x}" cy="${y}" r="24" fill="transparent"/>
${highlighted ? `<circle cx="${x}" cy="${y}" r="23" fill="none" stroke="#b18529" stroke-width="3"/>\n` : ''}      <circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>
    </g>`;
  }).join('');
  return pen + lines + tip + nodes;
}
