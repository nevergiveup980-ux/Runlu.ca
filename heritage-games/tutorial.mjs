import {blockStart,herdStart,moves,apply,terminal} from './rhg006.mjs';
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
