export const maximum = { money: 1_000_000, watts: 100_000, rate: 100, hours: 24, fraction: 1, years: 30 };

export const fieldTypes = {
  total: 'money', fixed: 'money', reduction: 'fraction', investment: 'money',
  maintenance: 'money', years: 'years', watts: 'watts', hours: 'hours',
  controller: 'watts', rate: 'rate',
};

export function validInput(type, value) {
  return Number.isFinite(value) && value >= 0 && value <= maximum[type] &&
    (type !== 'years' || (value >= 1 && Number.isInteger(value)));
}

// Accept the locale decimal mark and a period from decimal keyboards. Grouping
// and exponent notation are excluded so mixed separators cannot change a bill.
export function parseInput(text, decimal, type) {
  const trimmed = text.trim();
  const normalized = decimal === ',' ? trimmed.replace(',', '.') : trimmed;
  if (!/^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(normalized)) return NaN;
  const entered = Number(normalized);
  const value = type === 'fraction' ? entered / 100 : entered;
  return validInput(type, value) ? value : NaN;
}

// A cancellation within floating-point precision is zero, not a tiny saving.
function difference(left, right) {
  const delta = left - right;
  return Math.abs(delta) <= Number.EPSILON * Math.max(Math.abs(left), Math.abs(right)) * 2 ? 0 : delta;
}

function investmentResult(annual, investment, years) {
  const net = difference(annual * years, investment);
  const payback = annual > 0 ? investment / annual : null;
  let status = 'noPayback';
  if (annual > 0) {
    if (investment === 0) status = 'noInvestment';
    else if (net < 0) status = 'overLife';
    else status = 'withinLife';
  }
  return { annual, payback, net, status };
}

export function createModels(days) {
  function bill(total, fixed, reduction, investment, maintenance, years) {
    if (![total, fixed, investment, maintenance].every(value => validInput('money', value)) ||
        fixed > total || !validInput('fraction', reduction) || !validInput('years', years)) return null;
    const saving = (total - fixed) * reduction;
    const annual = difference(12 * saving, maintenance);
    return {
      saving,
      monthly: total - saving,
      percent: total === 0 ? null : 100 * saving / total,
      ...investmentResult(annual, investment, years),
    };
  }

  function validEnergy(watts, hours, rate, years) {
    return validInput('watts', watts) && validInput('hours', hours) &&
      validInput('rate', rate) && validInput('years', years);
  }

  function standby(watts, hours, rate, years) {
    if (!validEnergy(watts, hours, rate, years)) return null;
    const kwh = watts * hours * days / 1000;
    const annual = kwh * rate;
    return { kwh, annual, total: annual * years };
  }

  function payback(watts, hours, controller, rate, investment, maintenance, years) {
    if (!validEnergy(watts, hours, rate, years) || !validInput('watts', controller) ||
        ![investment, maintenance].every(value => validInput('money', value))) return null;
    const kwh = difference(watts * hours, controller * 24) * days / 1000;
    const annual = difference(kwh * rate, maintenance);
    return { kwh, ...investmentResult(annual, investment, years) };
  }

  return { bill, standby, payback };
}
