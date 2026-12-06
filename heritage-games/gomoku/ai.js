(() => {
  // engine.mjs
  var N = 15;
  function line(b, i, p = b[i]) {
    if (!p || i < 0 || i >= 225) return [];
    const x = i % N, y = Math.floor(i / N);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const a = [i];
      for (const s of [-1, 1]) {
        let X = x + s * dx, Y = y + s * dy;
        while (X >= 0 && X < N && Y >= 0 && Y < N && b[Y * N + X] === p) {
          a.push(Y * N + X);
          X += s * dx;
          Y += s * dy;
        }
      }
      if (a.length >= 5) return a;
    }
    return [];
  }
  var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  var inside = (x, y) => x >= 0 && x < N && y >= 0 && y < N;
  var empties = (b) => b.flatMap((v, i) => v ? [] : [i]);
  function winningMoves(b, p) {
    return empties(b).filter((i) => line(b, i, p).length);
  }
  function threat(b, i, p) {
    if (b[i] || i < 0 || i >= 225) return 0;
    if (line(b, i, p).length) return 1e6;
    let total = 0;
    const x = i % N, y = Math.floor(i / N);
    for (const [dx, dy] of dirs) {
      let best = 0;
      for (let start = -4; start <= 0; start++) {
        let stones = 0, valid = true;
        for (let k = start; k < start + 5; k++) {
          let X = x + k * dx, Y = y + k * dy;
          if (!inside(X, Y)) {
            valid = false;
            break;
          }
          let v = k === 0 ? p : b[Y * N + X];
          if (v === 3 - p) {
            valid = false;
            break;
          }
          if (v === p) stones++;
        }
        if (valid) best = Math.max(best, [0, 2, 15, 140, 3500, 1e6][stones]);
      }
      let count = 1, open = 0;
      for (const sign of [-1, 1]) {
        let X = x + sign * dx, Y = y + sign * dy;
        while (inside(X, Y) && b[Y * N + X] === p) {
          count++;
          X += sign * dx;
          Y += sign * dy;
        }
        if (inside(X, Y) && !b[Y * N + X]) open++;
      }
      if (open === 2 && count === 4) best = Math.max(best, 3e4);
      if (open === 2 && count === 3) best = Math.max(best, 1800);
      total += best;
    }
    return total;
  }
  function ranked(b, p, limit = 12) {
    return empties(b).map((i) => ({ i, s: threat(b, i, p) + 1.1 * threat(b, i, 3 - p) - 0.1 * (Math.abs(i % 15 - 7) + Math.abs(Math.floor(i / 15) - 7)) })).sort((a, b2) => b2.s - a.s || a.i - b2.i).slice(0, limit);
  }
  function put(b, i, p) {
    let c = b.slice();
    c[i] = p;
    return c;
  }
  function choose(b, p, level = 2, rng = Math.random) {
    if (![1, 2].includes(p) || b.some((v, i) => v && line(b, i).length)) return -1;
    const empty = empties(b);
    if (!empty.length) return -1;
    if (!b.some(Boolean)) return 112;
    const own = winningMoves(b, p);
    if (own.length) return own[0];
    const opp = winningMoves(b, 3 - p);
    if (opp.length) return opp[0];
    const candidates = ranked(b, p, level === 3 ? 12 : 8);
    if (level === 1) return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))].i;
    if (level === 2) return candidates[0].i;
    let best = -Infinity, move = candidates[0].i;
    for (const { i, s } of candidates) {
      const a = put(b, i, p), w = winningMoves(a, p);
      if (w.length >= 2) return i;
      let replies = w.length ? w.map((i2) => ({ i: i2 })) : ranked(a, 3 - p, 7);
      let worst = Infinity;
      if (!replies.length) return i;
      for (const { i: j } of replies) {
        const c = put(a, j, 3 - p);
        let value;
        if (line(c, j).length) value = -1e8;
        else if (winningMoves(c, p).length) value = 1e7;
        else {
          const forced = winningMoves(c, 3 - p);
          if (forced.length >= 2) value = -1e7;
          else {
            const response = forced.length ? forced.map((i2) => ({ i: i2, s: threat(c, i2, p) })) : ranked(c, p, 3);
            value = Math.max(0, ...response.map(({ i: k, s: t }) => {
              var _a, _b;
              const d = put(c, k, p);
              return winningMoves(d, p).length >= 2 ? 1e6 : t - 0.8 * ((_b = (_a = ranked(d, 3 - p, 1)[0]) == null ? void 0 : _a.s) != null ? _b : 0);
            }));
          }
        }
        worst = Math.min(worst, value);
        if (worst + s * 0.15 < best) break;
      }
      let score = worst + s * 0.15;
      if (score > best) {
        best = score;
        move = i;
      }
    }
    return move;
  }

  // ai-worker.mjs
  self.onmessage = ({ data: { board, side, level } }) => {
    self.postMessage(choose(board, side, level));
  };
})();
