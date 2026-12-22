import { parseDecimal } from '../repair/model.mjs';
import { analyze, categories, csv, decisions, fields, normalizeRecord, recordLimit, statuses, textLimits } from './model.mjs';

const copy = JSON.parse(document.querySelector('#space-config').dataset.copy);
const locale = document.documentElement.lang;
const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
const plain = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 });
const comma = numbers.formatToParts(1.2).some(part => part.type === 'decimal' && part.value === ',');
const money = new Intl.NumberFormat(locale, { style: 'currency', currency: copy.currency, currencyDisplay: 'code' });
const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });

const analyzer = document.querySelector('#space-analyzer');
const inputs = [...analyzer.querySelectorAll('[data-input]')];
const results = analyzer.querySelector('[data-results]');
const outputs = [...results.querySelectorAll('[data-output]')];
const volume = new Set(['ratio', 'remaining', 'payback', 'hours', 'totalhours']);

function updateAnalyzer() {
  const values = Object.fromEntries(inputs.map(input => [input.dataset.input, parseDecimal(input.value, comma)]));
  const invalid = {
    a: values.a === 0, o: values.o > values.a, f: values.f > values.o,
    ds: values.ds > values.s, dm: values.dm > values.m, dt: values.dt > values.t,
    y: !Number.isInteger(values.y) || values.y < 1 || values.y > 20,
  };
  for (const input of inputs) {
    const key = input.dataset.input;
    input.setAttribute('aria-invalid', String(!Number.isFinite(values[key]) || Boolean(invalid[key])));
  }
  const result = analyze(values);
  analyzer.querySelector('#space-error').hidden = Boolean(result);
  results.hidden = !result;
  for (const output of outputs) {
    const key = output.dataset.output;
    if (!result) output.textContent = '';
    else if (key === 'ratio') output.textContent = percent.format(result[key]);
    else if (result[key] === null) output.textContent = copy.noPayback;
    else output.textContent = (volume.has(key) ? numbers : money).format(result[key]);
  }
}

function resetAnalyzer() {
  for (const input of inputs) input.value = plain.format(Number(input.dataset.default));
  updateAnalyzer();
}

analyzer.addEventListener('input', updateAnalyzer);
analyzer.querySelector('[data-reset]').addEventListener('click', resetAnalyzer);
analyzer.hidden = false;
resetAnalyzer();

const journal = document.querySelector('#household-100');
const editor = journal.querySelector('[data-editor]');
const list = journal.querySelector('[data-records]');
const summary = journal.querySelector('[data-summary]');
const save = journal.querySelector('[data-save]');
const cancel = journal.querySelector('[data-cancel]');
const persist = journal.querySelector('[data-persist]');
const recordError = journal.querySelector('[data-record-error]');
const storageError = journal.querySelector('[data-storage-error]');
const change = journal.querySelector('[data-change]');
const clear = journal.querySelector('[data-clear]');
const exports = [...journal.querySelectorAll('[data-csv], [data-txt]')];
const storageKey = 'runlu.er007.household100.v1';
const options = {
  category: Object.fromEntries(categories.map((key, index) => [key, copy.optionsCategory[index]])),
  decision: Object.fromEntries(decisions.map((key, index) => [key, copy.optionsDecision[index]])),
  status: Object.fromEntries(statuses.map((key, index) => [key, copy.optionsStatus[index]])),
};
let records = [];
let editIndex = null;
let snapshot = null;

function element(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function labelled(parent, key, control) {
  const label = element('label', copy[key]);
  label.append(control);
  parent.append(label);
  return control;
}

function select(key, includeAll = false) {
  const control = element('select');
  if (includeAll) control.add(new Option(copy.all, ''));
  for (const [value, label] of Object.entries(options[key])) control.add(new Option(label, value));
  return control;
}

const controls = Object.fromEntries(fields.map(key => {
  const control = options[key] ? select(key) : element('input');
  control.dataset.recordField = key;
  if (!options[key]) {
    control.autocomplete = 'off';
    if (textLimits[key]) control.maxLength = textLimits[key];
    else control.inputMode = key === 'quantity' ? 'numeric' : 'decimal';
  }
  if (key === 'name' || key === 'quantity') control.required = true;
  control.setAttribute('aria-describedby', 'household-record-error');
  return [key, labelled(editor, key, control)];
}));
recordError.id = 'household-record-error';

const filters = Object.fromEntries(['category', 'decision', 'status'].map(key => {
  const control = select(key, true);
  control.dataset.filter = key;
  control.addEventListener('change', render);
  return [key, labelled(journal.querySelector('[data-filters]'), key, control)];
}));

try {
  snapshot = localStorage.getItem(storageKey);
  if (snapshot !== null) {
    const stored = JSON.parse(snapshot);
    if (!Array.isArray(stored) || stored.length > recordLimit) throw new Error('Invalid journal');
    const normalized = stored.map(normalizeRecord);
    if (normalized.some(record => record === null)) throw new Error('Invalid record');
    records = normalized;
    persist.checked = true;
  }
} catch {
  storageError.hidden = false;
}

function writeStorage(keep) {
  try {
    if (localStorage.getItem(storageKey) !== snapshot) throw new Error('Journal changed');
    const next = keep ? JSON.stringify(records) : null;
    if (next === null) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, next);
    snapshot = next;
    storageError.hidden = true;
    return true;
  } catch {
    storageError.hidden = false;
    return false;
  }
}

