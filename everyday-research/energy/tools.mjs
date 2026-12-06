import { createModels, fieldTypes, parseInput } from './model.mjs';

const config = JSON.parse(document.querySelector('#energy-config').dataset.copy);
const locale = document.documentElement.lang;
const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
const decimal = numbers.formatToParts(1.2).find(part => part.type === 'decimal').value;
const inputNumbers = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 8 });
const money = new Intl.NumberFormat(locale, { style: 'currency', currency: config.currency, currencyDisplay: 'code' });
const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
const years = new Intl.NumberFormat(locale, { style: 'unit', unit: 'year', unitDisplay: 'long', maximumFractionDigits: 2 });
const models = createModels(config.days);

function format(key, result) {
  const value = result[key];
  if (key === 'kwh') return numbers.format(value);
  if (key === 'percent') return value === null ? config.notApplicable : percent.format(value / 100);
  if (key !== 'payback') return money.format(value);

  if (result.status === 'noPayback' || result.status === 'noInvestment') return config[result.status];
  if (!Number.isFinite(value)) return config.overLife;
  const duration = value < 0.01 ? `< ${years.format(0.01)}` : years.format(value);
  return result.status === 'overLife' ? `${duration} · ${config.overLife}` : duration;
}

for (const section of document.querySelectorAll('[data-energy-model]')) {
  const model = section.dataset.energyModel;
  const inputs = [...section.querySelectorAll('[data-field]')];
  const outputs = [...section.querySelectorAll('[data-result]')];
  const results = section.querySelector('dl');
  const error = section.querySelector('[role="status"]');

  function update() {
    const values = inputs.map(input => parseInput(input.value, decimal, fieldTypes[input.dataset.field]));
    const fixedExceedsTotal = model === 'bill' && values[1] > values[0];
    inputs.forEach((input, index) => {
      input.setAttribute('aria-invalid', String(Number.isNaN(values[index]) || (fixedExceedsTotal && index === 1)));
    });
    const result = models[model](...values);
    error.textContent = result ? '' : config[fixedExceedsTotal ? 'fixedError' : 'invalid'];
    error.hidden = Boolean(result);
    results.hidden = !result;
    for (const output of outputs) output.textContent = result ? format(output.dataset.result, result) : '';
  }

  function reset() {
    for (const input of inputs) input.value = inputNumbers.format(Number(input.dataset.default));
    update();
  }

  section.addEventListener('input', update);
  section.querySelector('[data-reset]').addEventListener('click', reset);
  window.addEventListener('pagehide', reset);
  section.hidden = false;
  reset();
}
