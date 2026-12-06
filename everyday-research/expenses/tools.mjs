import { amountIsValid, annualBase, audit, decisions, frequencies, needsRevision, project } from './model.mjs';

const copy = JSON.parse(document.querySelector('#expense-config').dataset.copy);
const money = new Intl.NumberFormat(document.documentElement.lang, {
  style: 'currency', currency: copy.currency, currencyDisplay: 'code',
});

function showResults(section, values) {
  const results = section.querySelector('[data-results]');
  section.querySelector('[data-error]').hidden = values !== null;
  results.hidden = values === null;
  if (values) {
    results.querySelectorAll('dd').forEach((output, index) => {
      output.textContent = money.format(values[index]);
    });
  }
}

function fieldValue(input) {
  const valid = input.validity.valid && Number.isFinite(input.valueAsNumber);
  input.setAttribute('aria-invalid', String(!valid));
  return valid ? input.valueAsNumber : NaN;
}

const projection = document.querySelector('#projection');
const monthly = [...projection.querySelectorAll('[data-monthly]')];
const extra = projection.querySelector('[data-extra]');
const years = projection.querySelector('[data-years]');
const growth = projection.querySelector('[data-growth]');
const reduction = projection.querySelector('[data-reduction]');

function updateProjection() {
  const base = annualBase(monthly.map(fieldValue), fieldValue(extra));
  const totals = project(base, fieldValue(growth) / 100, fieldValue(years), fieldValue(reduction) / 100);
  showResults(projection, totals && [base, ...totals]);
}

function resetProjection() {
  for (const input of projection.querySelectorAll('input')) input.value = input.defaultValue;
  updateProjection();
}

projection.addEventListener('input', updateProjection);
projection.querySelector('[data-reset]').addEventListener('click', resetProjection);
projection.hidden = false;
updateProjection();

const review = document.querySelector('#expense-audit');
const rows = review.querySelector('[data-rows]');
const template = review.querySelector('template');
const oneTime = review.querySelector('[data-one-time]');
const preview = review.querySelector('#audit-preview');
const addButton = review.querySelector('[data-add]');
const copyButton = review.querySelector('[data-copy]');
const downloadButton = review.querySelector('[data-download]');
const status = review.querySelector('[data-copy-status]');

function addOptions(select, values, labels) {
  values.forEach((value, index) => select.add(new Option(labels[index], value)));
}

function addRow() {
  const row = template.content.firstElementChild.cloneNode(true);
  addOptions(row.querySelector('[data-frequency]'), frequencies, copy.frequencies);
  addOptions(row.querySelector('[data-decision]'), decisions, copy.decisions);
  rows.append(row);
  updateAudit();
  row.querySelector('[data-service-name]').focus();
}

function readRow(row, index) {
  const ordinal = `${copy.row} ${index + 1}`;
  row.querySelector('legend').textContent = ordinal;
  row.querySelector('[data-remove]').setAttribute('aria-label',
    `${row.querySelector('[data-remove]').textContent} — ${ordinal}`);
  const name = row.querySelector('[data-service-name]');
  const charge = row.querySelector('[data-charge]');
  const frequency = row.querySelector('[data-frequency]');
  const renewal = row.querySelector('[data-renewal]');
  const decision = row.querySelector('[data-decision]');
  const revised = row.querySelector('[data-revised]');
  revised.disabled = !needsRevision(decision.value);
  revised.required = !revised.disabled;
  revised.closest('label').hidden = revised.disabled;
  if (revised.disabled) revised.removeAttribute('aria-invalid');

  const service = name.value.trim();
  name.setAttribute('aria-invalid', String(!service));
  renewal.setAttribute('aria-invalid', String(!renewal.validity.valid));
  const amount = fieldValue(charge);
  const revisedCost = revised.disabled ? 0 : fieldValue(revised);
  return {
    valid: Boolean(service) && renewal.validity.valid,
    values: [amount, Number(frequency.value), decision.value, revisedCost],
    details: () => [
      ordinal,
      `${copy.name}: ${service}`,
      `${copy.amount}: ${money.format(amount)}`,
      `${copy.frequency}: ${frequency.selectedOptions[0].textContent}`,
      `${copy.renewal}: ${renewal.value || '—'}`,
      `${copy.decision}: ${decision.selectedOptions[0].textContent}`,
      `${copy.revised}: ${money.format(decision.value === 'keep' ? amount * Number(frequency.value) : revisedCost)}`,
    ].join('\n'),
  };
}

function updateAudit() {
  const entries = [...rows.children].map(readRow);
  const fees = !oneTime.value && oneTime.validity.valid ? 0 : fieldValue(oneTime);
  oneTime.setAttribute('aria-invalid', String(!amountIsValid(fees)));
  const totals = entries.every(entry => entry.valid)
    ? audit(entries.map(entry => entry.values), fees) : null;
  showResults(review, totals);

  const canExport = Boolean(totals && (entries.length || fees));
  preview.value = canExport ? [
    copy.audit,
    ...entries.map(entry => entry.details()),
    [`${copy.oneTime}: ${money.format(fees)}`,
      ...totals.map((total, index) => `${copy.auditResults[index]}: ${money.format(total)}`)].join('\n'),
    copy.auditNote,
  ].join('\n\n') : '';
  copyButton.disabled = downloadButton.disabled = !canExport;
  status.textContent = '';
}

function resetAudit() {
  rows.replaceChildren();
  oneTime.value = '';
  updateAudit();
}

addButton.addEventListener('click', addRow);
review.addEventListener('input', updateAudit);
rows.addEventListener('click', event => {
  const remove = event.target.closest('[data-remove]');
  if (!remove) return;
  const row = remove.closest('fieldset');
  const next = row.nextElementSibling || row.previousElementSibling;
  row.remove();
  updateAudit();
  (next?.querySelector('[data-service-name]') || addButton).focus();
});
review.querySelector('[data-reset]').addEventListener('click', resetAudit);
copyButton.addEventListener('click', async () => {
  const text = preview.value;
  try {
    await navigator.clipboard.writeText(text);
    if (text === preview.value) status.textContent = copy.copied;
  } catch {
    if (text !== preview.value) return;
    preview.focus();
    preview.select();
    status.textContent = copy.fallback;
  }
});
downloadButton.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([preview.value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'runlu-er-003-annual-expense-audit.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});

window.addEventListener('pagehide', () => {
  resetProjection();
  resetAudit();
});
review.hidden = false;
updateAudit();