persist.addEventListener('change', () => {
  if (!writeStorage(persist.checked)) persist.checked = !persist.checked;
});

function numberField(key) {
  const value = controls[key].value;
  return key !== 'quantity' && !value.trim() ? null : parseDecimal(value, comma);
}

function readEditor() {
  const numeric = ['quantity', 'footprint', 'resale'];
  const raw = Object.fromEntries(fields.map(key => [key, numeric.includes(key) ? numberField(key) : controls[key].value]));
  return normalizeRecord(raw);
}

function loadEditor(record) {
  for (const [key, control] of Object.entries(controls)) {
    const value = record?.[key] ?? (options[key] ? Object.keys(options[key])[0] : '');
    control.value = typeof value === 'number' ? plain.format(value) : value;
  }
  if (!record) controls.quantity.value = '1';
}

function resetEditor() {
  editIndex = null;
  loadEditor(null);
  recordError.hidden = true;
}

function changed(message) {
  if (persist.checked) writeStorage(true);
  change.textContent = copy[message];
  render();
}

save.addEventListener('click', () => {
  const record = readEditor();
  if (!record || (editIndex === null && records.length >= recordLimit)) {
    recordError.textContent = copy[record ? 'limit' : 'badRecord'];
    recordError.hidden = false;
    return;
  }
  const message = editIndex === null ? 'added' : 'updated';
  if (editIndex === null) records.push(record);
  else records[editIndex] = record;
  resetEditor();
  changed(message);
  if (!save.disabled) controls.name.focus();
  else clear.focus();
});

cancel.addEventListener('click', () => {
  resetEditor();
  render();
  controls.name.focus();
});

clear.addEventListener('click', () => {
  if (!window.confirm(copy.confirm)) return;
  if ((snapshot !== null || persist.checked) && !writeStorage(false)) return;
  persist.checked = false;
  records = [];
  resetEditor();
  changed('cleared');
  controls.name.focus();
});

function button(label, action) {
  const control = element('button', label);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function display(record, key) {
  const value = record[key];
  if (options[key]) return options[key][value];
  return typeof value === 'number' ? plain.format(value) : value ?? '';
}

function card(record, index) {
  const article = element('article');
  article.className = 'household-record';
  article.append(element('h3', record.name));
  const details = element('dl');
  for (const key of fields.slice(1)) {
    const value = display(record, key);
    if (value) details.append(element('dt', copy[key]), element('dd', value));
  }
  const actions = element('div');
  actions.className = 'archive-actions';
  actions.append(button(copy.edit, () => {
    editIndex = index;
    loadEditor(record);
    recordError.hidden = true;
    render();
    controls.name.focus();
  }), button(copy.delete, () => {
    records.splice(index, 1);
    resetEditor();
    changed('deleted');
    controls.name.focus();
  }));
  article.append(details, actions);
  return article;
}

function counts() {
  const groups = Object.entries(options).map(([key, labels]) => {
    const group = element('div');
    group.append(element('strong', copy[key]));
    const count = Object.fromEntries(Object.keys(labels).map(option => [option, 0]));
    for (const record of records) count[record[key]]++;
    const items = element('ul');
    for (const [option, label] of Object.entries(labels)) items.append(element('li', `${label} · ${numbers.format(count[option])}`));
    group.append(items);
    return group;
  });
  summary.replaceChildren(...groups);
}

function render() {
  const visible = records.flatMap((record, index) =>
    Object.entries(filters).every(([key, control]) => !control.value || control.value === record[key])
      ? [card(record, index)] : []);
  list.replaceChildren(...(visible.length ? visible : [element('p', copy.empty)]));
  counts();
  journal.querySelector('[data-count]').textContent = `${copy.count} · ${visible.length} / ${records.length} / ${recordLimit}`;
  save.textContent = copy[editIndex !== null ? 'save' : 'add'];
  save.disabled = editIndex === null && records.length >= recordLimit;
  if (save.disabled) save.title = copy.limit;
  else save.removeAttribute('title');
  cancel.hidden = editIndex === null;
  clear.disabled = !records.length && snapshot === null && !persist.checked;
  for (const control of exports) control.disabled = !records.length;
}

function download(kind) {
  const header = fields.map(key => copy[key]);
  const rows = records.map(record => fields.map(key => display(record, key)));
  const text = kind === 'csv'
    ? '\uFEFF' + csv([header, ...rows])
    : [copy.journal, ...rows.map(row => header.map((label, i) => `${label}: ${row[i]}`).join('\n'))].join('\n\n');
  const url = URL.createObjectURL(new Blob([text], { type: `text/${kind === 'csv' ? 'csv' : 'plain'};charset=utf-8` }));
  const link = element('a');
  link.href = url;
  link.download = `runlu-household-100.${kind}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

journal.querySelector('[data-csv]').addEventListener('click', () => download('csv'));
journal.querySelector('[data-txt]').addEventListener('click', () => download('txt'));
resetEditor();
journal.hidden = false;
render();
