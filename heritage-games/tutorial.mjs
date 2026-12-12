import {blockStart,herdStart,HERD_THREE,moves,apply,terminal} from './rhg006.mjs';
const pos=(blue,red,t=1)=>({b:Array.from({length:29},(_,i)=>blue.includes(i)?1:red.includes(i)?2:0),t});
export const lessons={block:[{s:blockStart(),m:[0,2],zh:'选择左上蓝子，再点中央空位。',en:'Select the upper-left blue piece, then the center.'},{s:apply(blockStart(),[0,2]),m:[3,0],zh:'红方沿左边向上走一步。',en:'Move Red up the left edge.'}],herd:[{s:herdStart(),m:[0,5],zh:'选择左上蓝子，向下走一步。',en:'Move the upper-left blue piece down one point.'},{s:pos([0,7,15,20,21],[11,3,4,23,24]),m:[7,12],zh:'蓝子移到中央，与左侧蓝子形成夹子。',en:'Move Blue into the center to pinch Red between two blue pieces.'},{s:pos([7,0,1,20,21],[11,13,3,23,24]),m:[7,12],zh:'蓝子进入两红子之间，完成挑子。',en:'Move Blue between two red pieces to split them.'},{s:pos([0,1,2,3,4,5,25,26,14],[28]),m:[14,27],zh:'封锁牛蛋最后一个出口，完成围堵。',en:'Close the last exit of the pen to win.'}]};
// Pinch fixture: blue at 10, red at 11, moving blue to 12.
lessons.herd[1].s=pos([10,7,15,20,21],[11,3,4,23,24]);

const additionalCopy = {
  block: [
    ['Sélectionnez le pion bleu en haut à gauche, puis l’intersection centrale.', 'Selecciona la ficha azul de arriba a la izquierda y luego el punto central.'],
    ['Déplacez le pion rouge vers le haut le long du bord gauche.', 'Mueve la ficha roja hacia arriba por el borde izquierdo.'],
  ],
  herd: [
    ['Descendez le pion bleu en haut à gauche d’une intersection.', 'Baja la ficha azul de arriba a la izquierda un punto.'],
    ['Déplacez le pion bleu au centre pour coincer le pion rouge entre deux pions bleus.', 'Mueve la ficha azul al centro para aprisionar la ficha roja entre dos fichas azules.'],
    ['Placez le pion bleu entre les deux pions rouges pour les convertir.', 'Coloca la ficha azul entre las dos fichas rojas para convertirlas.'],
    ['Fermez la dernière sortie de l’enclos pour gagner.', 'Cierra la última salida del corral para ganar.'],
  ],
};

for (const game of Object.keys(lessons)) {
  lessons[game].forEach((step, i) => {
    step.text = [step.en, step.zh, ...additionalCopy[game][i]];
  });
}

const trapped = pos([0], [1, 5, 6, 7, 8, 12, 20, 23, 27]);
const opening = [6, 2];
const opened = apply(trapped, opening, true);

