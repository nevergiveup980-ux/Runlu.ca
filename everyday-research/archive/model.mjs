export const fields = {
  initial: { min: 0 },
  growth: { min: 0 },
  years: { min: 1, max: 50, integer: true },
  monthly: { min: 0 },
  rate: { min: 0, max: 5 },
  disk: { min: 0 },
  diskTB: { min: 0, positive: true },
  cloudTB: { min: 0, positive: true },
  cycle: { min: 1, max: 10, integer: true },
};

export function accepts(field, value) {
  const { min, max = Infinity, positive, integer } = fields[field];
  return Number.isFinite(value) && value >= min && value <= max &&
    (!positive || value > 0) && (!integer || Number.isInteger(value));
}

export function plan(values) {
  if (!Object.keys(fields).every(field => accepts(field, values[field]))) return null;
  const { initial, growth, years, monthly, rate, disk, diskTB, cloudTB, cycle } = values;
  const archiveAt = year => initial + growth * year;
  const finalGB = archiveAt(years);
  const cloudCapacityGB = cloudTB * 1000;
  const diskCapacityGB = diskTB * 1000;
  if (![finalGB, cloudCapacityGB, diskCapacityGB].every(Number.isFinite)) return null;

  let cloudCost = 0;
  for (let year = 0; year < years; year++) {
    cloudCost += monthly * 12 * (1 + rate / 100) ** year;
  }
  let localCost = 0;
  for (let year = 0; year < years; year += cycle) {
    const disksPerCopy = Math.max(1, Math.ceil(archiveAt(Math.min(years, year + cycle)) / diskCapacityGB));
    if (!Number.isSafeInteger(disksPerCopy)) return null;
    localCost += (disk * disksPerCopy) * 2;
  }
  const combinedCost = cloudCost + localCost;
  if (!Number.isFinite(combinedCost)) return null;
  return {
    finalGB, cloudCost, localCost, combinedCost,
    cloudCapacityWarning: finalGB > cloudCapacityGB,
    noHeadroom: finalGB === cloudCapacityGB,
  };
}
