import { annual, parseDecimal, risk } from './model.mjs';

const config = JSON.parse(document.querySelector('#repair-config').dataset.copy);
const locale = document.documentElement.lang;
const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
const inputNumbers = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 8 });
const comma = numbers.formatToParts(1.2).some(part => part.type === 'decimal' && part.value === ',');
const money = new Intl.NumberFormat(locale, { style: 'currency', currency: config.currency, currencyDisplay: 'code' });
const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 4 });

for (const section of document.querySelectorAll('[data-repair-model]')) {
  const isRisk = section.dataset.repairModel === 'risk';
  const fields = [...section.querySelectorAll('input')];
  const results = section.querySelector('dl');
  const outputs = [...results.querySelectorAll('dd')];
  const error = section.querySelector('[role="status"]');

  function update() {
    const values = fields.map(input => parseDecimal(input.value, comma));
    fields.forEach((input, index) => {
      const key = input.dataset.field;
      const value = values[index];
      const invalid = !Number.isFinite(value) || (key.endsWith('_years') && value === 0) ||
        (key === 'new_residual' && value > values[1]) || (key === 'probability' && value > 100);
      input.setAttribute('aria-invalid', String(invalid));
    });
    const result = isRisk
      ? risk(...values.slice(0, -1), values.at(-1) / 100, config.years)
      : annual(...values);
    results.hidden = !result;
    error.hidden = Boolean(result);
    for (const output of outputs) {
      const key = output.dataset.result;
      if (!result) output.textContent = '';
      else if (key !== 'threshold') output.textContent = money.format(result[key]);
      else {
        const threshold = result.threshold;
        const number = threshold !== null && Number.isFinite(threshold)
          ? (isRisk ? percent.format(threshold) : numbers.format(threshold)) : '';
        output.textContent = [number, config[result.status]].filter(Boolean).join(' · ');
      }
    }
  }

  function reset() {
    for (const input of fields) {
      const value = Number(input.dataset.default);
      input.value = inputNumbers.format(input.dataset.field === 'probability' ? value * 100 : value);
    }
    update();
  }

  section.addEventListener('input', update);
  section.querySelector('[data-reset]').addEventListener('click', reset);
  window.addEventListener('pagehide', reset);
  section.hidden = false;
  reset();
}
