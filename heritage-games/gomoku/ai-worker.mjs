import { choose } from './engine.mjs';

self.onmessage = ({ data: { board, side, level } }) => {
  self.postMessage(choose(board, side, level));
};
