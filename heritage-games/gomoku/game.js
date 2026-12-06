(() => {
  // engine.mjs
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

  // lessons.mjs
  var at = (x, y) => y * 15 + x;
  var make = (id, black, white, goal) => ({ id, black: black.map((p) => at(...p)), white: white.map((p) => at(...p)), goal });
  var lessons = [make("five", [[3, 7], [4, 7], [5, 7], [6, 7]], [[2, 7]], "win"), make("block", [[7, 6], [8, 8]], [[3, 7], [4, 7], [5, 7], [6, 7]], "block"), make("three", [[5, 7], [6, 7]], [[2, 7]], "three"), make("four", [[5, 7], [6, 7], [7, 7]], [], "four"), make("gap", [[3, 7], [4, 7], [6, 7], [7, 7]], [], "win"), make("fork", [[5, 7], [6, 7], [8, 7], [7, 5], [7, 6], [7, 8]], [[4, 7], [7, 4]], "fork")];
  lessons[1].black.push(at(2, 7));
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

  // board.mjs
  var inset = 20;
  var step = 20;
  var size = inset * 2 + (N - 1) * step;
  var point = (i) => [inset + i % N * step, inset + Math.floor(i / N) * step];
  var coordinate = (i) => String.fromCharCode(65 + i % N) + (Math.floor(i / N) + 1);
  function intersection(x, y) {
    const col = Math.round((x - inset) / step);
    const row = Math.round((y - inset) / step);
    if (col < 0 || row < 0 || col >= N || row >= N) return -1;
    return row * N + col;
  }

  // language.mjs
  var locales = ["en", "zh", "fr", "es"];
  var copy = {
    duel: ["Two players", "\u53CC\u4EBA\u5BF9\u6218", "Deux joueurs", "Dos jugadores"],
    ai: ["Play computer", "\u4EBA\u673A\u5BF9\u6218", "Contre l\u2019ordinateur", "Contra la m\xE1quina"],
    easy: ["Easy", "\u521D\u7EA7", "Facile", "F\xE1cil"],
    normal: ["Normal", "\u4E2D\u7EA7", "Normal", "Normal"],
    advanced: ["Advanced", "\u9AD8\u7EA7", "Avanc\xE9", "Avanzado"],
    blackTurn: ["Black to move", "\u9ED1\u65B9\u8D70\u68CB", "Aux noirs de jouer", "Turno de negras"],
    whiteTurn: ["White to move", "\u767D\u65B9\u8D70\u68CB", "Aux blancs de jouer", "Turno de blancas"],
    blackWin: ["Black wins!", "\u9ED1\u65B9\u83B7\u80DC\uFF01", "Les noirs gagnent !", "\xA1Ganan las negras!"],
    whiteWin: ["White wins!", "\u767D\u65B9\u83B7\u80DC\uFF01", "Les blancs gagnent !", "\xA1Ganan las blancas!"],
    draw: ["Draw", "\u548C\u68CB", "Match nul", "Empate"],
    undo: ["Undo", "\u6094\u68CB", "Annuler", "Deshacer"],
    reset: ["Restart", "\u91CD\u65B0\u5F00\u5C40", "Recommencer", "Reiniciar"],
    rules: ["Black plays first. Place a stone on an empty intersection. Five or more consecutive stones horizontally, vertically or diagonally win. A full board with no winner is a draw. There are no forbidden moves.", "\u9ED1\u65B9\u5148\u884C\uFF0C\u5728\u7A7A\u4EA4\u53C9\u70B9\u843D\u5B50\u3002\u6A2A\u3001\u7AD6\u6216\u659C\u65B9\u5411\u8FDE\u7EED\u4E94\u5B50\u6216\u4EE5\u4E0A\u83B7\u80DC\u3002\u6EE1\u76D8\u4E14\u65E0\u80DC\u8005\u4E3A\u548C\u68CB\u3002\u4E0D\u8BBE\u7981\u624B\u3002", "Les noirs commencent. Posez une pierre sur une intersection libre. Cinq pierres cons\xE9cutives ou plus \xE0 l\u2019horizontale, \xE0 la verticale ou en diagonale donnent la victoire. Si le plateau est plein sans vainqueur, la partie est nulle. Aucun coup interdit.", "Las negras empiezan. Coloca una ficha en una intersecci\xF3n libre. Alinear cinco o m\xE1s fichas en horizontal, vertical o diagonal da la victoria. Si se llena el tablero sin ganador, hay empate. No hay jugadas prohibidas."],
    backPlay: ["Back to RUNLU PLAY", "\u8FD4\u56DE\u6DA6\u5E90\u6E38\u620F\u5929\u5730", "Retour aux jeux RUNLU", "Volver a Juegos RUNLU"],
    teach: ["Interactive lessons", "\u4E92\u52A8\u6559\u5B66", "Le\xE7ons interactives", "Lecciones interactivas"],
    teachIntro: ["Try a tactical position on the board. Your current game is saved while you learn.", "\u5728\u68CB\u76D8\u4E0A\u4EB2\u81EA\u7EC3\u4E60\u6218\u672F\uFF0C\u5B66\u4E60\u671F\u95F4\u4FDD\u7559\u5F53\u524D\u5BF9\u5C40\u3002", "Exercez-vous sur le plateau. Votre partie reste en m\xE9moire pendant la le\xE7on.", "Practica en el tablero. Tu partida se conserva durante la lecci\xF3n."],
    start: ["Start lesson", "\u5F00\u59CB\u6559\u5B66", "Commencer", "Comenzar"],
    resume: ["Return to game", "\u8FD4\u56DE\u5BF9\u5C40", "Retour \xE0 la partie", "Volver a la partida"],
    hint: ["Hint", "\u63D0\u793A", "Indice", "Pista"],
    retry: ["Retry", "\u91CD\u8BD5", "R\xE9essayer", "Reintentar"],
    next: ["Next lesson", "\u4E0B\u4E00\u8BFE", "Le\xE7on suivante", "Siguiente lecci\xF3n"],
    correct: ["Correct!", "\u6B63\u786E\uFF01", "Bravo !", "\xA1Correcto!"],
    wrong: ["Try another empty intersection.", "\u518D\u8BD5\u4E00\u4E2A\u7A7A\u4EA4\u53C9\u70B9\u3002", "Essayez une autre intersection libre.", "Prueba otra intersecci\xF3n libre."],
    hinted: ["Hint: look for the marked intersection.", "\u63D0\u793A\uFF1A\u89C2\u5BDF\u68CB\u76D8\u4E0A\u7684\u6807\u8BB0\u3002", "Indice : observez le point marqu\xE9.", "Pista: observa el punto marcado."],
    title: ["RUNLU GOMOKU", "RUNLU GOMOKU \xB7 \u4E94\u5B50\u68CB", "RUNLU GOMOKU", "RUNLU GOMOKU"],
    motto: ["Place one stone. Consider the whole board.", "\u843D\u4E00\u5B50\uFF0C\u601D\u5168\u5C40\u3002", "Posez une pierre. Pensez \xE0 tout le plateau.", "Coloca una ficha. Piensa en todo el tablero."],
    philosophy1: ["Look beyond the immediate gain. Keep your longer plan in mind.", "\u4E0D\u56E0\u773C\u524D\u4E4B\u5229\uFF0C\u800C\u5FD8\u957F\u8FDC\u4E4B\u8C0B\u3002", "Voyez au-del\xE0 du gain imm\xE9diat. Gardez votre strat\xE9gie \xE0 long terme en vue.", "Mira m\xE1s all\xE1 de la ventaja inmediata. Ten presente tu plan a largo plazo."],
    philosophy2: ["A gain or loss in one corner need not decide the whole game.", "\u4E0D\u56E0\u4E00\u5904\u5F97\u5931\uFF0C\u800C\u5931\u5168\u5C40\u4E4B\u52BF\u3002", "Un gain ou une perte dans un coin ne doit pas vous faire perdre de vue toute la partie.", "Una ganancia o p\xE9rdida en un rinc\xF3n no debe hacerte perder de vista el conjunto."],
    philosophy3: ["Plan before you move. Read what the smallest change reveals.", "\u8C0B\u5B9A\u800C\u540E\u52A8\uFF0C\u89C1\u5FAE\u800C\u77E5\u8457\u3002", "R\xE9fl\xE9chissez avant de jouer. Un d\xE9tail peut r\xE9v\xE9ler la suite.", "Traza un plan antes de mover. Un detalle puede revelar lo que viene."],
    edition: ["Game 03 \xB7 Heritage Games", "GAME 03 \xB7 \u6DA6\u5E90\u6C11\u95F4\u68CB", "Jeu 03 \xB7 Jeux du patrimoine", "Juego 03 \xB7 Juegos tradicionales"],
    catalogTitle: ["Gomoku", "\u4E94\u5B50\u68CB", "Gomoku", "Gomoku"],
    catalogSummary: ["Plan ahead on a 15\xD715 board. Play together or face the computer.", "\u5728 15\xD715 \u68CB\u76D8\u4E0A\u8C0B\u5212\u5168\u5C40\uFF0C\u53CC\u4EBA\u5BF9\u5F08\u6216\u6311\u6218\u7535\u8111\u3002", "Anticipez sur un plateau de 15 \xD7 15. Jouez \xE0 deux ou contre l\u2019ordinateur.", "Antic\xEDpate en un tablero de 15 \xD7 15. Juega en pareja o contra el ordenador."],
    backHeritage: ["Heritage Games", "\u8FD4\u56DE\u6DA6\u5E90\u6C11\u95F4\u68CB", "Jeux du patrimoine", "Juegos tradicionales"],
    mode: ["Mode", "\u5BF9\u6218\u6A21\u5F0F", "Mode", "Modo"],
    level: ["Difficulty", "\u96BE\u5EA6", "Difficult\xE9", "Dificultad"],
    side: ["Your colour", "\u4F60\u6267", "Votre couleur", "Tu color"],
    black: ["Black", "\u9ED1\u68CB", "Noirs", "Negras"],
    white: ["White", "\u767D\u68CB", "Blancs", "Blancas"],
    empty: ["Empty", "\u7A7A\u70B9", "Libre", "Libre"],
    coordinates: ["Show coordinates", "\u663E\u793A\u68CB\u76D8\u5750\u6807", "Afficher les coordonn\xE9es", "Mostrar coordenadas"],
    confirmation: ["Confirm each move", "\u843D\u5B50\u524D\u786E\u8BA4", "Confirmer chaque coup", "Confirmar cada jugada"],
    place: ["Place stone", "\u786E\u8BA4\u843D\u5B50", "Poser la pierre", "Colocar ficha"],
    cancel: ["Cancel selection", "\u53D6\u6D88\u9009\u70B9", "Annuler la s\xE9lection", "Cancelar selecci\xF3n"],
    thinking: ["Computer thinking\u2026", "\u7535\u8111\u601D\u8003\u4E2D\u2026", "L\u2019ordinateur r\xE9fl\xE9chit\u2026", "La m\xE1quina est\xE1 pensando\u2026"],
    board: ["Gomoku board", "\u4E94\u5B50\u68CB\u68CB\u76D8", "Plateau de gomoku", "Tablero de gomoku"],
    guide: ["Tap an intersection. With a keyboard, use arrow keys and Enter.", "\u8F7B\u70B9\u68CB\u76D8\u4EA4\u53C9\u70B9\u3002\u7528\u952E\u76D8\u65F6\uFF0C\u6309\u65B9\u5411\u952E\u79FB\u52A8\uFF0C\u56DE\u8F66\u9009\u70B9\u3002", "Touchez une intersection. Au clavier, utilisez les fl\xE8ches et Entr\xE9e.", "Toca una intersecci\xF3n. Con el teclado, usa las flechas y Enter."],
    chooseLesson: ["Choose a lesson", "\u9009\u62E9\u8BFE\u7A0B", "Choisir une le\xE7on", "Elegir una lecci\xF3n"],
    boot: ["Loading the game\u2026", "\u6B63\u5728\u52A0\u8F7D\u6E38\u620F\u2026", "Chargement du jeu\u2026", "Cargando el juego\u2026"],
    failure: ["The game could not start. Reload this page to try again.", "\u6E38\u620F\u672A\u80FD\u542F\u52A8\uFF0C\u8BF7\u91CD\u65B0\u8F7D\u5165\u672C\u9875\u3002", "Le jeu n\u2019a pas pu d\xE9marrer. Rechargez cette page.", "No se pudo iniciar el juego. Vuelve a cargar esta p\xE1gina."],
    computerError: ["The computer could not move. Restart or change the difficulty to retry.", "\u7535\u8111\u672A\u80FD\u843D\u5B50\u3002\u8BF7\u91CD\u5F00\u6216\u5207\u6362\u96BE\u5EA6\u91CD\u8BD5\u3002", "L\u2019ordinateur n\u2019a pas pu jouer. Recommencez ou changez la difficult\xE9.", "La m\xE1quina no pudo jugar. Reinicia o cambia la dificultad."],
    rulesTitle: ["Rules", "\u89C4\u5219", "R\xE8gles", "Reglas"],
    javascript: ["Enable JavaScript to play.", "\u542F\u7528 JavaScript \u540E\u5373\u53EF\u73A9\u3002", "Activez JavaScript pour jouer.", "Activa JavaScript para jugar."]
  };
  var lessonPrompts = [
    ["Black to move: complete five in a row.", "\u9ED1\u65B9\u843D\u5B50\uFF1A\u8FDE\u6210\u4E94\u5B50\u3002", "Noirs : alignez cinq pierres.", "Negras: alinea cinco fichas."],
    ["Black to move: stop White winning next turn.", "\u9ED1\u65B9\u843D\u5B50\uFF1A\u963B\u6B62\u767D\u65B9\u4E0B\u4E00\u624B\u83B7\u80DC\u3002", "Noirs : emp\xEAchez les blancs de gagner au prochain coup.", "Negras: impide que las blancas ganen en el pr\xF3ximo turno."],
    ["Black to move: form three consecutive stones with both ends open.", "\u9ED1\u65B9\u843D\u5B50\uFF1A\u5F62\u6210\u4E24\u7AEF\u5747\u4E3A\u7A7A\u7684\u8FDE\u7EED\u4E09\u5B50\u3002", "Noirs : formez trois pierres cons\xE9cutives aux deux extr\xE9mit\xE9s libres.", "Negras: forma tres fichas seguidas con ambos extremos libres."],
    ["Black to move: create two immediate winning points.", "\u9ED1\u65B9\u843D\u5B50\uFF1A\u521B\u9020\u4E24\u4E2A\u5373\u65F6\u83B7\u80DC\u70B9\u3002", "Noirs : cr\xE9ez deux points de victoire imm\xE9diate.", "Negras: crea dos puntos de victoria inmediata."],
    ["Black to move: fill the gap to win.", "\u9ED1\u65B9\u843D\u5B50\uFF1A\u586B\u8865\u7A7A\u9699\u5E76\u83B7\u80DC\u3002", "Noirs : comblez le vide pour gagner.", "Negras: rellena el hueco para ganar."],
    ["Black to move: create winning points in two directions.", "\u9ED1\u65B9\u843D\u5B50\uFF1A\u5728\u4E24\u4E2A\u65B9\u5411\u521B\u9020\u83B7\u80DC\u70B9\u3002", "Noirs : cr\xE9ez des points de victoire dans deux directions.", "Negras: crea puntos de victoria en dos direcciones."]
  ];

  // gui.mjs
  var el = (id) => document.getElementById(id);
  var board = el("board");
  var manager = window.RUNLULanguage;
  var preferenceKey = "runlu_site_language";
  var initial = () => ({ board: newBoard(), turn: 1, win: [], draw: false });
  var language = manager ? manager.get() : "en";
  var history = [initial()];
  var activeLesson = false;
  var lessonIndex = 0;
  var lessonState;
  var feedback;
  var selected = -1;
  var cursor = 112;
  var keyboard = false;
  var task;
  var failed = false;
  var current = () => history[history.length - 1];
  var translate = (key) => copy[key][locales.indexOf(language)];
  var computer = () => el("mode").value === "ai" && current().turn !== Number(el("side").value);
  var ended = () => current().win.length || current().draw;
  function render() {
    const state = activeLesson ? lessonState : current();
    const marks = document.createDocumentFragment();
    function circle(i, radius, className) {
      const [x, y] = point(i);
      const node = document.createElementNS(board.namespaceURI, "circle");
      node.setAttribute("cx", x);
      node.setAttribute("cy", y);
      node.setAttribute("r", radius);
      node.setAttribute("class", className);
      node.setAttribute("data-point", i);
      marks.appendChild(node);
    }
    state.board.forEach((side, i) => {
      if (!side) return;
      const color = side === 1 ? "black" : "white";
      circle(i, 8.7, "stone " + color + (state.win.includes(i) ? " won" : ""));
    });
    if (activeLesson && feedback === "hinted") {
      for (const i of answers(lessons[lessonIndex])) circle(i, 6, "hint");
    }
    if (state.last !== void 0) circle(state.last, 2.3, "last");
    if (selected >= 0) circle(selected, 8.4, "selection");
    if (keyboard) circle(cursor, 5.5, "cursor");
    el("marks").textContent = "";
    el("marks").appendChild(marks);
    el("coordinates").toggleAttribute("hidden", !el("showCoordinates").checked);
    for (const id of ["mode", "reset"]) el(id).disabled = activeLesson;
    el("side").disabled = activeLesson || el("mode").value !== "ai";
    el("level").disabled = el("side").disabled;
    el("undo").disabled = activeLesson || history.length <= (el("mode").value === "ai" && el("side").value === "2" ? 2 : 1);
    el("pending").hidden = selected < 0;
    el("picked").textContent = selected < 0 ? "" : coordinate(selected);
    el("lessonPanel").hidden = !activeLesson;
    el("lessonToggle").textContent = translate(activeLesson ? "resume" : "start");
    el("lessonFeedback").textContent = feedback ? translate(feedback) : "";
    el("lessonPrompt").textContent = lessonPrompts[lessonIndex][locales.indexOf(language)];
    el("nextLesson").disabled = feedback !== "correct" || lessonIndex === lessons.length - 1;
    el("hint").disabled = feedback === "correct";
    const status = activeLesson ? "" : failed ? "computerError" : task ? "thinking" : state.win.length ? state.turn === 2 ? "blackWin" : "whiteWin" : state.draw ? "draw" : state.turn === 1 ? "blackTurn" : "whiteTurn";
    el("status").textContent = status ? translate(status) : "";
    board.setAttribute("aria-label", translate("board") + (keyboard ? " \xB7 " + coordinate(cursor) + " \xB7 " + translate(["empty", "black", "white"][state.board[cursor]]) : ""));
    if (state.last !== void 0) {
      el("lastCoordinate").textContent = coordinate(state.last);
    } else {
      el("lastCoordinate").textContent = "";
    }
  }
  function cancelTask() {
    if (!task) return;
    if (task.worker) task.worker.terminate();
    clearTimeout(task.timer);
    task = void 0;
  }
  function schedule() {
    cancelTask();
    failed = false;
    if (activeLesson || !computer() || ended()) {
      render();
      return;
    }
    const state = current();
    const level = Number(el("level").value);
    const request = {};
    task = request;
    const result = (move) => {
      if (task !== request) return;
      cancelTask();
      if (!commit(move)) {
        failed = true;
        render();
      }
    };
    const fallback = () => {
      if (task !== request) return;
      if (request.worker) request.worker.terminate();
      request.worker = void 0;
      request.timer = setTimeout(() => {
        try {
          result(choose(state.board, state.turn, level));
        } catch {
          result(-1);
        }
      }, 60);
    };
    request.timer = setTimeout(() => {
      if (task !== request) return;
      try {
        request.worker = new Worker("ai.js");
        request.worker.onmessage = (event) => result(event.data);
        request.worker.onerror = fallback;
        request.worker.postMessage({ board: state.board, side: state.turn, level });
      } catch {
        fallback();
      }
    }, 60);
    render();
  }
  function commit(i) {
    const state = current();
    const next = !ended() && play(state.board, i, state.turn);
    if (!next) return false;
    history.push({ ...next, last: i });
    selected = -1;
    schedule();
    return true;
  }
  function confirmMove(i) {
    selected = -1;
    if (activeLesson) {
      if (feedback !== "correct") {
        const lesson = lessons[lessonIndex];
        feedback = assess(lesson, i) ? "correct" : "wrong";
        if (feedback === "correct") lessonState = { ...play(lessonState.board, i, 1), last: i };
      }
      render();
    } else if (!computer()) {
      commit(i);
    }
  }
  function select(i) {
    if (i < 0 || !activeLesson && (computer() || ended()) || activeLesson && feedback === "correct") return;
    if ((activeLesson ? lessonState : current()).board[i]) return;
    if (el("confirm").checked) {
      selected = i;
      render();
    } else {
      confirmMove(i);
    }
  }
  function resetLesson() {
    lessonState = { ...initial(), board: setup(lessons[lessonIndex]) };
    selected = -1;
    feedback = void 0;
    render();
  }
  function resetGame() {
    cancelTask();
    selected = -1;
    history = [initial()];
    schedule();
  }
  function init() {
    board.addEventListener("click", (event) => {
      const rect = board.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) * size / rect.width;
      const y = (event.clientY - rect.top) * size / rect.height;
      keyboard = false;
      select(intersection(x, y));
    });
    board.addEventListener("keydown", (event) => {
      const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (keys[event.key]) {
        event.preventDefault();
        const [dx, dy] = keys[event.key];
        const clamp = (n) => Math.max(0, Math.min(N - 1, n));
        cursor = clamp(cursor % N + dx) + N * clamp(Math.floor(cursor / N) + dy);
        keyboard = true;
        render();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        select(cursor);
      }
    });
    el("mode").onchange = resetGame;
    el("side").onchange = resetGame;
    el("level").onchange = schedule;
    el("reset").onclick = resetGame;
    el("undo").onclick = () => {
      cancelTask();
      history.pop();
      while (history.length > 1 && computer()) history.pop();
      selected = -1;
      schedule();
    };
    el("showCoordinates").onchange = render;
    el("confirm").onchange = el("cancel").onclick = () => {
      selected = -1;
      render();
    };
    el("place").onclick = () => {
      if (selected >= 0) confirmMove(selected);
    };
    el("lessonToggle").onclick = () => {
      cancelTask();
      selected = -1;
      activeLesson = !activeLesson;
      if (activeLesson) resetLesson();
      else {
        feedback = void 0;
        schedule();
      }
    };
    el("lessonSelect").onchange = () => {
      lessonIndex = Number(el("lessonSelect").value);
      resetLesson();
    };
    el("retry").onclick = resetLesson;
    el("hint").onclick = () => {
      feedback = "hinted";
      render();
    };
    el("nextLesson").onclick = () => {
      lessonIndex++;
      el("lessonSelect").value = String(lessonIndex);
      resetLesson();
    };
    if (manager) {
      window.addEventListener("runlu:languagechange", ({ detail }) => {
        language = detail.language;
        render();
      });
      window.addEventListener("storage", (event) => {
        if (event.key === preferenceKey && locales.includes(event.newValue)) {
          manager.apply(event.newValue, { announce: true });
        }
      });
    }
    resetLesson();
    el("boot").hidden = true;
  }
  try {
    init();
  } catch (error) {
    const message = el("boot");
    locales.forEach((locale, i) => {
      message.dataset[locale] = copy.failure[i];
    });
    message.textContent = translate("failure");
    console.error(error);
  }
})();
