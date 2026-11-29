import { accepts, fields, plan } from './model.mjs';

const form = document.querySelector('#archive-planner');
const inputs = [...form.querySelectorAll('input')];
const results = document.querySelector('#archive-results');
const error = document.querySelector('#archive-error');
const data = await fetch(new URL('./research-data.json', import.meta.url))
  .then(response => {
    if (!response.ok) throw new Error('Research data unavailable');
    return response.json();
  })
  .catch(() => null);

if (data) {
  const locale = document.documentElement.lang;
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: data.currency, currencyDisplay: 'code' });
  const quantity = new Intl.NumberFormat(locale, { maximumSignificantDigits: 12 });
  const unit = form.dataset.unit;

  for (const input of inputs) {
    const limits = fields[input.name];
    input.min = limits.min;
    if (limits.max !== undefined) input.max = limits.max;
    input.step = limits.integer ? '1' : 'any';
    input.defaultValue = data.defaults[input.name];
  }

  function update() {
    const values = Object.fromEntries(inputs.map(input => {
      const value = input.valueAsNumber;
      input.setAttribute('aria-invalid', String(!accepts(input.name, value)));
      return [input.name, value];
    }));
    const scenario = plan(values);
    error.hidden = Boolean(scenario);
    results.hidden = !scenario;
    if (!scenario) return;
    results.querySelector('[data-result="finalGB"]').textContent = `${quantity.format(scenario.finalGB)} ${unit}`;
    for (const key of ['cloudCost', 'localCost', 'combinedCost']) {
      const output = results.querySelector(`[data-result="${key}"]`);
      output.textContent = money.format(scenario[key]);
      if (key !== 'localCost' && scenario.cloudCapacityWarning) {
        const badge = document.createElement('strong');
        badge.className = 'archive-incomplete';
        badge.textContent = results.dataset.incomplete;
        output.append(' ', badge);
      }
    }
    document.querySelector('#archive-over-capacity').hidden = !scenario.cloudCapacityWarning;
    document.querySelector('#archive-at-capacity').hidden = !scenario.noHeadroom;
  }

  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', event => {
    event.preventDefault();
    for (const input of inputs) input.value = input.defaultValue;
    update();
  });
  form.hidden = false;
  update();
} else {
  document.querySelector('#archive-unavailable').hidden = false;
}
