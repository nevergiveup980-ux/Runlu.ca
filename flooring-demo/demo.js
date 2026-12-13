(() => {
  "use strict";
  const { initial, apply, stages, total, linesFor } = FlooringDemoModel;
  const { locales, translate } = FlooringDemoLanguage;
  const $ = id => document.getElementById(id);
  const sections = ["customers", ...stages, "admin"];
  const stepActions = ["acceptQuote", "createPO", "orderMaterials", "receive", "finish", "issueInvoice", "recordPayment"];
  const storageKey = "runlu_fos_demo_session_v1";
  const guideKey = storageKey + "_guide_seen";
  const requested = new URLSearchParams(location.search).get("lang");
  let locale = locales.includes(requested) ? requested : "en";
  let active = "customers";
  let attentionFilter = "allOpen";
  const attentionStages = {needsMaterial: [2, 3], readyForInstall: [4], awaitingPayment: [6]};
  let state = initial();
  let onSubmit;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (saved?.version === state.version) state = saved;
  } catch { /* The demo can also run with storage disabled. */ }

  const t = key => translate(key, locale);
  const money = cents => new Intl.NumberFormat(locale, { style: "currency", currency: "CAD" }).format(cents / 100);
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(key, action, relative = false) {
    const node = element("button", t(key), relative ? "secondary" : "");
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  }
  function setState(next) {
    state = next;
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* In-memory state remains available. */ }
  }
  function change(type, id, values, goTo) {
    setState(apply(state, {type, id, values}));
    if (goTo === "nextStage") active = stages[state.jobs.find(job => job.id === id).stage] || "payments";
    else if (goTo) active = goTo;
    render();
    $("notice").textContent = t("change");
  }
  function perform(action) {
    try { action(); } catch (error) { $("notice").textContent = t(error.message in FlooringDemoLanguage.words ? error.message : "invalid"); }
  }
  function field({ key, name = key, value = "", choices, type = "text", optional = false, max }) {
    const label = element("label", t(key));
    const input = element(choices ? "select" : "input");
    input.name = name;
    input.required = !optional;
    if (choices) {
      for (const item of choices) input.add(new Option(item.name, item.id));
    } else {
      input.type = type;
      input.maxLength = 120;
      if (type === "number") {
        input.min = "0";
        input.step = ["unit", "amount"].includes(key) ? ".01" : "1";
        if (max !== undefined) input.max = String(max);
      }
    }
    if (value !== "") input.value = value;
    label.append(input);
    return label;
  }
  function form(title, fields, callback) {
    $("editor-title").textContent = t(title);
    $("form-error").textContent = "";
    $("fields").replaceChildren(...fields.map(field));
    onSubmit = callback;
    $("editor").showModal();
  }
  function editEntity(type, row = {}) {
    const fields = [{ key: "name", value: row.name }];
    if (type === "customers") fields.push({ key: "note", value: row.note, optional: true });
    if (type === "materials") fields.push({ key: "stock", value: row.stock ?? 0, type: "number" });
    form(row.id ? "edit" : "add", fields, values => {
      const record = { name: values.name.trim() };
      if (type === "customers") record.note = values.note.trim();
      if (type === "materials") record.stock = Number(values.stock);
      change(type, row.id, record);
    });
  }
  function quote(row = {}, customer) {
    if (!state.customers.length || !state.materials.length) {
      $("notice").textContent = t("invalid");
      return;
    }
    const group = element("div", "", "quote-lines");
    let lineId = 0;
    function addLine(line = {}) {
      const key = String(lineId++);
      const item = element("fieldset", "", "quote-line");
      item.dataset.line = key;
      item.append(element("legend", t("lineItem")), ...[
        { key: "material", choices: state.materials, value: line.material },
        { key: "quantity", value: line.quantity ?? 1, type: "number" },
        { key: "unit", value: line.unit ? line.unit / 100 : 25, type: "number" },
        { key: "area", value: line.area, optional: true },
        { key: "dimensions", value: line.dimensions, optional: true }
      ].map(spec => field({ ...spec, name: spec.key + key })));
      item.append(button("removeLine", () => {
        if (group.children.length > 1) item.remove();
      }, true));
      group.append(item);
    }
    form(row.id ? "edit" : "createQuote", [
      { key: "customer", choices: state.customers, value: customer || row.customer },
      { key: "assessment", value: row.assessment, optional: true }
    ], values => {
      const lines = Array.from(group.children, ({dataset: {line}}) => ({
        material: Number(values["material" + line]), quantity: Number(values["quantity" + line]),
        unit: Math.round(Number(values["unit" + line]) * 100),
        area: values["area" + line].trim(), dimensions: values["dimensions" + line].trim()
      }));
      change("jobs", row.id, {customer: Number(values.customer), assessment: values.assessment.trim(), lines}, "quotes");
    });
    for (const line of row.id ? linesFor(row) : [{}]) addLine(line);
    $("fields").append(group, button("addLine", () => {
      if (group.children.length < 20) addLine();
    }, true));
  }
  const materialName = id => state.materials.find(item => item.id === id)?.name || "";
  const lineTitle = (line, index) => (index + 1) + " · " + materialName(line.material);
  function advance(row) {
    const key = stepActions[row.stage];
    const nextSection = stages[row.stage + 1] || "payments";
    if (row.stage === 2) {
      const lines = linesFor(row);
      const choices = [{id: 0, name: t("availableStock")}, ...state.suppliers];
      form(key, lines.map((line, index) => ({
        key: lineTitle(line, index), name: "source" + index, choices, value: state.suppliers[0]?.id ?? 0
      })), values => change("advance", row.id, {
        sources: lines.map((line, index) => Number(values["source" + index]))
      }, "nextStage"));
    } else if (row.stage === 3) {
      const lines = linesFor(row);
      form(key, lines.flatMap((line, index) => {
        const remaining = line.quantity - (line.received || 0);
        return remaining ? [{key: lineTitle(line, index) + " · " + t("remaining") + " " + remaining,
          name: "receipt" + index, type: "number", value: remaining, max: remaining}] : [];
      }), values => change("advance", row.id, {
        quantities: lines.map((line, index) => Number(values["receipt" + index] || 0))
      }, "nextStage"));
    } else if (row.stage === 4) {
      form(key, [{ key: "date", type: "date", value: row.date }], values => change("advance", row.id, {date: values.date}, nextSection));
    } else if (row.stage === 6) {
      form(key, [{ key: "amount", type: "number", value: (total(row) - (row.received || 0)) / 100 }], values =>
        change("advance", row.id, {amount: Math.round(Number(values.amount) * 100)}, nextSection));
    } else {
      perform(() => change("advance", row.id, {}, nextSection));
    }
  }
  function remove(type, id) {
    if (confirm(t("removeConfirm"))) perform(() => change(type + "Delete", id));
  }
  function card(title, detail, actions = []) {
    const node = element("article", "", "record");
    const summary = element("div");
    summary.append(element("h3", title));
    if (detail) summary.append(element("p", detail));
    node.append(summary);
    if (actions.length) {
      const controls = element("div", "", "actions");
      controls.append(...actions);
      node.append(controls);
    }
    return node;
  }
  function entityCard(type, row) {
    const actions = [button("edit", () => editEntity(type, row), true), button("remove", () => remove(type, row.id), true)];
    if (type === "customers") actions.unshift(button("createQuote", () => quote({}, row.id)));
    return card(row.name, type === "materials" ? t("stock") + " · " + row.stock : row.note, actions);
  }
  function jobCard(row) {
    const step = stages[row.stage];
    const customer = state.customers.find(item => item.id === row.customer);

    const actions = [];
    if (step === active) actions.push(button(stepActions[row.stage], () => advance(row)));
    if (active === "quotes" && row.stage === 0) actions.push(button("edit", () => quote(row), true), button("remove", () => remove("jobs", row.id), true));
    const balance = active === "payments" ? " · " + t("balance") + " " + money(total(row) - (row.received || 0)) : "";
    if (["quotes", "purchase", "invoices"].includes(active)) {
      actions.push(button("printDocument", () => printDocument(row, active), true));
    }
    const stage = step ? t(step) : t("paid");
    const date = row.date ? " · " + new Intl.DateTimeFormat(locale, {dateStyle:"medium", timeZone:"UTC"}).format(new Date(row.date + "T00:00:00Z")) : "";
    const job = card("DEMO-" + row.id + " · " + customer?.name, [money(total(row)), stage].join(" · ") + balance + date, actions);
    const details = element("ul", "", "job-lines");
    linesFor(row).forEach((line, index) => {
      const source = line.supplier === 0 ? t("availableStock") : state.suppliers.find(item => item.id === line.supplier)?.name;
      const progress = source && ["purchase", "inventory"].includes(active)
        ? [source, t("receivedUnits") + " " + (line.received || 0) + "/" + line.quantity] : [];
      details.append(element("li", [lineTitle(line, index), line.quantity + " " + t("quantity"), line.area, line.dimensions, ...progress].filter(Boolean).join(" · ")));
    });
    job.firstElementChild.append(details);
    return job;
  }
  function printDocument(row, section) {
    const labels = {quotes: "estimateDocument", purchase: "purchaseDocument", invoices: "invoiceDocument"};
    const customer = state.customers.find(item => item.id === row.customer);
    const sheet = $("print-sheet");
    const purchase = section === "purchase";
    const table = element("table", "", "print-lines");
    const header = table.createTHead().insertRow();
    const columns = ["material", "quantity", ...(purchase ? ["supplier", "remaining"] : ["unit", "lineTotal"])];
    for (const key of columns) {
      const cell = element("th", t(key));
      cell.scope = "col";
      header.append(cell);
    }
    const body = table.createTBody();
    for (const [index, line] of linesFor(row).entries()) {
      const source = line.supplier === 0 ? t("availableStock") : state.suppliers.find(item => item.id === line.supplier)?.name;
      const material = [lineTitle(line, index), line.area, line.dimensions].filter(Boolean).join(" · ");
      const amounts = purchase
        ? [source || "—", String(line.quantity - (line.received || 0))]
        : [money(line.unit), money(line.quantity * line.unit)];
      const detail = body.insertRow();
      for (const value of [material, String(line.quantity), ...amounts]) detail.insertCell().textContent = value;
    }
    sheet.replaceChildren(
      element("p", "RUNLU FLOORING OS · DEMO MODE"), element("h1", t(labels[section])),
      element("p", "DEMO-" + row.id + " · " + customer?.name),
      table
    );
    if (section === "quotes" && row.assessment) sheet.append(element("p", t("assessment") + " · " + row.assessment));
    if (!purchase) sheet.append(element("strong", t("documentTotal") + " · " + money(total(row))));
    if (section === "invoices") sheet.append(element("p", t("balance") + " · " + money(total(row) - (row.received || 0))));
    window.print();
  }
  function renderQueue() {
    const queue = $("attention-list");
    const open = state.jobs.filter(job => job.stage < stages.length);
    const filters = Object.keys(attentionStages);
    const counts = Object.fromEntries(filters.map(key => [key, open.filter(job => attentionStages[key].includes(job.stage)).length]));
    const jobs = attentionFilter === "allOpen" ? open : open.filter(job => attentionStages[attentionFilter].includes(job.stage));
    $("attention-filters").replaceChildren(...["allOpen", ...filters].map(key => {
      const control = button(key, () => {
        attentionFilter = key;
        renderQueue();
        $("attention-filters").querySelector('[aria-pressed="true"]').focus();
      }, true);
      control.textContent += " · " + (counts[key] ?? open.length);
      control.setAttribute("aria-pressed", String(key === attentionFilter));
      return control;
    }));
    queue.replaceChildren(...jobs.map(job => {
      const row = element("li", "", "attention-item");
      const customer = state.customers.find(item => item.id === job.customer);
      row.append(element("span", "DEMO-" + job.id + " · " + customer?.name + " · " + t(stepActions[job.stage])), button("openJob", () => {
        active = stages[job.stage];
        render();
        const target = $("records").querySelector('[data-job="' + job.id + '"]');
        target?.querySelector("button")?.focus();
        target?.scrollIntoView({block:"nearest"});
      }, true));
      return row;
    }));
    $("attention-empty").hidden = jobs.length > 0;
  }
  function renderMetrics() {
    const rows = [
      ["openJobs", state.jobs.filter(job => job.stage < stages.length).length],
      ["settledJobs", state.jobs.filter(job => job.stage === stages.length).length],
      ["openBalance", money(state.jobs.filter(job => stages[job.stage] === "payments")
        .reduce((balance, job) => balance + total(job) - (job.received || 0), 0))]
    ];
    $("metrics").replaceChildren(...rows.map(([key, value]) => {
      const cell = element("div");
      cell.append(element("dt", t(key)), element("dd", String(value)));
      return cell;
    }));
  }
  function render() {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : locale;
    document.title = t("demoTitle");
    $("language").value = locale;
    for (const node of document.querySelectorAll("[data-text]")) node.textContent = t(node.dataset.text);
    renderMetrics();
    renderQueue();
    $("notice").textContent = "";
    $("modules").setAttribute("aria-label", t("modules"));
    $("modules").replaceChildren(...sections.map(key => {
      const tab = button(key, () => { active = key; render(); $("modules").querySelector('[aria-current="true"]').focus(); });
      tab.setAttribute("aria-current", String(active === key));
      return tab;
    }));
    $("heading").textContent = t(active);
    $("description").textContent = t(active + "Help");
    const actions = { customers: () => editEntity("customers"), quotes: () => quote(), inventory: () => editEntity("materials"), admin: () => editEntity("suppliers") };
    $("toolbar").replaceChildren(...(actions[active] ? [button("add", actions[active])] : []));
    const cards = state.jobs.filter(row => stages.indexOf(active) >= 0 && row.stage >= stages.indexOf(active)).map(row => { const card = jobCard(row); card.dataset.job = row.id; return card; });
    if (active === "customers") cards.push(...state.customers.map(row => entityCard("customers", row)));
    if (active === "inventory") cards.push(element("h3", t("materials")), ...state.materials.map(row => entityCard("materials", row)));
    if (active === "admin") {
      cards.push(element("h3", t("suppliers")), ...state.suppliers.map(row => entityCard("suppliers", row)), element("h3", t("activity")));
      cards.push(...state.activity.map(event => card(t("change") + " · #" + event.id)));
    }
    $("records").replaceChildren(...(cards.length ? cards : [element("p", t("empty"))]));
  }
  $("language").addEventListener("change", event => { locale = event.target.value; render(); });
  $("reset").addEventListener("click", () => {
    if (!confirm(t("resetConfirm"))) return;
    setState(initial());
    active = "customers";
    attentionFilter = "allOpen";
    $("guide").open = true;
    render();
  });
  $("cancel").addEventListener("click", () => $("editor").close());
  $("form").addEventListener("submit", event => {
    event.preventDefault();
    try {
      onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
      $("editor").close();
      $("heading").tabIndex = -1;
      $("heading").focus();
    } catch (error) {
      $("form-error").textContent = t(error.message in FlooringDemoLanguage.words ? error.message : "invalid");
    }
  });
  try { $("guide").open = sessionStorage.getItem(guideKey) !== "1"; }
  catch { $("guide").open = true; }
  $("guide").addEventListener("toggle", () => {
    if (!$("guide").open) {
      try { sessionStorage.setItem(guideKey, "1"); } catch { /* Guide remains usable without storage. */ }
    }
  });
  $("close-guide").addEventListener("click", () => {
    $("guide").open = false;
    $("guide").querySelector("summary").focus();
  });
  render();
})();
