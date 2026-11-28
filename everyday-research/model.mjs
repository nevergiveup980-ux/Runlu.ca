export function createModel(data) {
  const { years, baseline, defaults } = data;
  const oldFixed = Object.values(baseline.old).reduce((sum, cost) => sum + cost, 0) - baseline.old.maintenance;
  // The new baseline energy bill already reflects the default savings.
  const oldEnergy = baseline.new.energy + defaults.annual_energy_savings * years;
  const newFixed = baseline.new.maintenance + oldEnergy + baseline.new.insurance + baseline.new.purchase_tax_financing;
  const maxSavings = oldEnergy / years;

  function calculate(r, d, e) {
    if (![r, d, e].every(value => Number.isFinite(value) && value >= 0) || e > maxSavings) return null;
    const old = oldFixed + years * r;
    const newCost = d + newFixed - years * e;
    if (!Number.isFinite(old) || !Number.isFinite(newCost)) return null;
    return { old, new: newCost, difference: newCost - old, breakEven: (newCost - oldFixed) / years };
  }

  return { calculate, maxSavings };
}
