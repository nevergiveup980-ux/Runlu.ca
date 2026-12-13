/* One job ID follows each document, as in the recovered U2 workflow. */
(() => {
  "use strict";
  const stages = ["quotes", "sales", "purchase", "inventory", "install", "invoices", "payments"];
  const initial = () => ({
    version: 1, next: 4, jobs: [
      { id: 1, customer: 1, material: 1, quantity: 12, unit: 2950, stage: 0, date: "" },
      { id: 2, customer: 2, material: 2, quantity: 8, unit: 3200, stage: 7, supplier: 1, date: "2026-12-15", received: 25600 }
    ], customers: [
      { id: 1, name: "Fictional Client A", note: "client-a@example.invalid" },
      { id: 2, name: "Fictional Client B", note: "client-b@example.invalid" }
    ], materials: [
      { id: 1, name: "Demo · Pebble Plank", stock: 24 }, { id: 2, name: "Demo · Cloud Tile", stock: 16 }
    ], suppliers: [{ id: 1, name: "Fictional Supply Co." }, { id: 2, name: "Demo Ridge Distribution" }],
    activity: []
  });
  const linesFor = job => job.lines || [{
    material: job.material, quantity: job.quantity, unit: job.unit,
    supplier: job.supplier, received: job.receivedStock || 0
  }];
  const total = job => linesFor(job).reduce((sum, line) => sum + line.quantity * line.unit, 0);
  const unitsByMaterial = lines => {
    const amounts = new Map();
    for (const line of lines) amounts.set(line.material, (amounts.get(line.material) || 0) + line.quantity);
    return amounts;
  };
  function reservedUnits(state, material) {
    return state.jobs.filter(job => job.stage === 3 || job.stage === 4)
      .flatMap(linesFor).filter(line => line.material === material)
      .reduce((sum, line) => sum + (line.received || 0), 0);
  }
  const issue = key => { throw new Error(key); };
  const positive = value => Number.isSafeInteger(value) && value > 0;
  function apply(state, {type, id, values = {}}) {
    const next = JSON.parse(JSON.stringify(state));
    const job = next.jobs.find(row => row.id === id);
    if (type === "advance") {
      if (!job || job.stage >= 7) issue("invalid");
      const lines = linesFor(job);
      if (job.stage === 2) {
        const sources = values.sources;
        if (!Array.isArray(sources) || sources.length !== lines.length
          || sources.some(supplier => supplier !== 0 && !next.suppliers.some(row => row.id === supplier))) issue("invalid");
        const fromStock = lines.filter((line, index) => sources[index] === 0);
        for (const [material, quantity] of unitsByMaterial(fromStock)) {
          if (next.materials.find(item => item.id === material).stock - reservedUnits(next, material) < quantity) issue("shortStock");
        }
        job.lines = lines.map((line, index) => ({
          ...line, supplier: sources[index], received: sources[index] === 0 ? line.quantity : 0
        }));
        job.stage = job.lines.every(line => line.received === line.quantity) ? 4 : 3;
        next.activity.unshift({ type, id });
        return next;
      }
      if (job.stage === 3) {
        const quantities = values.quantities;
        if (!Array.isArray(quantities) || quantities.length !== lines.length
          || !quantities.some(positive)
          || quantities.some((qty, index) => !Number.isSafeInteger(qty) || qty < 0
            || qty > lines[index].quantity - (lines[index].received || 0))) issue("invalid");
        job.lines = lines.map((line, index) => {
          const quantity = quantities[index];
          const material = next.materials.find(row => row.id === line.material);
          if (!Number.isSafeInteger(material.stock + quantity)) issue("invalid");
          material.stock += quantity;
          return { ...line, received: (line.received || 0) + quantity };
        });
        if (job.lines.every(line => line.received === line.quantity)) job.stage = 4;
        next.activity.unshift({ type, id });
        return next;
      }
      if (job.stage === 4) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date || "")) issue("invalid");
        for (const [materialId, quantity] of unitsByMaterial(lines)) {
          const material = next.materials.find(row => row.id === materialId);
          if (material.stock < quantity) issue("shortStock");
          material.stock -= quantity;
        }
        job.date = values.date;
      }
      if (job.stage === 6) {
        if (!values.amount || !positive(values.amount) || (job.received || 0) + values.amount > total(job)) issue("invalid");
        job.received = (job.received || 0) + values.amount;
      }
      if (job.stage !== 6 || job.received === total(job)) job.stage++;
    } else if (type === "jobs") {
      const lines = linesFor(values).map(({material, quantity, unit, area = "", dimensions = ""}) =>
        ({material, quantity, unit, area, dimensions}));
      if (!next.customers.some(row => row.id === values.customer) || !lines.length || lines.length > 20
        || lines.some(line => !next.materials.some(row => row.id === line.material) || !positive(line.quantity) || !positive(line.unit))
        || !Number.isSafeInteger(total({lines})) || (id && (!job || job.stage !== 0))) issue("invalid");
      const details = { customer: values.customer, assessment: values.assessment || "", lines };
      if (job) Object.assign(job, details);
      else next.jobs.push({ ...details, id: next.next++, stage: 0, date: "" });
    } else if (type === "jobsDelete") {
      if (!job || job.stage !== 0) issue("linked");
      next.jobs = next.jobs.filter(row => row.id !== id);
    } else {
      const list = { customers: next.customers, materials: next.materials, suppliers: next.suppliers }[type.replace(/Delete$/, "")];
      if (!list) issue("invalid");
      const row = list.find(item => item.id === id);
      if (type.endsWith("Delete")) {
        if (!row || next.jobs.some(item => item.customer === id && type === "customersDelete"
          || type === "materialsDelete" && linesFor(item).some(line => line.material === id)
          || type === "suppliersDelete" && linesFor(item).some(line => line.supplier === id))) issue("linked");
        list.splice(list.indexOf(row), 1);
      } else {
        if (!values.name?.trim() || (type === "materials" && (!Number.isSafeInteger(values.stock) || values.stock < 0))) issue("invalid");
        if (row && type === "materials" && values.stock < reservedUnits(next, row.id)) issue("shortStock");
        if (row) Object.assign(row, values);
        else list.push({ ...values, id: next.next++ });
      }
    }
    next.activity.unshift({ type, id: id || next.next - 1 });
    return next;
  }
  globalThis.FlooringDemoModel = { initial, apply, stages, total, linesFor };
})();