lessons.herd.push(
  {
    s: trapped, m: opening,
    title: ['Leave a Way Out', '堵中有放', 'Laisser une issue', 'Deja una salida'],
    text: [
      'Red must let the lone blue piece move. Move the highlighted red piece to open a path.',
      '蓝方单子在尖角以外被堵。移动高亮的红子，为蓝方让路。',
      'Les rouges doivent libérer le pion bleu isolé. Déplacez le pion rouge surligné pour dégager le passage.',
      'El rojo debe dejar salir a la ficha azul. Mueve la ficha roja resaltada para abrir paso.',
    ],
    feedback: ['Blue can now move and counterattack.', '蓝方已恢复走棋和反击。', 'Les bleus peuvent maintenant jouer et riposter.', 'El azul ya puede mover y contraatacar.'],
  },
  {
    s: pos([1, 6, 9, 10, 11, 13, 18, 19, 24], [17]), m: [18, 14],
    title: ['The Trap in a Lead', '优势中的陷阱', 'Le piège de l’avantage', 'La trampa de la ventaja'],
    text: [
      'Play the highlighted blue move and see what it leaves open for Red.',
      '按提示走出这步蓝棋，观察它给红方留下了什么机会。',
      'Jouez le coup bleu surligné et observez l’occasion laissée aux rouges.',
      'Haz la jugada azul indicada y observa qué oportunidad deja al rojo.',
    ],
    feedback: [
      'Red can now move to the center and convert the two blue pieces on either side.',
      '红方现在可以走到中央，挑回左右两枚蓝子。',
      'Les rouges peuvent maintenant aller au centre et convertir les deux pions bleus de part et d’autre.',
      'El rojo ya puede ir al centro y convertir las dos fichas azules a ambos lados.',
    ],
  },
  {
    s: opened, m: [0, 6],
    title: ['Counterattack on the Brink', '绝地反击', 'Riposter au bord de la défaite', 'Contraataque al límite'],
    text: [
      'Use the opening to move the lone blue piece between two reds and convert them.',
      '让路后，将蓝方最后一子移到两枚红子之间，一步挑回两子。',
      'Profitez du passage pour placer le pion bleu isolé entre deux rouges et les convertir.',
      'Aprovecha el paso abierto. Coloca la ficha azul entre dos rojas y conviértelas.',
    ],
    feedback: [
      'Blue now has three pieces. The chase phase ends.',
      '蓝方恢复到三子，赶牛阶段结束。',
      'Les bleus ont désormais trois pions. La poursuite prend fin.',
      'El azul tiene ahora tres fichas. Termina la persecución.',
    ],
  },
  {
    s: pos([8, 9, 19, 25, 27], [0, 2, 6, 10, 18], 2), m: [18, 14],
    title: ['The Roles Reverse', '攻守易位', 'Les rôles s’inversent', 'Se invierten los papeles'],
    text: [
      'Move the highlighted red piece to the edge. Watch which side is left with a single piece.',
      '将高亮红子移到边线，看看哪一方只剩最后一子。',
      'Déplacez le pion rouge surligné vers le bord et observez quel camp se retrouve avec un seul pion.',
      'Mueve la ficha roja resaltada al borde y observa qué bando se queda con una sola ficha.',
    ],
    feedback: [
      'Red now has nine pieces and Blue has one. Red takes over the chase.',
      '红方变为九子，蓝方只剩一子。现在由红方赶牛。',
      'Les rouges ont neuf pions et les bleus un seul. Les rouges prennent la relève dans la poursuite.',
      'El rojo tiene nueve fichas y el azul solo una. Ahora el rojo dirige la persecución.',
    ],
  },
);

// The original course stays on the ruleset on which it was authored.
export const threeMoveLessons = [
  {
    s: { ...pos([10, 16], [5, 24]), rules: HERD_THREE }, m: [16, 15],
    title: ['The Push', '顶子基础', 'La poussée', 'El empuje'],
    text: ['Move B4 to A4. The two blue pieces in a line convert the red piece at A2.',
      '从 B4 走到 A4，沿 A 列与己方棋子相连，把 A2 的红子顶成蓝子。',
      'Jouez de B4 à A4. Les deux pions bleus alignés convertissent le rouge en A2.',
      'Mueve de B4 a A4. Las dos fichas azules alineadas convierten la roja de A2.'],
  },
  {
    s: { ...pos([15, 24], [6, 10], 2), rules: HERD_THREE }, m: [6, 5],
    title: ['Counter with a Push', '顶子反击', 'Riposter par une poussée', 'Contraataca con un empuje'],
    text: ['Red moves B2 to A2 to strike back along the edge and convert A4.',
      '红方从 B2 走到 A2，沿边线反击，转换 A4 的蓝子。',
      'Les rouges jouent de B2 à A2 pour riposter le long du bord et convertir A4.',
      'El rojo mueve de B2 a A2 para contraatacar por el borde y convertir A4.'],
  },
  {
    s: { ...pos([7, 11, 14], [6, 10, 13, 18, 24]), rules: HERD_THREE }, m: [7, 12],
    title: ['Three Moves Together', '三法组合', 'Les trois prises combinées', 'Combina las tres capturas'],
    text: ['Move to the centre to push on the left, pinch on the right and split on the diagonal.',
      '走到中央，向左顶子、向右夹子，同时在斜线上挑子。',
      'Jouez au centre pour pousser à gauche, encadrer à droite et séparer sur la diagonale.',
      'Ve al centro para empujar a la izquierda, aprisionar a la derecha y separar en diagonal.'],
  },
];
