import { createModel } from './model.mjs';

const form = document.querySelector('#scenario');
const inputs = [...form.querySelectorAll('input')];
const chart = document.querySelector('#sensitivity-chart');
const lang = document.documentElement.lang;
const data = await fetch(new URL('./research-data.json', import.meta.url)).then(response => {
  if (!response.ok) throw new Error('Research data unavailable');
  return response.json();
}).catch(() => null);
if (data) initialize(data);
else document.querySelector('#scenario-unavailable').hidden = false;

function initialize(data) {
  const model = createModel(data);
  const currency = new Intl.NumberFormat(lang, { style: 'currency', currency: data.currency, currencyDisplay: 'code', maximumFractionDigits: 2 });
  const signed = new Intl.NumberFormat(lang, { style: 'currency', currency: data.currency, currencyDisplay: 'code', signDisplay: 'exceptZero', maximumFractionDigits: 2 });
  const ticks = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
  const key = 'runlu-er-001-scenario';
  const error = document.querySelector('#scenario-error');
  const results = document.querySelector('#scenario-results');
  let current;

  inputs[2].max = model.maxSavings;
  for (const input of inputs) input.defaultValue = data.defaults[input.name];
  function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (Array.isArray(saved)) inputs.forEach((input, index) => {
        if (typeof saved[index] === 'string') input.value = saved[index];
      });
    } catch { /* The calculator also works when storage is unavailable. */ }
  }

  function draw() {
    if (!current) return;
    const { new: newCost, breakEven } = current;
    const range = Math.max(inputs[0].valueAsNumber, breakEven);
    const maxRepair = range < 1e100 ? Math.max(4000, Math.ceil(range / 4000) * 4000) : range;
    const start = model.calculate(0, inputs[1].valueAsNumber, inputs[2].valueAsNumber).old;
    const end = Math.min(Number.MAX_VALUE, start + data.years * maxRepair);
    const width = chart.clientWidth;
    const height = chart.clientHeight;
    if (!width || !height) return;
    const pixelRatio = window.devicePixelRatio || 1;
    chart.width = width * pixelRatio;
    chart.height = height * pixelRatio;
    const ctx = chart.getContext('2d');
    ctx.scale(pixelRatio, pixelRatio);
    const left = 72;
    const right = width - 16;
    const top = 15;
    const bottom = height - 30;
    const maxCost = Math.max(end, newCost);
    const x = repair => left + repair / maxRepair * (right - left);
    const y = cost => bottom - cost / maxCost * (bottom - top);
    const tick = value => value >= 1e7 ? value.toExponential(1) : ticks.format(value);
    ctx.font = '12px system-ui';
    ctx.fillStyle = '#3e463f';
    ctx.strokeStyle = '#d6ddd5';
    for (let i = 0; i <= 4; i++) {
      const cost = (i / 4) * maxCost;
      ctx.beginPath();
      ctx.moveTo(left, y(cost));
      ctx.lineTo(right, y(cost));
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(tick(cost), left - 7, y(cost) + 4);
      if (width < 375 && i % 2) continue;
      ctx.textAlign = i === 4 ? 'right' : i === 0 ? 'left' : 'center';
      const repair = (i / 4) * maxRepair;
      ctx.fillText(tick(repair), x(repair), bottom + 21);
    }

    function line(color, from, to) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(left, y(from));
      ctx.lineTo(right, y(to));
      ctx.stroke();
    }
    line('#2f6f45', start, end);
    line('#8a5026', newCost, newCost);
    if (breakEven >= 0) {
      ctx.fillStyle = '#171915';
      ctx.beginPath();
      ctx.arc(x(breakEven), y(newCost), 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  function update() {
    const values = inputs.map(input => input.valueAsNumber);
    const valid = inputs.every(input => {
      input.setAttribute('aria-invalid', String(!input.validity.valid));
      return input.validity.valid;
    });
    current = valid ? model.calculate(...values) : null;
    error.hidden = Boolean(current);
    results.hidden = !current;
    if (!current) return;
    const display = {
      old: currency.format(current.old),
      new: currency.format(current.new),
      difference: signed.format(current.difference),
      breakEven: current.breakEven < 0 ? results.dataset.noThreshold : currency.format(current.breakEven),
    };
    for (const [id, value] of Object.entries(display)) document.getElementById(id).textContent = value;
    draw();
  }

  form.addEventListener('submit', event => event.preventDefault());
  function saveAndUpdate() {
    try { sessionStorage.setItem(key, JSON.stringify(inputs.map(input => input.value))); } catch {}
    update();
  }

  form.addEventListener('input', saveAndUpdate);
  form.addEventListener('reset', event => {
    event.preventDefault();
    for (const input of inputs) input.value = input.defaultValue;
    saveAndUpdate();
  });
  window.addEventListener('resize', draw);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      restore();
      update();
    }
  });
  restore();
  form.hidden = false;
  update();
}
