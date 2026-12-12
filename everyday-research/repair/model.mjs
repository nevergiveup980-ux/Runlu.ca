const validAmount = value => Number.isFinite(value) && value >= 0;
const validYears = value => Number.isFinite(value) && value > 0;

export function parseDecimal(text, comma) {
  const value = comma ? text.trim().replace(',', '.') : text.trim();
  return /^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(value) ? Number(value) : NaN;
}

function difference(left, right) {
  const delta = left - right;
  return Math.abs(delta) <= 2 * Number.EPSILON * Math.max(Math.abs(left), Math.abs(right)) ? 0 : delta;
}

export function annual(repair, oldYears, oldEnergy, oldMaintenance, price, newYears, newEnergy, newMaintenance) {
  if (![repair, oldEnergy, oldMaintenance, price, newEnergy, newMaintenance].every(validAmount) ||
      !validYears(oldYears) || !validYears(newYears)) return null;
  const operating = oldEnergy + oldMaintenance;
  const repairCost = operating + repair / oldYears;
  const replaceCost = newEnergy + newMaintenance + price / newYears;
  if (![repairCost, replaceCost].every(Number.isFinite)) return null;
  const benefit = difference(replaceCost, operating);
  const threshold = benefit > 0 ? repair / benefit : null;
  let status = 'lifeNever';
  if (threshold > 0) status = 'lifeThreshold';
  else if (benefit > 0) status = 'lifeAlways';
  else if (benefit === 0 && repair === 0) status = 'lifeTie';
  return { repairCost, replaceCost, savings: difference(replaceCost, repairCost), threshold, status };
}

export function risk(repair, price, residual, oldAnnual, newAnnual, probability, years) {
  if (![repair, price, residual, oldAnnual, newAnnual, probability].every(validAmount) ||
      residual > price || probability > 1 || years !== 4) return null;
  const direct = price - residual + years * newAnnual;
  const oldTotal = years * oldAnnual;
  const success = repair + oldTotal;
  const failure = repair + direct;
  const expected = probability * success + (1 - probability) * failure;
  if (![direct, success, failure, expected].every(Number.isFinite)) return null;
  const benefit = difference(direct, oldTotal);
  const threshold = benefit > 0 ? repair / benefit : null;
  let status = 'riskNever';
  if (threshold !== null) {
    if (threshold > 1) status = 'riskImpossible';
    else if (threshold === 1) status = 'riskCertainty';
    else status = 'riskThreshold';
  } else if (repair === 0) {
    status = benefit === 0 ? 'riskTie' : 'riskZeroTie';
  }
  return { direct, success, failure, expected, savings: difference(direct, expected), threshold, status };
}
