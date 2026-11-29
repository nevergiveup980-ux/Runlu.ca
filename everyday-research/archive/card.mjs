const card = document.querySelector('#memory-card');
const inputs = [...card.querySelectorAll('[data-card-field]')];
const preview = card.querySelector('#memory-preview');
const status = card.querySelector('[role="status"]');
const copy = card.querySelector('[data-copy]');
const download = card.querySelector('[data-download]');

function render() {
  const hasContent = inputs.some(input => input.value.trim());
  preview.value = hasContent
    ? [card.dataset.title, ...inputs.map(input => `${input.dataset.cardField}: ${input.value}`)].join('\n\n')
    : '';
  copy.disabled = download.disabled = !hasContent;
  status.textContent = '';
}

card.addEventListener('input', render);
function clear() {
  for (const input of inputs) input.value = '';
  render();
}

window.addEventListener('pagehide', clear);
card.querySelector('[data-clear]').addEventListener('click', () => {
  clear();
  inputs[0].focus();
});
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(preview.value);
    status.textContent = card.dataset.copied;
  } catch {
    preview.focus();
    preview.select();
    status.textContent = card.dataset.manual;
  }
});
download.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([preview.value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'runlu-family-memory-card-er-002.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});
card.hidden = false;
render();
