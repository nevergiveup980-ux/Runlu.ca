export const frequencies = [12, 4, 2, 1];
export const decisions = ['keep', 'downgrade', 'rotate', 'consolidate', 'cancel'];
export const needsRevision = decision => decision !== 'keep' && decision !== 'cancel';
export const amountIsValid = value => Number.isFinite(value) && value >= 0;

export function annualBase(monthly, annualExtra) {
  if (monthly.length !== 8 || !monthly.every(amountIsValid) || !amountIsValid(annualExtra)) return null;
  const base = monthly.reduce((sum, amount) => sum + amount, 0) * 12 + annualExtra;
  return Number.isFinite(base) ? base : null;
}

export function project(base, growth, years, reduction) {
  if (!amountIsValid(base) || !amountIsValid(growth) || growth > 0.1 ||
      !Number.isInteger(years) || years < 1 || years > 30 ||
      !amountIsValid(reduction) || reduction > 1) return null;

  let total = 0;
  for (let year = 0; year < years; year++) total += base * (1 + growth) ** year;
  if (!Number.isFinite(total)) return null;
  const optimized = total * (1 - reduction);
  return [total, optimized, total - optimized];
}

export function audit(rows, oneTime) {
  if (!amountIsValid(oneTime)) return null;
  let original = 0;
  let revised = 0;
  for (const [amount, frequency, decision, revisedCost] of rows) {
    if (!amountIsValid(amount) || !frequencies.includes(frequency) ||
        !decisions.includes(decision) || (needsRevision(decision) && !amountIsValid(revisedCost))) return null;
    const recurring = amount * frequency;
    original += recurring;
    if (decision === 'keep') revised += recurring;
    else if (needsRevision(decision)) revised += revisedCost;
  }
  const difference = original - revised;
  const results = [original, revised, difference, difference - oneTime, difference * 10];
  return results.every(Number.isFinite) ? results : null;
}
