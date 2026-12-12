(() => {
  // web/rhg006.mjs
  var pts = Array.from({ length: 25 }, (_, i) => [i % 5, Math.floor(i / 5)]).concat([[5, 1], [5, 2], [5, 3], [6, 2]]);
  var edges = [];
  var add = (a, b) => {
    if (!edges.some(([x, y]) => x === a && y === b || x === b && y === a)) edges.push([a, b]);
  };
  for (let i = 0; i < 25; i++) {
    if (i % 5 < 4) add(i, i + 1);
    if (i < 20) add(i, i + 5);
  }
  for (const p of [[0, 6, 12, 18, 24], [4, 8, 12, 16, 20], [10, 6, 2, 8, 14, 18, 22, 16, 10], [14, 25, 28, 27, 14], [14, 26, 28], [25, 26, 27]]) for (let i = 1; i < p.length; i++) add(p[i - 1], p[i]);
  var adj = (n, e) => Array.from({ length: n }, (_, i) => e.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : []));
  var ha = adj(29, edges);
  var ba = adj(5, [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [2, 4], [3, 4]]);
  var key = (s) => s.b.join("") + ":" + s.t + ":" + !!s.first;
  var count = (b, t) => b.filter((x) => x === t).length;
  var blockStart = () => ({ b: [1, 1, 0, 2, 2], t: 1, first: true });
  var HERD_THREE = "rhg-014-three-moves";
  var herdStart = (rules) => ({
    b: pts.map((_, i) => i < 5 ? 1 : i >= 20 && i < 25 ? 2 : 0),
    t: 1,
    ...rules === HERD_THREE ? { rules } : {}
  });
  function herdChaser(s) {
    if (count(s.b, 1) === 1) return 2;
    if (count(s.b, 2) === 1) return 1;
    return 0;
  }
  function ordinaryMoves(s, herd = false) {
    const adjacency = herd ? ha : ba;
    const penOpen = herd && herdChaser(s) !== 0;
    const options = [];
    for (let from = 0; from < adjacency.length; from++) {
      if (s.b[from] !== s.t || s.first && from !== 0) continue;
      for (const to of adjacency[from]) {
        if (!s.b[to] && (!herd || to < 25 || from >= 25 || penOpen)) options.push([from, to]);
      }
    }
    return options;
  }
  function captures(b, i, t) {
    const out = /* @__PURE__ */ new Set(), o = 3 - t;
    for (const a of ha[i]) {
      const dx = pts[a][0] - pts[i][0], dy = pts[a][1] - pts[i][1];
      if (b[a] !== o) continue;
      for (const c of ha[i]) if (b[c] === o && pts[c][0] === pts[i][0] - dx && pts[c][1] === pts[i][1] - dy) {
        out.add(a);
        out.add(c);
      }
      for (const c of ha[a]) if (b[c] === t && pts[c][0] === pts[a][0] + dx && pts[c][1] === pts[a][1] + dy) out.add(a);
    }
    return [...out].sort((a, b2) => a - b2);
  }
  var pushLines = ha.map((neighbors, point) => {
    const lines = [];
    for (const ally of neighbors) {
      const dx = pts[ally][0] - pts[point][0];
      const dy = pts[ally][1] - pts[point][1];
      for (const target of ha[ally]) {
        if (pts[target][0] === pts[ally][0] + dx && pts[target][1] === pts[ally][1] + dy) {
          lines.push([ally, target]);
        }
      }
      for (const target of neighbors) {
        if (pts[target][0] === pts[point][0] - dx && pts[target][1] === pts[point][1] - dy) {
          lines.push([ally, target]);
        }
      }
    }
    return lines;
  });
  function conversions(b, point, player, rules) {
    const targets = new Set(captures(b, point, player));
    if (rules === HERD_THREE) {
      for (const [ally, enemy] of pushLines[point]) {
        if (b[ally] === player && b[enemy] === 3 - player) targets.add(enemy);
      }
    }
    return [...targets].sort((a, b2) => a - b2);
  }
  function relief(s, lone) {
    const distance = Array(ha.length).fill(Infinity);
    const queue2 = ha[lone].slice();
    for (const point of queue2) distance[point] = 0;
    for (let i = 0; i < queue2.length; i++) {
      const point = queue2[i];
      for (const next of ha[point]) {
        if (next === lone || distance[next] !== Infinity) continue;
        distance[next] = distance[point] + 1;
        queue2.push(next);
      }
    }
    const remaining = Math.min(...distance.filter((_, point) => !s.b[point]));
    const options = ordinaryMoves({ ...s, t: 3 - s.t }, true).filter(([from, to]) => remaining !== Infinity && distance[to] === remaining && distance[from] === remaining - 1);
    return { kind: options.length ? "relief" : "unresolved", actor: 3 - s.t, options, remaining };
  }
  function herdTurn(s) {
    const options = ordinaryMoves(s, true);
    const lone = count(s.b, s.t) === 1 ? s.b.indexOf(s.t) : -1;
    if (!options.length && lone >= 0 && lone !== 28) return relief(s, lone);
    return { kind: "normal", actor: s.t, options };
  }
  function moves(s, herd = false) {
    return herd ? herdTurn(s).options : ordinaryMoves(s);
  }
  function advance(s, m, player, herd) {
    const b = s.b.slice();
    b[m[0]] = 0;
    b[m[1]] = player;
    if (herd) {
      const opponent = 3 - player;
      const converted = conversions(b, m[1], player, s.rules);
      if (converted.length === count(b, opponent)) converted.shift();
      for (const point of converted) b[point] = player;
    }
    return { b, t: 3 - player, first: false, ...s.rules === HERD_THREE ? { rules: s.rules } : {} };
  }
  function apply(s, m, herd = false) {
    const turn = herd ? herdTurn(s) : { options: ordinaryMoves(s), actor: s.t };
    if (!turn.options.some(([from, to]) => from === m[0] && to === m[1])) throw Error("illegal move");
    return advance(s, m, turn.actor, herd);
  }
  function terminal(s, herd = false) {
    if (!herd) return ordinaryMoves(s).length ? null : 3 - s.t;
    const turn = herdTurn(s);
    if (turn.kind !== "normal" || turn.options.length) return null;
    return count(s.b, s.t) === 1 && s.b[28] === s.t ? 3 - s.t : 0;
  }
  function outcome(history, herd = false) {
    const state = history[history.length - 1];
    const winner = terminal(state, herd);
    if (winner !== null) return winner;
    const repeated = key(state);
    return history.filter((past) => key(past) === repeated).length >= 3 ? 0 : null;
  }
  function solveBlock() {
    const states = /* @__PURE__ */ new Map(), links = /* @__PURE__ */ new Map(), q = [blockStart()];
    for (let i = 0; i < q.length; i++) {
      const s = q[i], k = key(s);
      if (states.has(k)) continue;
      states.set(k, s);
      const next = moves(s).map((m) => apply(s, m));
      links.set(k, next.map(key));
      q.push(...next.filter((n) => !states.has(key(n))));
    }
    const val = /* @__PURE__ */ new Map();
    for (const [k, a] of links) if (!a.length) val.set(k, -1);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [k, a] of links) {
        if (val.has(k)) continue;
        if (a.some((x) => val.get(x) === -1)) {
          val.set(k, 1);
          changed = true;
        } else if (a.every((x) => val.get(x) === 1)) {
          val.set(k, -1);
          changed = true;
        }
      }
    }
    return { states, values: new Map([...states.keys()].map((k) => [k, val.get(k) || 0])) };
  }
  var block = solveBlock();
  var dist = Array(29).fill(Infinity);
  dist[28] = 0;
  var queue = [28];
  for (let i = 0; i < queue.length; i++) for (const j of ha[queue[i]]) if (!Number.isFinite(dist[j])) {
    dist[j] = dist[queue[i]] + 1;
    queue.push(j);
  }
  function conversionThreat(s, side) {
    const turn = herdTurn({ ...s, t: side });
    if (turn.actor !== side) return 0;
    const current = count(s.b, side);
    return Math.max(0, ...turn.options.map((move) => count(advance(s, move, side, true).b, side) - current));
  }
  function score(s, side, turn) {
    const opponent = 3 - side;
    const material = count(s.b, side) - count(s.b, opponent);
    const chaser = herdChaser(s);
    const weak = chaser ? 3 - chaser : 0;
    let position = 0;
    if (weak) {
      const point = s.b.indexOf(weak);
      const strong = 3 - weak;
      const exits = ha[point].filter((next) => !s.b[next]).length;
      const tipBlockers = ha[28].filter((next) => s.b[next] === strong).length;
      const advantage = 120 - 18 * dist[point] - 10 * exits + 12 * tipBlockers;
      position = weak === side ? -advantage : advantage;
    }
    const pressure = conversionThreat(s, side) - conversionThreat(s, opponent);
    const reliefRisk = turn.kind === "relief" ? turn.actor === side ? -26 : 26 : 0;
    return 85 * material + position + 40 * pressure + reliefRisk;
  }
  function search(s, depth, alpha, beta, side) {
    const turn = herdTurn(s);
    if (turn.kind === "unresolved") return 0;
    if (!turn.options.length) {
      const winner = count(s.b, s.t) === 1 && s.b[28] === s.t ? 3 - s.t : 0;
      return winner === 0 ? 0 : winner === side ? 1e5 + depth : -1e5 - depth;
    }
    if (depth === 0) return score(s, side, turn);
    const maximize = turn.actor === side;
    let best = maximize ? -Infinity : Infinity;
    for (const move of turn.options) {
      const value = search(advance(s, move, turn.actor, true), depth - 1, alpha, beta, side);
      best = maximize ? Math.max(best, value) : Math.min(best, value);
      if (maximize) alpha = Math.max(alpha, best);
      else beta = Math.min(beta, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  function choose(s, { herd = false, level = "normal", random = Math.random } = {}) {
    const turn = herd ? herdTurn(s) : { options: ordinaryMoves(s), actor: s.t };
    if (!turn.options.length) return null;
    if (level === "easy") {
      if (herd && s.rules === HERD_THREE) {
        const size = count(s.b, turn.actor);
        const options = turn.options.map((move) => {
          const next = advance(s, move, turn.actor, true);
          return { move, value: count(next.b, turn.actor) - size - conversionThreat(next, 3 - turn.actor) };
        });
        const best = Math.max(...options.map((option) => option.value));
        const safe = options.filter((option) => option.value === best);
        return safe[Math.floor(random() * safe.length)].move;
      }
      return turn.options[Math.floor(random() * turn.options.length)];
    }
    const ranked2 = turn.options.map((move) => {
      var _a;
      const next = advance(s, move, turn.actor, herd);
      const value = herd ? search(next, level === "master" ? 2 : 1, -Infinity, Infinity, turn.actor) : -((_a = block.values.get(key(next))) != null ? _a : 0);
      return { move, value };
    });
    ranked2.sort((a, b) => b.value - a.value);
    if (!herd && level === "normal" && ranked2.length > 1 && random() < 0.3) return ranked2[1].move;
    return ranked2[0].move;
  }

  // web/tutorial.mjs
  var pos = (blue, red, t = 1) => ({ b: Array.from({ length: 29 }, (_, i) => blue.includes(i) ? 1 : red.includes(i) ? 2 : 0), t });
  var lessons = { block: [{ s: blockStart(), m: [0, 2], zh: "选择左上蓝子，再点中央空位。", en: "Select the upper-left blue piece, then the center." }, { s: apply(blockStart(), [0, 2]), m: [3, 0], zh: "红方沿左边向上走一步。", en: "Move Red up the left edge." }], herd: [{ s: herdStart(), m: [0, 5], zh: "选择左上蓝子，向下走一步。", en: "Move the upper-left blue piece down one point." }, { s: pos([0, 7, 15, 20, 21], [11, 3, 4, 23, 24]), m: [7, 12], zh: "蓝子移到中央，与左侧蓝子形成夹子。", en: "Move Blue into the center to pinch Red between two blue pieces." }, { s: pos([7, 0, 1, 20, 21], [11, 13, 3, 23, 24]), m: [7, 12], zh: "蓝子进入两红子之间，完成挑子。", en: "Move Blue between two red pieces to split them." }, { s: pos([0, 1, 2, 3, 4, 5, 25, 26, 14], [28]), m: [14, 27], zh: "封锁牛蛋最后一个出口，完成围堵。", en: "Close the last exit of the pen to win." }] };
  lessons.herd[1].s = pos([10, 7, 15, 20, 21], [11, 3, 4, 23, 24]);
  var additionalCopy = {
    block: [
      ["Sélectionnez le pion bleu en haut à gauche, puis l’intersection centrale.", "Selecciona la ficha azul de arriba a la izquierda y luego el punto central."],
      ["Déplacez le pion rouge vers le haut le long du bord gauche.", "Mueve la ficha roja hacia arriba por el borde izquierdo."]
    ],
    herd: [
      ["Descendez le pion bleu en haut à gauche d’une intersection.", "Baja la ficha azul de arriba a la izquierda un punto."],
      ["Déplacez le pion bleu au centre pour coincer le pion rouge entre deux pions bleus.", "Mueve la ficha azul al centro para aprisionar la ficha roja entre dos fichas azules."],
      ["Placez le pion bleu entre les deux pions rouges pour les convertir.", "Coloca la ficha azul entre las dos fichas rojas para convertirlas."],
      ["Fermez la dernière sortie de l’enclos pour gagner.", "Cierra la última salida del corral para ganar."]
    ]
  };
  for (const game of Object.keys(lessons)) {
    lessons[game].forEach((step, i) => {
      step.text = [step.en, step.zh, ...additionalCopy[game][i]];
    });
  }
  var trapped = pos([0], [1, 5, 6, 7, 8, 12, 20, 23, 27]);
  var opening = [6, 2];
  var opened = apply(trapped, opening, true);
  lessons.herd.push(
    {
      s: trapped,
      m: opening,
      title: ["Leave a Way Out", "堵中有放", "Laisser une issue", "Deja una salida"],
      text: [
        "Red must let the lone blue piece move. Move the highlighted red piece to open a path.",
        "蓝方单子在尖角以外被堵。移动高亮的红子，为蓝方让路。",
        "Les rouges doivent libérer le pion bleu isolé. Déplacez le pion rouge surligné pour dégager le passage.",
        "El rojo debe dejar salir a la ficha azul. Mueve la ficha roja resaltada para abrir paso."
      ],
      feedback: ["Blue can now move and counterattack.", "蓝方已恢复走棋和反击。", "Les bleus peuvent maintenant jouer et riposter.", "El azul ya puede mover y contraatacar."]
    },
    {
      s: pos([1, 6, 9, 10, 11, 13, 18, 19, 24], [17]),
      m: [18, 14],
      title: ["The Trap in a Lead", "优势中的陷阱", "Le piège de l’avantage", "La trampa de la ventaja"],
      text: [
        "Play the highlighted blue move and see what it leaves open for Red.",
        "按提示走出这步蓝棋，观察它给红方留下了什么机会。",
        "Jouez le coup bleu surligné et observez l’occasion laissée aux rouges.",
        "Haz la jugada azul indicada y observa qué oportunidad deja al rojo."
      ],
      feedback: [
        "Red can now move to the center and convert the two blue pieces on either side.",
        "红方现在可以走到中央，挑回左右两枚蓝子。",
        "Les rouges peuvent maintenant aller au centre et convertir les deux pions bleus de part et d’autre.",
        "El rojo ya puede ir al centro y convertir las dos fichas azules a ambos lados."
      ]
    },
    {
      s: opened,
      m: [0, 6],
      title: ["Counterattack on the Brink", "绝地反击", "Riposter au bord de la défaite", "Contraataque al límite"],
      text: [
        "Use the opening to move the lone blue piece between two reds and convert them.",
        "让路后，将蓝方最后一子移到两枚红子之间，一步挑回两子。",
        "Profitez du passage pour placer le pion bleu isolé entre deux rouges et les convertir.",
        "Aprovecha el paso abierto. Coloca la ficha azul entre dos rojas y conviértelas."
      ],
      feedback: [
        "Blue now has three pieces. The chase phase ends.",
        "蓝方恢复到三子，赶牛阶段结束。",
        "Les bleus ont désormais trois pions. La poursuite prend fin.",
        "El azul tiene ahora tres fichas. Termina la persecución."
      ]
    },
    {
      s: pos([8, 9, 19, 25, 27], [0, 2, 6, 10, 18], 2),
      m: [18, 14],
      title: ["The Roles Reverse", "攻守易位", "Les rôles s’inversent", "Se invierten los papeles"],
      text: [
        "Move the highlighted red piece to the edge. Watch which side is left with a single piece.",
        "将高亮红子移到边线，看看哪一方只剩最后一子。",
        "Déplacez le pion rouge surligné vers le bord et observez quel camp se retrouve avec un seul pion.",
        "Mueve la ficha roja resaltada al borde y observa qué bando se queda con una sola ficha."
      ],
      feedback: [
        "Red now has nine pieces and Blue has one. Red takes over the chase.",
        "红方变为九子，蓝方只剩一子。现在由红方赶牛。",
        "Les rouges ont neuf pions et les bleus un seul. Les rouges prennent la relève dans la poursuite.",
        "El rojo tiene nueve fichas y el azul solo una. Ahora el rojo dirige la persecución."
      ]
    }
  );
  var threeMoveLessons = [
    {
      s: { ...pos([10, 16], [5, 24]), rules: HERD_THREE },
      m: [16, 15],
      title: ["The Push", "顶子基础", "La poussée", "El empuje"],
      text: [
        "Move B4 to A4. The two blue pieces in a line convert the red piece at A2.",
        "从 B4 走到 A4，沿 A 列与己方棋子相连，把 A2 的红子顶成蓝子。",
        "Jouez de B4 à A4. Les deux pions bleus alignés convertissent le rouge en A2.",
        "Mueve de B4 a A4. Las dos fichas azules alineadas convierten la roja de A2."
      ]
    },
    {
      s: { ...pos([15, 24], [6, 10], 2), rules: HERD_THREE },
      m: [6, 5],
      title: ["Counter with a Push", "顶子反击", "Riposter par une poussée", "Contraataca con un empuje"],
      text: [
        "Red moves B2 to A2 to strike back along the edge and convert A4.",
        "红方从 B2 走到 A2，沿边线反击，转换 A4 的蓝子。",
        "Les rouges jouent de B2 à A2 pour riposter le long du bord et convertir A4.",
        "El rojo mueve de B2 a A2 para contraatacar por el borde y convertir A4."
      ]
    },
    {
      s: { ...pos([7, 11, 14], [6, 10, 13, 18, 24]), rules: HERD_THREE },
      m: [7, 12],
      title: ["Three Moves Together", "三法组合", "Les trois prises combinées", "Combina las tres capturas"],
      text: [
        "Move to the centre to push on the left, pinch on the right and split on the diagonal.",
        "走到中央，向左顶子、向右夹子，同时在斜线上挑子。",
        "Jouez au centre pour pousser à gauche, encadrer à droite et séparer sur la diagonale.",
        "Ve al centro para empujar a la izquierda, aprisionar a la derecha y separar en diagonal."
      ]
    }
  ];

  // web/language.mjs
  var copy = {
    playHub: ["Back to RUNLU PLAY", "返回润庐游戏中心", "Retour à RUNLU PLAY", "Volver a RUNLU PLAY"],
    back: ["Back to Heritage Games", "返回润庐民间棋", "Retour aux jeux du patrimoine", "Volver a Juegos tradicionales"],
    block: ["Block the Bull", "憋死牛", "Bloquer le taureau", "Bloquea al toro"],
    herd: ["Herd the Bull", "赶牛蛋", "Canaliser le taureau", "Guía al toro"],
    free: ["Play free", "免费畅玩", "Jouer gratuitement", "Jugar gratis"],
    blockSummary: ["Block your opponent’s last way out.", "封住对手最后一条出路。", "Bloquez la dernière issue de votre adversaire.", "Bloquea la última salida de tu rival."],
    herdSummary: ["Convert pieces and trap the last opposing piece in the pen.", "转换棋子，将对方最后一子堵在牛蛋内。", "Convertissez des pions et coincez le dernier pion adverse dans l’enclos.", "Convierte fichas y atrapa la última ficha rival en el corral."],
    mode: ["Mode", "模式", "Mode", "Modo"],
    local: ["Two players", "双人对战", "Deux joueurs", "Dos jugadores"],
    ai: ["Vs computer", "人机对战", "Contre l’ordinateur", "Contra el ordenador"],
    level: ["Difficulty", "难度", "Difficulté", "Dificultad"],
    easy: ["Easy", "初级", "Facile", "Fácil"],
    normal: ["Normal", "中级", "Normal", "Normal"],
    master: ["Master", "高级", "Expert", "Experto"],
    tutorial: ["Tutorial", "互动教学", "Tutoriel", "Tutorial"],
    exitTutorial: ["Exit tutorial", "退出教学", "Quitter le tutoriel", "Salir del tutorial"],
    next: ["Next lesson", "下一课", "Leçon suivante", "Siguiente lección"],
    finish: ["Finish tutorial", "完成教学", "Terminer le tutoriel", "Finalizar el tutorial"],
    correct: ["Correct!", "正确！", "Bravo !", "¡Correcto!"],
    guide: ["Follow the highlighted points.", "请按提示选择金色标记的棋点。", "Suivez les intersections surlignées.", "Sigue los puntos resaltados."],
    legal: ["Green points show legal moves.", "绿色棋点表示可走位置。", "Les points verts indiquent les coups autorisés.", "Los puntos verdes indican los movimientos válidos."],
    undo: ["Undo", "悔棋", "Annuler", "Deshacer"],
    restart: ["Restart", "重新开局", "Recommencer", "Reiniciar"],
    rules: ["Rules", "游戏规则", "Règles", "Reglas"],
    board: ["Game board", "游戏棋盘", "Plateau de jeu", "Tablero de juego"],
    point: ["Point", "棋点", "Intersection", "Punto"],
    empty: ["Empty", "空位", "Vide", "Vacío"],
    blue: ["Blue", "蓝方", "Bleu", "Azul"],
    red: ["Red", "红方", "Rouge", "Rojo"],
    blueTurn: ["Blue to move", "蓝方走棋", "Aux bleus de jouer", "Turno del azul"],
    redTurn: ["Red to move", "红方走棋", "Aux rouges de jouer", "Turno del rojo"],
    blueWins: ["Blue wins", "蓝方获胜", "Les bleus gagnent", "Gana el azul"],
    redWins: ["Red wins", "红方获胜", "Les rouges gagnent", "Gana el rojo"],
    draw: ["Draw", "和棋", "Match nul", "Empate"],
    moves: ["Moves", "步数", "Coups", "Jugadas"],
    boot: ["The game has not started. Reload or open this page in Safari.", "游戏尚未启动。请重新载入，或在 Safari 中打开本页。", "La partie n’a pas démarré. Rechargez ou ouvrez cette page dans Safari.", "La partida no ha comenzado. Recarga o abre esta página en Safari."],
    failed: ["The game could not start. Reload or open this page in Safari.", "游戏启动失败。请重新载入，或在 Safari 中打开本页。", "Impossible de démarrer la partie. Rechargez ou ouvrez cette page dans Safari.", "No se pudo iniciar la partida. Recarga o abre esta página en Safari."],
    experimental: ["Experimental reconstruction. The historical rules are still being researched.", "实验复原版本，历史规则仍待考证。", "Reconstitution expérimentale. Les règles historiques font encore l’objet de recherches.", "Reconstrucción experimental. Las reglas históricas aún se están investigando."],
    blockRules: [
      "Two pieces each. Blue starts with the upper-left piece. Move along an edge without captures. A player with no legal move loses. Threefold repetition is a draw.",
      "双方各两子，由蓝方左上棋子先走。沿线移动，不吃子。无合法走法判负，三次重复判和。",
      "Chaque joueur a deux pions. Les bleus commencent avec le pion en haut à gauche. Déplacez un pion le long d’un trait, sans prise. Un joueur sans coup autorisé perd. La troisième répétition donne un match nul.",
      "Cada jugador tiene dos fichas. El azul empieza con la ficha superior izquierda. Mueve por una línea, sin capturar. Quien se queda sin movimientos válidos pierde. La triple repetición produce un empate."
    ],
    philosophy: [
      "Find joy in play, wisdom in strategy, and insight in every game.",
      "乐在其中 · 智在其中 · 悟在其中",
      "Le plaisir de jouer, la sagesse de réfléchir, la joie de comprendre.",
      "El placer de jugar, la sabiduría de pensar y el gusto de descubrir."
    ],
    philosophyLasting: [
      "The pleasure of a game may last a round. What it teaches us can last a lifetime.",
      "游戏之乐，或止于一局。游戏之悟，却可受益一生。",
      "Le plaisir d’une partie peut être bref. Ce qu’elle nous apprend peut nous servir toute la vie.",
      "La diversión puede durar una partida. Lo que aprendemos de ella puede acompañarnos toda la vida."
    ],
    philosophyPractice: [
      "Learn through play. Think at the board. Put insight into practice.",
      "寓教于乐 · 寓智于棋 · 寓道于行",
      "Apprendre en jouant, réfléchir devant le plateau, mettre ses découvertes en pratique.",
      "Aprender jugando, pensar ante el tablero y llevar lo aprendido a la práctica."
    ],
    philosophyWelcome: [
      "Come curious, leave happy, and carry a little wisdom into everyday life.",
      "让玩家带着好奇而来，带着快乐而归，带着智慧走向生活。",
      "Venez par curiosité, repartez avec le sourire et emportez un peu de sagesse dans la vie quotidienne.",
      "Ven con curiosidad, vete con alegría y llévate un poco de sabiduría para el día a día."
    ],
    toBoard: ["Go to the board", "直达棋盘", "Aller au plateau", "Ir al tablero"],
    replay: ["The comeback in 99 moves", "99 手逆转教学棋谱", "Le retournement en 99 coups", "La remontada en 99 jugadas"],
    backToHerd: ["Back to Herd the Bull", "返回赶牛蛋", "Retour à Canaliser le taureau", "Volver a Guía al toro"],
    replayNote: [
      "This game starts from the standard opening and every move has been checked by the game engine. Blue has only one piece after move 50, then fights back to win.",
      "本局从标准开局开始，每一步均由规则引擎验证。第 50 手后蓝方只剩一子，随后反击并获胜。",
      "Cette partie suit la position de départ habituelle. Le moteur de jeu a vérifié chaque coup. Après le 50e coup, les bleus n’ont plus qu’un pion, puis remontent jusqu’à la victoire.",
      "La partida empieza con la posición inicial habitual. El motor del juego ha verificado cada jugada. Después de la jugada 50, el azul se queda con una sola ficha y remonta hasta ganar."
    ],
    replayCoordinates: [
      "Columns A–E run left to right and rows 1–5 top to bottom. F2, F3 and F4 are the upper, middle and lower points inside the pen. G3 is the far tip.",
      "A–E 列从左到右，1–5 行从上到下。F2、F3、F4 为牛蛋内的上、中、下三点，G3 是最外尖角。",
      "Les colonnes A–E vont de gauche à droite et les rangées 1–5 de haut en bas. F2, F3 et F4 sont les points haut, milieu et bas de l’enclos. G3 est la pointe extérieure.",
      "Las columnas A–E van de izquierda a derecha y las filas 1–5, de arriba abajo. F2, F3 y F4 son los puntos superior, central e inferior del corral. G3 es la punta exterior."
    ],
    replayCounter: [
      "Move 51. Blue moves from B3 to B4, converts two pieces and restores the count to 3–7.",
      "第 51 手。蓝方 B3→B4 挑回两子，恢复到三比七。",
      "51e coup. Les bleus vont de B3 à B4, convertissent deux pions et reviennent à 3–7.",
      "Jugada 51. El azul va de B3 a B4, convierte dos fichas y pasa a 3–7."
    ],
    replayReverse: [
      "Move 67. Blue reaches nine pieces and takes over the chase.",
      "第 67 手。蓝方变为九子方，接手赶牛。",
      "67e coup. Les bleus atteignent neuf pions et prennent la relève dans la poursuite.",
      "Jugada 67. El azul llega a nueve fichas y pasa a dirigir la persecución."
    ],
    replayWin: [
      "Move 99. Blue moves from E3 to F2 and closes the last exit. Red’s lone piece at G3 is trapped.",
      "第 99 手。蓝方 E3→F2 封住最后出口，红方单子被困在 G3。",
      "99e coup. Les bleus vont de E3 à F2 et ferment la dernière issue. Le dernier pion rouge est bloqué en G3.",
      "Jugada 99. El azul va de E3 a F2 y cierra la última salida. La última ficha roja queda atrapada en G3."
    ],
    fullReplay: ["All 99 moves", "查看全部 99 手", "Voir les 99 coups", "Ver las 99 jugadas"],
    legalMove: ["Move", "走法", "Coup", "Movimiento"],
    side: ["Side", "行棋方", "Camp", "Bando"],
    score: ["Blue : Red", "蓝方 : 红方", "Bleus : Rouges", "Azul : Rojo"],
    comebackLead: [
      "Never underestimate your opponent.",
      "任何时候，都不要低估你的对手。",
      "Ne sous-estimez jamais votre adversaire.",
      "Nunca subestimes a tu rival."
    ],
    comebackOdds: [
      "Nine pieces are no guarantee of victory. Even a single piece can turn the game around.",
      "九子在手，未必胜券在握。一子尚存，仍有逆转乾坤之机。",
      "Neuf pions ne garantissent pas la victoire. Un seul pion peut encore renverser la partie.",
      "Tener nueve fichas no garantiza la victoria. Una sola ficha aún puede dar la vuelta a la partida."
    ],
    comebackTurn: [
      "One misstep can wipe out a commanding lead. One well-timed counterattack can change the whole game.",
      "一步失算，可能让绝对优势化为乌有；一次正确的反击，也可能彻底改变棋局。",
      "Une erreur peut anéantir un avantage écrasant. Une riposte au bon moment peut changer toute la partie.",
      "Un error puede borrar una ventaja abrumadora. Un contraataque a tiempo puede cambiar toda la partida."
    ],
    comebackClose: [
      "Stay humble when ahead and keep fighting when behind. The result is undecided until the game is over.",
      "强而不骄，弱而不弃。棋局未终，胜负未定。",
      "Gardez la tête froide quand vous menez et persévérez quand vous êtes en difficulté. Tant que la partie continue, tout reste possible.",
      "Mantén la humildad cuando vas por delante y no te rindas cuando vas por detrás. Hasta el final, la partida sigue abierta."
    ],
    blueChase: ["Blue is chasing", "蓝方赶牛", "Les bleus mènent la poursuite", "El azul dirige la persecución"],
    redChase: ["Red is chasing", "红方赶牛", "Les rouges mènent la poursuite", "El rojo dirige la persecución"],
    blueRelief: ["Make way · Blue moves", "让路 · 蓝方移子", "Passage à dégager · Les bleus jouent", "Abrir paso · Mueve el azul"],
    redRelief: ["Make way · Red moves", "让路 · 红方移子", "Passage à dégager · Les rouges jouent", "Abrir paso · Mueve el rojo"],
    reliefUnresolved: ["No opening found. Position under review.", "未找到让路路径，局面待复核。", "Aucun passage trouvé. Position à vérifier.", "No se ha encontrado un paso. Posición pendiente de revisión."],
    reliefSource: [
      "The make-way rule draws on childhood memories and related folk games. The shortest-path extension is an experimental proposal.",
      "让路机制依据童年记忆及相似民间棋资料实验复原。最短路径补充规则为试验提案。",
      "La règle du passage s’inspire de souvenirs d’enfance et de jeux populaires apparentés. La variante du chemin le plus court est une proposition expérimentale.",
      "La regla de abrir paso se inspira en recuerdos de infancia y juegos populares afines. La variante del camino más corto es una propuesta experimental."
    ],
    threeVersion: ["RHG-014 · Three-move candidate", "RHG-014 · 夹挑顶候选规则", "RHG-014 · Variante à trois prises", "RHG-014 · Variante de tres capturas"],
    threeReplay: [
      "RHG-014 comeback with the push rule. The original 99-ply record above uses the earlier pinch-and-split rules.",
      "此逆转棋谱采用 RHG-014 顶子规则。上方原 99 手棋谱采用旧版夹挑规则。",
      "Remontée RHG-014 avec la poussée. La partie en 99 coups ci-dessus suit les anciennes règles.",
      "Remontada RHG-014 con empuje. La partida de 99 jugadas anterior sigue las reglas antiguas."
    ],
    threeRules: [
      "Push: your moved piece and an adjacent ally must be consecutive in a straight line with an opposing piece at one end. Both links must be drawn. Check every direction from the moved piece, convert each target once and do not chain conversions.",
      "顶子：刚移动的棋子和相邻己子必须连续，与位于一端的敌子共线；两段均须有实际棋线。一次检查各方向，每枚敌子只转换一次，不连锁。",
      "Poussée : le pion déplacé et un allié adjacent doivent se suivre en ligne droite avec un adversaire à une extrémité. Les deux traits doivent être tracés. Vérifiez toutes les directions, convertissez chaque cible une seule fois et sans enchaînement.",
      "Empuje: la ficha movida y una aliada adyacente deben quedar seguidas en línea recta con una rival en un extremo. Ambos tramos deben estar trazados. Revisa todas las direcciones y convierte cada objetivo una vez, sin reacciones en cadena."
    ],
    threeSource: [
      "Related source: Tancheng County Gazetteer, §8. The candidate also draws on memories from Xiazhang, Tai’an; the digital details are experimental.",
      "相似民间棋资料：《郯城县志》第八节。候选规则另参考泰安夏张童年记忆，数字版细节为实验复原。",
      "Source apparentée : chronique du district de Tancheng, §8. La variante s’inspire aussi de souvenirs de Xiazhang (Tai’an) ; les détails numériques sont expérimentaux.",
      "Fuente afín: crónica del distrito de Tancheng, §8. La variante también se inspira en recuerdos de Xiazhang (Tai’an); los detalles digitales son experimentales."
    ],
    herdRules: [
      "Move along a line to an adjacent empty point. Pinch one opposing piece between two of yours or move between two opposing pieces to convert them. The last opposing piece is protected. The pen opens when either side has only one piece. Trap the last opposing piece at the far tip of the pen to win. If the last piece is blocked away from the tip, the stronger side must move along a line to free it in one move when possible. The experimental extension uses the shortest sequence of opening moves. The lone piece then plays normally and can counterattack. The chase ends when both sides again have several pieces. Other stalemates and threefold repetition are draws.",
      "沿线走到相邻空点。把一枚对方棋子夹在两枚己方棋子之间，或走到两枚对方棋子之间，可将其转换为己方棋子。对方最后一子受保护。任一方只剩一子时开放牛蛋。将对方最后一子困在牛蛋最外尖角即可获胜。最后一子若在尖角以外被堵，由优势方沿连线让路，优先一步打开。无法一步打开时，预览采用所需步数最少的连续让路，作为实验提案。打开后由单子方正常走棋，仍可夹挑反击。双方恢复多子时退出赶牛阶段。其他僵局或三次重复判和。",
      "Suivez un trait jusqu’à une intersection libre adjacente. Convertissez un pion adverse en le prenant entre deux des vôtres, ou deux pions adverses en vous plaçant entre eux. Le dernier pion adverse est protégé. L’enclos s’ouvre dès qu’un camp n’a plus qu’un pion. Pour gagner, coincez le dernier pion adverse à la pointe extérieure de l’enclos. Si le dernier pion est bloqué ailleurs, le camp majoritaire doit lui ouvrir un passage en suivant un trait, en un coup si possible. La variante expérimentale impose la séquence de dégagement la plus courte. Le dernier pion reprend alors son tour et peut riposter. La poursuite cesse dès que les deux camps disposent de plusieurs pions. Les autres blocages et la troisième répétition donnent un match nul.",
      "Sigue una línea hasta un punto libre adyacente. Convierte una ficha rival al aprisionarla entre dos tuyas, o dos fichas rivales al situarte entre ellas. La última ficha rival está protegida. El corral se abre cuando un bando se queda con una sola ficha. Para ganar, atrapa la última ficha rival en la punta exterior del corral. Si la última ficha queda bloqueada fuera de la punta, el bando con más fichas debe abrirle paso por una línea, en una jugada si es posible. La variante experimental usa la secuencia de apertura más corta. Después, la ficha solitaria vuelve a jugar y puede contraatacar. La persecución termina cuando ambos bandos vuelven a tener varias fichas. Los demás bloqueos y la triple repetición producen un empate."
    ]
  };

  // web/three-move-record.mjs
  var threeMoveComeback = [
    [0, 6],
    [24, 19],
    [6, 12],
    [21, 16],
    [1, 6],
    [19, 18],
    [3, 8],
    [6, 7],
    [8, 3],
    [7, 8],
    [2, 1],
    [12, 13],
    [1, 6],
    [20, 21],
    [6, 12],
    [18, 14],
    [8, 9],
    [13, 8],
    [14, 13],
    [16, 11],
    [9, 14],
    [23, 24],
    [14, 18],
    [22, 23],
    [12, 16],
    [13, 12],
    [11, 6],
    [12, 11],
    [6, 12],
    [18, 13],
    [16, 22],
    [3, 2],
    [22, 18],
    [4, 3],
    [18, 14],
    [11, 16],
    [23, 18],
    [3, 4],
    [21, 20],
    [2, 7],
    [8, 9],
    [7, 8],
    [14, 19],
    [8, 14],
    [16, 17],
    [4, 8],
    [24, 23],
    [8, 7],
    [23, 24],
    [17, 22],
    [20, 21],
    [18, 23],
    [19, 18],
    [21, 20],
    [12, 8],
    [20, 16],
    [8, 2],
    [16, 21],
    [2, 3],
    [21, 16],
    [14, 26],
    [16, 17],
    [18, 14],
    [17, 18],
    [7, 8],
    [18, 19],
    [8, 12],
    [19, 18],
    [26, 28],
    [12, 8],
    [28, 25],
    [3, 4],
    [25, 26],
    [22, 16],
    [26, 25],
    [8, 2],
    [25, 28],
    [16, 12],
    [28, 26],
    [2, 1],
    [26, 28],
    [12, 6],
    [28, 27],
    [1, 2],
    [27, 26],
    [14, 27],
    [26, 25],
    [6, 0],
    [25, 14],
    [2, 3],
    [14, 8],
    [18, 14],
    [3, 2],
    [23, 18],
    [2, 6],
    [8, 12],
    [6, 7],
    [24, 19],
    [7, 8],
    [19, 24],
    [4, 3],
    [27, 26],
    [3, 2],
    [26, 25],
    [2, 6],
    [24, 23],
    [6, 7],
    [18, 19],
    [12, 18],
    [25, 26],
    [7, 2],
    [26, 28],
    [23, 24],
    [28, 26],
    [2, 7],
    [26, 27],
    [0, 6],
    [13, 12],
    [8, 13],
    [6, 11],
    [12, 17],
    [11, 12],
    [13, 8],
    [12, 13],
    [7, 12],
    [17, 16],
    [24, 23],
    [16, 11],
    [19, 24],
    [11, 16],
    [27, 26],
    [12, 17],
    [13, 12],
    [17, 22],
    [26, 28],
    [22, 17],
    [23, 22],
    [16, 21],
    [18, 19],
    [21, 16],
    [19, 18],
    [16, 20],
    [18, 13],
    [20, 15],
    [22, 18],
    [15, 16],
    [28, 25],
    [16, 11],
    [9, 4],
    [11, 6],
    [18, 23],
    [6, 1],
    [14, 26],
    [1, 6],
    [12, 11],
    [6, 12],
    [17, 18],
    [11, 10],
    [8, 9],
    [10, 5],
    [18, 19],
    [5, 6],
    [26, 27],
    [6, 2],
    [4, 8],
    [2, 3],
    [24, 18],
    [3, 2],
    [27, 28],
    [2, 3],
    [9, 4],
    [3, 2],
    [18, 14],
    [2, 1],
    [19, 18],
    [1, 0],
    [14, 19],
    [0, 1],
    [4, 3],
    [1, 6],
    [25, 26],
    [6, 0],
    [12, 11],
    [0, 5],
    [26, 25],
    [5, 6],
    [3, 2],
    [6, 12],
    [19, 24],
    [13, 14],
    [8, 13],
    [25, 26],
    [13, 8],
    [26, 25],
    [24, 19],
    [28, 27],
    [18, 24],
    [25, 26],
    [8, 13],
    [27, 28],
    [2, 6],
    [28, 27],
    [14, 25],
    [27, 14],
    [12, 18],
    [26, 28],
    [6, 5],
    [28, 27],
    [5, 10],
    [27, 28],
    [14, 27],
    [28, 26],
    [19, 14],
    [27, 28],
    [14, 27]
  ];

  // web/comeback-record.mjs
  var comeback = [
    [2, 7],
    [21, 16],
    [1, 2],
    [22, 21],
    [0, 6],
    [16, 17],
    [6, 1],
    [24, 18],
    [7, 12],
    [18, 14],
    [2, 8],
    [17, 16],
    [1, 2],
    [23, 22],
    [2, 7],
    [14, 19],
    [12, 6],
    [22, 18],
    [6, 10],
    [21, 22],
    [8, 14],
    [18, 24],
    [14, 9],
    [22, 18],
    [7, 12],
    [20, 15],
    [10, 11],
    [15, 20],
    [11, 10],
    [18, 14],
    [10, 5],
    [14, 8],
    [3, 2],
    [19, 14],
    [5, 10],
    [4, 3],
    [2, 7],
    [8, 2],
    [10, 5],
    [14, 25],
    [5, 0],
    [16, 22],
    [0, 5],
    [9, 14],
    [5, 0],
    [22, 18],
    [0, 6],
    [14, 26],
    [6, 11],
    [3, 8],
    [11, 16],
    [2, 3],
    [12, 17],
    [25, 28],
    [20, 15],
    [26, 27],
    [16, 20],
    [18, 13],
    [17, 18],
    [3, 2],
    [20, 21],
    [28, 26],
    [18, 14],
    [24, 18],
    [15, 20],
    [2, 6],
    [8, 12],
    [7, 8],
    [12, 16],
    [8, 7],
    [14, 25],
    [7, 2],
    [27, 14],
    [2, 7],
    [14, 9],
    [7, 8],
    [13, 14],
    [8, 4],
    [16, 15],
    [4, 3],
    [15, 16],
    [3, 8],
    [14, 27],
    [8, 14],
    [16, 15],
    [25, 28],
    [6, 5],
    [14, 13],
    [21, 22],
    [28, 25],
    [9, 14],
    [13, 8],
    [14, 9],
    [8, 14],
    [9, 8],
    [18, 13],
    [8, 12],
    [25, 28],
    [14, 25]
  ];

  // web/gomoku/engine.mjs
  var N = 15;
  var newBoard = () => Array(N * N).fill(0);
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
  function play(b, i, p) {
    if (!Number.isInteger(i) || i < 0 || i >= 225 || b[i] || ![1, 2].includes(p) || b.some((v, j) => v && line(b, j).length)) return null;
    const next = b.slice();
    next[i] = p;
    const win = line(next, i);
    return { board: next, win, draw: !win.length && next.every(Boolean), turn: 3 - p };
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
      for (let start2 = -4; start2 <= 0; start2++) {
        let stones = 0, valid = true;
        for (let k = start2; k < start2 + 5; k++) {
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
      let count2 = 1, open = 0;
      for (const sign of [-1, 1]) {
        let X = x + sign * dx, Y = y + sign * dy;
        while (inside(X, Y) && b[Y * N + X] === p) {
          count2++;
          X += sign * dx;
          Y += sign * dy;
        }
        if (inside(X, Y) && !b[Y * N + X]) open++;
      }
      if (open === 2 && count2 === 4) best = Math.max(best, 3e4);
      if (open === 2 && count2 === 3) best = Math.max(best, 1800);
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
  function choose2(b, p, level = 2, rng = Math.random) {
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
      let score2 = worst + s * 0.15;
      if (score2 > best) {
        best = score2;
        move = i;
      }
    }
    return move;
  }

  // web/gomoku/lessons.mjs
  var at = (x, y) => y * 15 + x;
  var make = (id, black, white, goal) => ({ id, black: black.map((p) => at(...p)), white: white.map((p) => at(...p)), goal });
  var lessons2 = [make("five", [[3, 7], [4, 7], [5, 7], [6, 7]], [[2, 7]], "win"), make("block", [[7, 6], [8, 8]], [[3, 7], [4, 7], [5, 7], [6, 7]], "block"), make("three", [[5, 7], [6, 7]], [[2, 7]], "three"), make("four", [[5, 7], [6, 7], [7, 7]], [], "four"), make("gap", [[3, 7], [4, 7], [6, 7], [7, 7]], [], "win"), make("fork", [[5, 7], [6, 7], [8, 7], [7, 5], [7, 6], [7, 8]], [[4, 7], [7, 4]], "fork")];
  lessons2[1].black.push(at(2, 7));
  function setup(l) {
    const b = newBoard();
    for (const i of l.black) b[i] = 1;
    for (const i of l.white) b[i] = 2;
    return b;
  }
  function assess(l, i) {
    const b = setup(l), r = play(b, i, 1);
    if (!r) return false;
    const w = winningMoves(r.board, 1);
    switch (l.goal) {
      case "win":
        return !!r.win.length;
      case "block":
        return winningMoves(b, 2).includes(i) && !winningMoves(r.board, 2).length;
      case "three":
        return [at(4, 7), at(7, 7)].includes(i);
      case "four":
        return w.length >= 2;
      case "fork":
        return i === at(7, 7) && w.includes(at(9, 7)) && w.includes(at(7, 9));
      default:
        return false;
    }
  }
  function answers(l) {
    return setup(l).flatMap((v, i) => !v && assess(l, i) ? [i] : []);
  }

  // web/gomoku/language.mjs
  var copy2 = {
    duel: ["Two players", "双人对战", "Deux joueurs", "Dos jugadores"],
    ai: ["Play computer", "人机对战", "Contre l’ordinateur", "Contra la máquina"],
    easy: ["Easy", "初级", "Facile", "Fácil"],
    normal: ["Normal", "中级", "Normal", "Normal"],
    advanced: ["Advanced", "高级", "Avancé", "Avanzado"],
    blackTurn: ["Black to move", "黑方走棋", "Aux noirs de jouer", "Turno de negras"],
    whiteTurn: ["White to move", "白方走棋", "Aux blancs de jouer", "Turno de blancas"],
    blackWin: ["Black wins!", "黑方获胜！", "Les noirs gagnent !", "¡Ganan las negras!"],
    whiteWin: ["White wins!", "白方获胜！", "Les blancs gagnent !", "¡Ganan las blancas!"],
    draw: ["Draw", "和棋", "Match nul", "Empate"],
    undo: ["Undo", "悔棋", "Annuler", "Deshacer"],
    reset: ["Restart", "重新开局", "Recommencer", "Reiniciar"],
    rules: ["Black plays first. Place a stone on an empty intersection. Five or more consecutive stones horizontally, vertically or diagonally win. A full board with no winner is a draw. There are no forbidden moves.", "黑方先行，在空交叉点落子。横、竖或斜方向连续五子或以上获胜。满盘且无胜者为和棋。不设禁手。", "Les noirs commencent. Posez une pierre sur une intersection libre. Cinq pierres consécutives ou plus à l’horizontale, à la verticale ou en diagonale donnent la victoire. Si le plateau est plein sans vainqueur, la partie est nulle. Aucun coup interdit.", "Las negras empiezan. Coloca una ficha en una intersección libre. Alinear cinco o más fichas en horizontal, vertical o diagonal da la victoria. Si se llena el tablero sin ganador, hay empate. No hay jugadas prohibidas."],
    backPlay: ["Back to RUNLU PLAY", "返回润庐游戏天地", "Retour aux jeux RUNLU", "Volver a Juegos RUNLU"],
    teach: ["Interactive lessons", "互动教学", "Leçons interactives", "Lecciones interactivas"],
    teachIntro: ["Try a tactical position on the board. Your current game is saved while you learn.", "在棋盘上亲自练习战术，学习期间保留当前对局。", "Exercez-vous sur le plateau. Votre partie reste en mémoire pendant la leçon.", "Practica en el tablero. Tu partida se conserva durante la lección."],
    start: ["Start lesson", "开始教学", "Commencer", "Comenzar"],
    resume: ["Return to game", "返回对局", "Retour à la partie", "Volver a la partida"],
    hint: ["Hint", "提示", "Indice", "Pista"],
    retry: ["Retry", "重试", "Réessayer", "Reintentar"],
    next: ["Next lesson", "下一课", "Leçon suivante", "Siguiente lección"],
    correct: ["Correct!", "正确！", "Bravo !", "¡Correcto!"],
    wrong: ["Try another empty intersection.", "再试一个空交叉点。", "Essayez une autre intersection libre.", "Prueba otra intersección libre."],
    hinted: ["Hint: look for the marked intersection.", "提示：观察棋盘上的标记。", "Indice : observez le point marqué.", "Pista: observa el punto marcado."],
    title: ["RUNLU GOMOKU", "RUNLU GOMOKU · 五子棋", "RUNLU GOMOKU", "RUNLU GOMOKU"],
    motto: ["Place one stone. Consider the whole board.", "落一子，思全局。", "Posez une pierre. Pensez à tout le plateau.", "Coloca una ficha. Piensa en todo el tablero."],
    philosophy1: ["Look beyond the immediate gain. Keep your longer plan in mind.", "不因眼前之利，而忘长远之谋。", "Voyez au-delà du gain immédiat. Gardez votre stratégie à long terme en vue.", "Mira más allá de la ventaja inmediata. Ten presente tu plan a largo plazo."],
    philosophy2: ["A gain or loss in one corner need not decide the whole game.", "不因一处得失，而失全局之势。", "Un gain ou une perte dans un coin ne doit pas vous faire perdre de vue toute la partie.", "Una ganancia o pérdida en un rincón no debe hacerte perder de vista el conjunto."],
    philosophy3: ["Plan before you move. Read what the smallest change reveals.", "谋定而后动，见微而知著。", "Réfléchissez avant de jouer. Un détail peut révéler la suite.", "Traza un plan antes de mover. Un detalle puede revelar lo que viene."],
    edition: ["Game 03 · Heritage Games", "GAME 03 · 润庐民间棋", "Jeu 03 · Jeux du patrimoine", "Juego 03 · Juegos tradicionales"],
    catalogTitle: ["Gomoku", "五子棋", "Gomoku", "Gomoku"],
    catalogSummary: ["Plan ahead on a 15×15 board. Play together or face the computer.", "在 15×15 棋盘上谋划全局，双人对弈或挑战电脑。", "Anticipez sur un plateau de 15 × 15. Jouez à deux ou contre l’ordinateur.", "Anticípate en un tablero de 15 × 15. Juega en pareja o contra el ordenador."],
    backHeritage: ["Heritage Games", "返回润庐民间棋", "Jeux du patrimoine", "Juegos tradicionales"],
    mode: ["Mode", "对战模式", "Mode", "Modo"],
    level: ["Difficulty", "难度", "Difficulté", "Dificultad"],
    side: ["Your colour", "你执", "Votre couleur", "Tu color"],
    black: ["Black", "黑棋", "Noirs", "Negras"],
    white: ["White", "白棋", "Blancs", "Blancas"],
    empty: ["Empty", "空点", "Libre", "Libre"],
    coordinates: ["Show coordinates", "显示棋盘坐标", "Afficher les coordonnées", "Mostrar coordenadas"],
    confirmation: ["Confirm each move", "落子前确认", "Confirmer chaque coup", "Confirmar cada jugada"],
    place: ["Place stone", "确认落子", "Poser la pierre", "Colocar ficha"],
    cancel: ["Cancel selection", "取消选点", "Annuler la sélection", "Cancelar selección"],
    thinking: ["Computer thinking…", "电脑思考中…", "L’ordinateur réfléchit…", "La máquina está pensando…"],
    board: ["Gomoku board", "五子棋棋盘", "Plateau de gomoku", "Tablero de gomoku"],
    guide: ["Tap an intersection. With a keyboard, use arrow keys and Enter.", "轻点棋盘交叉点。用键盘时，按方向键移动，回车选点。", "Touchez une intersection. Au clavier, utilisez les flèches et Entrée.", "Toca una intersección. Con el teclado, usa las flechas y Enter."],
    chooseLesson: ["Choose a lesson", "选择课程", "Choisir une leçon", "Elegir una lección"],
    boot: ["Loading the game…", "正在加载游戏…", "Chargement du jeu…", "Cargando el juego…"],
    failure: ["The game could not start. Reload this page to try again.", "游戏未能启动，请重新载入本页。", "Le jeu n’a pas pu démarrer. Rechargez cette page.", "No se pudo iniciar el juego. Vuelve a cargar esta página."],
    computerError: ["The computer could not move. Restart or change the difficulty to retry.", "电脑未能落子。请重开或切换难度重试。", "L’ordinateur n’a pas pu jouer. Recommencez ou changez la difficulté.", "La máquina no pudo jugar. Reinicia o cambia la dificultad."],
    rulesTitle: ["Rules", "规则", "Règles", "Reglas"],
    javascript: ["Enable JavaScript to play.", "启用 JavaScript 后即可玩。", "Activez JavaScript pour jouer.", "Activa JavaScript para jugar."]
  };
  var lessonTitles = [
    ["Complete five", "连五取胜", "Aligner cinq", "Alinear cinco"],
    ["Block a four", "封堵冲四", "Bloquer quatre", "Bloquear cuatro"],
    ["Open three", "活三", "Trois ouvert", "Tres abierto"],
    ["Open four", "活四", "Quatre ouvert", "Cuatro abierto"],
    ["Broken four", "间隔四子", "Quatre interrompu", "Cuatro discontinuo"],
    ["Double threat", "双重威胁", "Double menace", "Doble amenaza"]
  ];
  var lessonPrompts = [
    ["Black to move: complete five in a row.", "黑方落子：连成五子。", "Noirs : alignez cinq pierres.", "Negras: alinea cinco fichas."],
    ["Black to move: stop White winning next turn.", "黑方落子：阻止白方下一手获胜。", "Noirs : empêchez les blancs de gagner au prochain coup.", "Negras: impide que las blancas ganen en el próximo turno."],
    ["Black to move: form three consecutive stones with both ends open.", "黑方落子：形成两端均为空的连续三子。", "Noirs : formez trois pierres consécutives aux deux extrémités libres.", "Negras: forma tres fichas seguidas con ambos extremos libres."],
    ["Black to move: create two immediate winning points.", "黑方落子：创造两个即时获胜点。", "Noirs : créez deux points de victoire immédiate.", "Negras: crea dos puntos de victoria inmediata."],
    ["Black to move: fill the gap to win.", "黑方落子：填补空隙并获胜。", "Noirs : comblez le vide pour gagner.", "Negras: rellena el hueco para ganar."],
    ["Black to move: create winning points in two directions.", "黑方落子：在两个方向创造获胜点。", "Noirs : créez des points de victoire dans deux directions.", "Negras: crea puntos de victoria en dos direcciones."]
  ];

  // bridge.mjs
  var pointGrid = Array.from({ length: 225 }, (_, i) => [20 + 20 * (i % 15), 20 + 20 * Math.floor(i / 15)]);
  var gridEdges = Array.from({ length: 15 }, (_, i) => [[15 * i, 15 * i + 14], [i, 210 + i]]).flat();
  var tiles = {
    block: { points: [[100, 70], [280, 70], [190, 160], [100, 250], [280, 250]], edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [2, 4], [3, 4]], width: 380, height: 320, title: copy.block, rules: copy.blockRules },
    herd: { points: Array.from({ length: 25 }, (_, i) => [34 + i % 5 * 50, 60 + Math.floor(i / 5) * 50]).concat([[284, 110], [284, 160], [284, 210], [334, 160]]), edges, width: 380, height: 320, title: copy.herd, rules: copy.herdRules },
    gomoku: { points: pointGrid, edges: gridEdges, width: 320, height: 320, title: copy2.catalogTitle, rules: copy2.rules }
  };
  function start(kind, rules) {
    return kind === "gomoku" ? { board: newBoard(), turn: 1, win: [], draw: false } : kind === "block" ? blockStart() : herdStart(rules);
  }
  function status(kind, history) {
    const state = history[history.length - 1];
    if (kind === "gomoku") return state.win.length ? 3 - state.turn : state.draw ? 0 : null;
    return outcome(history, kind === "herd");
  }
  function apply2(kind, state, move) {
    if (kind === "gomoku") return play(state.board, move[0], state.turn);
    if (!moves(state, kind === "herd").some((m) => m.length === move.length && m.every((v, i) => move[i] === v))) return null;
    return apply(state, move, kind === "herd");
  }
  function replay(kind, moves2, rules) {
    const history = [start(kind, rules)];
    for (const move of moves2) {
      if (status(kind, history) !== null) throw Error("Move after terminal state");
      const next = apply2(kind, history[history.length - 1], move);
      if (!next) throw Error("Illegal move in replay");
      history.push(next);
    }
    return history;
  }
  function snapshot(kind, history, last, allowed) {
    var _a, _b, _c, _d, _e, _f;
    const state = history[history.length - 1];
    const result = status(kind, history);
    const turn = kind === "herd" ? herdTurn(state) : null;
    const board = (_a = state.board) != null ? _a : state.b;
    const legal = result !== null ? [] : kind === "gomoku" ? board.flatMap((value, i) => value ? [] : [[i]]) : moves(state, kind === "herd");
    return {
      board,
      actor: (_c = (_b = turn == null ? void 0 : turn.actor) != null ? _b : state.turn) != null ? _c : state.t,
      phase: (_d = turn == null ? void 0 : turn.kind) != null ? _d : "normal",
      chaser: kind === "herd" ? herdChaser(state) : 0,
      result,
      legal: allowed != null ? allowed : legal,
      last: (_e = last == null ? void 0 : last[last.length - 1]) != null ? _e : null,
      win: (_f = state.win) != null ? _f : []
    };
  }
  function lesson(kind, index, move) {
    var _a;
    if (kind === "gomoku") {
      const exercise2 = lessons2[index];
      const state = { ...start(kind), board: setup(exercise2) };
      const allowed = answers(exercise2).map((i) => [i]);
      const correct2 = move != null && assess(exercise2, move[0]);
      return { correct: correct2, hints: allowed, snapshot: snapshot(
        kind,
        [correct2 ? apply2(kind, state, move) : state],
        correct2 ? move : null,
        correct2 ? [] : null
      ) };
    }
    const exercise = (_a = lessons[kind][index]) != null ? _a : kind === "herd" ? threeMoveLessons[index - lessons.herd.length] : void 0;
    const correct = move != null && exercise.m.every((v, i) => v === move[i]);
    return { correct, hints: [exercise.m], snapshot: snapshot(
      kind,
      correct ? [exercise.s, apply2(kind, exercise.s, move)] : [exercise.s],
      correct ? move : null,
      correct ? [] : null
    ) };
  }
  var fallbackTitles = [
    ["Move to the centre", "走到中央", "Aller au centre", "Ir al centro"],
    ["Move along the edge", "沿边走棋", "Suivre le bord", "Seguir el borde"]
  ];
  var herdTitles = [
    ["Opening move", "第一步", "Premier coup", "Primer movimiento"],
    ["Pinch", "夹子", "Encadrer un pion", "Aprisionar una ficha"],
    ["Split", "挑子", "Séparer deux pions", "Separar dos fichas"],
    ["Trap at the tip", "尖角围堵", "Bloquer à la pointe", "Bloquear en la punta"]
  ];
  function catalog() {
    for (const [kind, tile] of Object.entries(tiles)) {
      tile.lessons = kind === "gomoku" ? lessonTitles.map((title, i) => ({ title, prompt: lessonPrompts[i], feedback: copy2.correct })) : (kind === "herd" ? [...lessons.herd, ...threeMoveLessons] : lessons[kind]).map((entry, i) => {
        var _a, _b;
        return {
          title: (_a = entry.title) != null ? _a : (kind === "block" ? fallbackTitles : herdTitles)[i],
          prompt: entry.text,
          feedback: (_b = entry.feedback) != null ? _b : copy.correct
        };
      });
    }
    return {
      games: tiles,
      comeback,
      threeMoveComeback,
      heritage: [copy.philosophy, copy.philosophyLasting, copy.philosophyPractice, copy.philosophyWelcome],
      herdPhilosophy: [copy.comebackLead, copy.comebackOdds, copy.comebackTurn, copy.comebackClose],
      gomokuPhilosophy: [copy2.motto, copy2.philosophy1, copy2.philosophy2, copy2.philosophy3],
      experimental: copy.experimental,
      herdCandidate: [copy.threeVersion, copy.threeRules, copy.threeSource],
      reliefSource: copy.reliefSource
    };
  }
  globalThis.runluHeritage = (input) => {
    const { op, game, moves: moves2 = [], move, level, index, rules } = JSON.parse(input);
    if (op === "catalog") return JSON.stringify(catalog());
    if (!Object.prototype.hasOwnProperty.call(tiles, game)) throw Error("Unknown game");
    if (op === "lesson") return JSON.stringify(lesson(game, index, move));
    const history = replay(game, moves2, rules);
    const state = history[history.length - 1];
    if (op === "position") return JSON.stringify(snapshot(game, history, moves2[moves2.length - 1]));
    if (status(game, history) !== null) throw Error("Game is over");
    if (op === "apply") return JSON.stringify(snapshot(game, replay(game, moves2.concat([move]), rules), move));
    if (op === "ai") {
      const pick = game === "gomoku" ? [choose2(state.board, state.turn, level)] : choose(state, { herd: game === "herd", level: ["easy", "normal", "master"][level - 1] });
      if (!pick || pick[0] < 0) return "null";
      return JSON.stringify(pick);
    }
    throw Error("Unsupported operation");
  };
})();
