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
    ], suppliers: [{ id: 1, name: "Fictional Supply Co." }],
    activity: []
  });
  const total = job => job.quantity * job.unit;
  const issue = key => { throw new Error(key); };
  const positive = value => Number.isSafeInteger(value) && value > 0;
  function apply(state, {type, id, values = {}}) {
    const next = JSON.parse(JSON.stringify(state));
    const job = next.jobs.find(row => row.id === id);
    if (type === "advance") {
      if (!job || job.stage >= 7) issue("invalid");
      if (job.stage === 2) {
        if (!next.suppliers.some(row => row.id === values.supplier)) issue("invalid");
        job.supplier = values.supplier;
      }
      if (job.stage === 3) {
        const material = next.materials.find(row => row.id === job.material);
        material.stock += job.quantity;
        job.receivedStock = job.quantity;
      }
      if (job.stage === 4) {
        const material = next.materials.find(row => row.id === job.material);
        if (material.stock < job.quantity) issue("shortStock");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date || "")) issue("invalid");
        material.stock -= job.quantity;
        job.date = values.date;
      }
      if (job.stage === 6) {
        if (!values.amount || !positive(values.amount) || (job.received || 0) + values.amount > total(job)) issue("invalid");
        job.received = (job.received || 0) + values.amount;
      }
      if (job.stage !== 6 || job.received === total(job)) job.stage++;
    } else if (type === "jobs") {
      if (!next.customers.some(row => row.id === values.customer) || !next.materials.some(row => row.id === values.material)
        || !positive(values.quantity) || !positive(values.unit) || !Number.isSafeInteger(total(values))
        || (id && (!job || job.stage !== 0))) issue("invalid");
      if (job) Object.assign(job, values);
      else next.jobs.push({ ...values, id: next.next++, stage: 0, date: "" });
    } else if (type === "jobsDelete") {
      if (!job || job.stage !== 0) issue("linked");
      next.jobs = next.jobs.filter(row => row.id !== id);
    } else {
      const list = { customers: next.customers, materials: next.materials, suppliers: next.suppliers }[type.replace(/Delete$/, "")];
      if (!list) issue("invalid");
      const row = list.find(item => item.id === id);
      if (type.endsWith("Delete")) {
        if (!row || next.jobs.some(item => item.customer === id && type === "customersDelete"
          || item.material === id && type === "materialsDelete" || item.supplier === id && type === "suppliersDelete")) issue("linked");
        list.splice(list.indexOf(row), 1);
      } else {
        if (!values.name?.trim() || (type === "materials" && (!Number.isSafeInteger(values.stock) || values.stock < 0))) issue("invalid");
        if (row) Object.assign(row, values);
        else list.push({ ...values, id: next.next++ });
      }
    }
    next.activity.unshift({ type, id: id || next.next - 1 });
    return next;
  }
  globalThis.FlooringDemoModel = { initial, apply, stages, total };
})();
