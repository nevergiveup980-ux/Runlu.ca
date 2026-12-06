export const locales = ['en', 'zh', 'fr', 'es'];

// Entries follow the same order as the RUNLU site selector.
export const copy = {
  playHub: ['Back to RUNLU PLAY', '返回润庐游戏中心', 'Retour à RUNLU PLAY', 'Volver a RUNLU PLAY'],
  back: ['Back to Heritage Games', '返回润庐民间棋', 'Retour aux jeux du patrimoine', 'Volver a Juegos tradicionales'],
  block: ['Block the Bull', '憋死牛', 'Bloquer le taureau', 'Bloquea al toro'],
  herd: ['Herd the Bull', '赶牛蛋', 'Canaliser le taureau', 'Guía al toro'],
  free: ['Play free', '免费畅玩', 'Jouer gratuitement', 'Jugar gratis'],
  blockSummary: ['Block your opponent’s last way out.', '封住对手最后一条出路。', 'Bloquez la dernière issue de votre adversaire.', 'Bloquea la última salida de tu rival.'],
  herdSummary: ['Convert pieces and trap the last opposing piece in the pen.', '转换棋子，将对方最后一子堵在牛蛋内。', 'Convertissez des pions et coincez le dernier pion adverse dans l’enclos.', 'Convierte fichas y atrapa la última ficha rival en el corral.'],
  mode: ['Mode', '模式', 'Mode', 'Modo'],
  local: ['Two players', '双人对战', 'Deux joueurs', 'Dos jugadores'],
  ai: ['Vs computer', '人机对战', 'Contre l’ordinateur', 'Contra el ordenador'],
  level: ['Difficulty', '难度', 'Difficulté', 'Dificultad'],
  easy: ['Easy', '初级', 'Facile', 'Fácil'],
  normal: ['Normal', '中级', 'Normal', 'Normal'],
  master: ['Master', '高级', 'Expert', 'Experto'],
  tutorial: ['Tutorial', '互动教学', 'Tutoriel', 'Tutorial'],
  exitTutorial: ['Exit tutorial', '退出教学', 'Quitter le tutoriel', 'Salir del tutorial'],
  next: ['Next lesson', '下一课', 'Leçon suivante', 'Siguiente lección'],
  finish: ['Finish tutorial', '完成教学', 'Terminer le tutoriel', 'Finalizar el tutorial'],
  correct: ['Correct!', '正确！', 'Bravo !', '¡Correcto!'],
  guide: ['Follow the highlighted points.', '请按提示选择金色标记的棋点。', 'Suivez les intersections surlignées.', 'Sigue los puntos resaltados.'],
  legal: ['Green points show legal moves.', '绿色棋点表示可走位置。', 'Les points verts indiquent les coups autorisés.', 'Los puntos verdes indican los movimientos válidos.'],
  undo: ['Undo', '悔棋', 'Annuler', 'Deshacer'],
  restart: ['Restart', '重新开局', 'Recommencer', 'Reiniciar'],
  rules: ['Rules', '游戏规则', 'Règles', 'Reglas'],
  board: ['Game board', '游戏棋盘', 'Plateau de jeu', 'Tablero de juego'],
  point: ['Point', '棋点', 'Intersection', 'Punto'],
  empty: ['Empty', '空位', 'Vide', 'Vacío'],
  blue: ['Blue', '蓝方', 'Bleu', 'Azul'],
  red: ['Red', '红方', 'Rouge', 'Rojo'],
  blueTurn: ['Blue to move', '蓝方走棋', 'Aux bleus de jouer', 'Turno del azul'],
  redTurn: ['Red to move', '红方走棋', 'Aux rouges de jouer', 'Turno del rojo'],
  blueWins: ['Blue wins', '蓝方获胜', 'Les bleus gagnent', 'Gana el azul'],
  redWins: ['Red wins', '红方获胜', 'Les rouges gagnent', 'Gana el rojo'],
  draw: ['Draw', '和棋', 'Match nul', 'Empate'],
  moves: ['Moves', '步数', 'Coups', 'Jugadas'],
  boot: ['The game has not started. Reload or open this page in Safari.', '游戏尚未启动。请重新载入，或在 Safari 中打开本页。', 'La partie n’a pas démarré. Rechargez ou ouvrez cette page dans Safari.', 'La partida no ha comenzado. Recarga o abre esta página en Safari.'],
  failed: ['The game could not start. Reload or open this page in Safari.', '游戏启动失败。请重新载入，或在 Safari 中打开本页。', 'Impossible de démarrer la partie. Rechargez ou ouvrez cette page dans Safari.', 'No se pudo iniciar la partida. Recarga o abre esta página en Safari.'],
  experimental: ['Experimental reconstruction. The historical rules are still being researched.', '实验复原版本，历史规则仍待考证。', 'Reconstitution expérimentale. Les règles historiques font encore l’objet de recherches.', 'Reconstrucción experimental. Las reglas históricas aún se están investigando.'],
  blockRules: [
    'Two pieces each. Blue starts with the upper-left piece. Move along an edge without captures. A player with no legal move loses. Threefold repetition is a draw.',
    '双方各两子，由蓝方左上棋子先走。沿线移动，不吃子。无合法走法判负，三次重复判和。',
    'Chaque joueur a deux pions. Les bleus commencent avec le pion en haut à gauche. Déplacez un pion le long d’un trait, sans prise. Un joueur sans coup autorisé perd. La troisième répétition donne un match nul.',
    'Cada jugador tiene dos fichas. El azul empieza con la ficha superior izquierda. Mueve por una línea, sin capturar. Quien se queda sin movimientos válidos pierde. La triple repetición produce un empate.',
  ],
  herdRules: [
    'Move along a line to an adjacent empty point. Pinch one opposing piece between two of yours or move between two opposing pieces to convert them. The last opposing piece is protected. The pen opens when either side has only one piece. Trap the last opposing piece at the far tip of the pen to win. Other stalemates and threefold repetition are draws.',
    '沿线走到相邻空点。把一枚对方棋子夹在两枚己方棋子之间，或走到两枚对方棋子之间，可将其转换为己方棋子。对方最后一子受保护。任一方只剩一子时开放牛蛋。将对方最后一子困在牛蛋最外尖角即可获胜。其他僵局或三次重复判和。',
    'Suivez un trait jusqu’à une intersection libre adjacente. Convertissez un pion adverse en le prenant entre deux des vôtres, ou deux pions adverses en vous plaçant entre eux. Le dernier pion adverse est protégé. L’enclos s’ouvre dès qu’un camp n’a plus qu’un pion. Pour gagner, coincez le dernier pion adverse à la pointe extérieure de l’enclos. Les autres blocages et la troisième répétition donnent un match nul.',
    'Sigue una línea hasta un punto libre adyacente. Convierte una ficha rival al aprisionarla entre dos tuyas, o dos fichas rivales al situarte entre ellas. La última ficha rival está protegida. El corral se abre cuando un bando se queda con una sola ficha. Para ganar, atrapa la última ficha rival en la punta exterior del corral. Los demás bloqueos y la triple repetición producen un empate.',
  ],
};

export function translate(language, entry) {
  return entry[locales.indexOf(language)];
}
