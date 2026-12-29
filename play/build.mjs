import { readFileSync, writeFileSync } from 'node:fs';
import { games, languages, words } from './catalog.mjs';

const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function local(tag, text, extra = '') {
  if (typeof text === 'string') return `<${tag} ${extra}>${escape(text)}</${tag}>`;
  if (text.length !== languages.length || text.some(value => !value.trim())) {
    throw new Error('Incomplete translation: ' + text[0]);
  }
  const attrs = languages.map((lang, i) => `data-${lang}="${escape(text[i])}"`).join(' ');
  return `<${tag} ${attrs}${extra ? ' ' + extra : ''}>${escape(text[0])}</${tag}>`;
}

const categories = ['heritage', 'original', 'brain', 'cards', 'lab'];
const card = game => `<article class="game-card" id="${game.id}">
  <img class="game-thumbnail" src="${game.thumbnail || 'thumbnails/' + game.id + '.webp'}" width="640" height="360" alt="" loading="lazy">
  <div class="game-info">
    <p class="game-status">${local('span', words[game.status])}${game.version ? ' <span>· ' + game.version + '</span>' : ''}</p>
    ${local('h3', game.title, game.id === 'pick-pinch' ? 'id="game-title"' : '')}
    ${local('p', game.summary)}
    <div class="game-actions">${game.links.map(([label, href], i) =>
      local('a', words[label], `class="${i === 0 ? 'primary-action' : 'secondary-action'}" href="${href}"`)
    ).join('')}</div>
  </div>
</article>`;
const groups = categories.slice(0, -1).map(category => `<section class="game-group" id="${category}">
  ${local('h2', words[category], category === 'heritage' ? 'id="heritage-title"' : '')}
  ${category === 'heritage' ? local('a', words.heritageHome, 'class="collection-link" href="../heritage-games/"') + '\n  <p class="heritage-native">' + local('a', words.heritageNative, 'class="collection-link" href="https://apps.apple.com/ca/app/runlu-heritage/id6851498477"') + '</p>\n  ' : ''}<div class="game-grid">
    ${games.filter(game => game.category === category).map(card).join('\n    ')}
  </div>
</section>`).join('\n');

const html = `<!doctype html>
<!-- Generated from play/catalog.mjs and play/build.mjs. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${local('title', words.name)}
<meta name="description" content="RUNLU’s game home for heritage board games, original games, logic puzzles and test builds.">
<link rel="canonical" href="https://runlu.ca/play/">
<link rel="stylesheet" href="../styles.css">
<link rel="stylesheet" href="hub.css">
</head>
<body class="runlu-play">
<header class="play-shell play-header">
  <a class="brand" href="../"><img src="../assets/runlu-rising-drop.svg" alt="" width="32" height="32"> RUNLU</a>
  <select data-runlu-language-select class="language-select" aria-label="Choose site language">
    <option value="en" lang="en">English</option>
    <option value="zh" lang="zh-CN">简体中文</option>
    <option value="fr" lang="fr">Français</option>
    <option value="es" lang="es">Español</option>
  </select>
</header>
<main class="play-shell play-main">
  <section class="play-intro" aria-labelledby="play-title">
    ${local('h1', words.name, 'id="play-title"')}
    ${local('p', words.philosophy, 'class="play-motto"')}
    ${local('p', words.lesson)}
    ${local('p', words.purpose)}
  </section>
  <nav class="play-categories">
    ${local('h2', words.categories, 'class="play-visually-hidden"')}
    ${categories.map(category => local('a', words[category], `href="#${category}"`)).join('\n    ')}
  </nav>
  ${groups}
  <section class="game-group play-lab" id="lab">
    ${local('h2', words.lab)}
    ${local('h3', words.laboratory)}
    ${local('p', words.labInfo)}
    ${local('a', words.prototypes, 'class="secondary-action" href="../lab.html"')}
    ${local('h3', words.feedback, 'id="feedback-title"')}
    ${local('p', words.feedbackInfo)}
    ${local('a', words.feedback, 'class="primary-action" href="../leave-a-note.html"')}
  </section>
  ${local('a', words.home, 'class="play-return" href="../"')}
</main>
<script src="../runlu-language.js?v=2.2"></script>
</body>
</html>
`;
const output = new URL('index.html', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== html) throw new Error('RUNLU PLAY HTML is out of date');
} else {
  writeFileSync(output, html);
}
