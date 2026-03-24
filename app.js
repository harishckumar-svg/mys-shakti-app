(function () {
  const page = document.body.dataset.page || "home";
  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "crew-database-records-v2";
  const STORAGE_KEY_LOCOMOTIVES = "locomotive-database-records-v1";
  const STORAGE_KEY_TRAINS = "train-database-records-v1";
  const STORAGE_KEY_LISTS = "crew-dropdown-lists-v1";
  const PROMOTION_RULES = {
    ALP: ["Sr.ALP"],
    "SR.ALP": ["SHT", "LPG"],
    SHT: ["SSHT"],
    SSHT: ["LPG"],
    LPG: ["LPP", "CLI"],
    LPP: ["LPM", "CLI"],
    LPM: ["CLI"],
    CLI: [],
  };
  const LIST_DEFAULTS = {
    crewLobby: [],
    crewDesg: ["ALP", "Sr.ALP", "SHT", "SSHT", "LPG", "LPP", "LPM", "CLI"],
    officeName: [],
    trainingType: ["AIM", "GPM", "CPPM", "ARM", "PRM", "APTITUDE", "PERIODICAL MEDICAL EXAMINATION"],
    trainingCentre: ["MDDTI/SBC", "MDTI/DWR", "MDTI/AP", "ZRTI/AVD", "ETTC/BZA"],
    territoryType: ["AUTOMATIC", "ABSOLUTE"],
    trafficKavach: ["YES", "NO"],
  };
  const LIST_LABELS = {
    crewLobby: "Crew Lobby",
    crewDesg: "Crew Designation",
    officeName: "Office Name",
    trainingType: "Training Type",
    trainingCentre: "Training Centre",
    territoryType: "Territory Type",
    trafficKavach: "KAVACH",
  };
  const TRAINING_RULES = {
    AIM: ["ALP"],
    GPM: ["ALP", "SR.ALP"],
    CPPM: ["LPG"],
    ARM: ["ALP", "SR.ALP"],
    PRM: ["LPG", "LPP", "LPM", "SHT", "SSHT"],
    APTITUDE: ["LPG", "LPP", "LPM"],
  };
  const LOCO_TYPES = ["WDP4", "WDG4", "WDP4D", "WDG4G", "WDG6G", "WAP5", "WAP7", "WAP9", "WAG5", "WAG7", "WAG9", "VANDE BHARAT", "TOWER WAGON", "SPIC", "MEMU"];
  const TENURE_POSTS = ["Crew Controller", "Traction Loco Controller"];
  const TERMINATION_REASONS = ["Superannuation", "Voluntary Retirement", "Resignation", "Removal", "Transfer to Other Division or Railway"];
  const emptyForm = { recordId: "", crewName: "", pfNo: "", hrmsId: "", fathersName: "", crewLobby: "", crewDesg: "", cugSim: "", dateOfBirth: "", dateOfRetirement: "" };
  const emptyLocomotiveForm = { recordId: "", consistType: "", locomotiveNumber1: "", locomotiveNumber2: "", locomotiveNumber3: "", homeShed: "", locoType: "", traction: "" };
  const emptyTrainForm = { recordId: "", trainName: "", consistType: "", loadOnTrain: "", bpcNo: "", bpcValidity: "", locomotive1: "", locomotive2: "", locomotive3: "" };
  const state = {
    records: loadRecords(),
    locomotiveRecords: loadLocomotiveRecords(),
    trainRecords: loadTrainRecords(),
    customLists: loadCustomLists(),
    listRemovals: loadListRemovals(),
    selectedId: "",
    selectedLocomotiveId: "",
    selectedFreightTrainId: "",
    selectedCoachingTrainId: "",
    filters: { search: "", crewLobby: "", crewDesg: "" },
    promotionFilters: { search: "", crewLobby: "", crewDesg: "" },
    promotionCheckedIds: [],
    trainingFilters: { search: "", crewLobby: "", crewDesg: "" },
    trainingCheckedIds: [],
    competencyFilters: { search: "", crewLobby: "", crewDesg: "" },
    competencyCheckedIds: [],
    trafficFilters: { search: "", crewLobby: "", crewDesg: "" },
    trafficCheckedIds: [],
    tenureFilters: { search: "", crewLobby: "", crewDesg: "" },
    tenureCheckedIds: [],
    officeFilters: { search: "", crewLobby: "", crewDesg: "" },
    officeCheckedIds: [],
    terminationFilters: { search: "", crewLobby: "", crewDesg: "" },
    terminationCheckedIds: [],
  };

  function nv(v) { return String(v || "").replace(/\s+/g, " ").trim(); }
  function nd(v) {
    const t = nv(v);
    if (!t) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    const m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const d = new Date(t);
    return Number.isNaN(d.getTime()) ? t : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function calcDor(dob) {
    const d = nd(dob);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
    const [, y, m] = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const last = new Date(Number(y) + 60, Number(m), 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, "0")}-${String(last.getDate()).padStart(2, "0")}`;
  }
  function addYears(dateText, years) {
    const d = nd(dateText);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
    const [year, month, day] = d.split("-").map(Number);
    const next = new Date(year + years, month - 1, day);
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
  }
  function rid(r) { return [r.pfNo, r.hrmsId, r.crewName].map(nv).join("|") || `CREW-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function lrid(r) { return [r.consistType, ...(r.locomotiveNumbers || [r.locomotiveNumber1, r.locomotiveNumber2, r.locomotiveNumber3]), r.homeShed, r.locoType].map(nv).join("|") || `LOCO-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function trid(r) { return [r.category, r.trainName, r.consistType, ...(r.locomotiveNumbers || [r.locomotive1, r.locomotive2, r.locomotive3])].map(nv).join("|") || `TRAIN-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
  function dkey(v) { return nv(v).toUpperCase(); }
  function normalizeRecord(r, source) {
    const o = {
      id: nv(r.id) || rid(r),
      crewName: nv(r.crewName), pfNo: nv(r.pfNo), hrmsId: nv(r.hrmsId), fathersName: nv(r.fathersName),
      crewLobby: nv(r.crewLobby), crewDesg: nv(r.crewDesg), cugSim: nv(r.cugSim),
      dateOfBirth: nd(r.dateOfBirth), dateOfRetirement: nd(r.dateOfRetirement) || calcDor(r.dateOfBirth),
      promotionHistory: Array.isArray(r.promotionHistory) ? r.promotionHistory.map((p) => ({ from: nv(p.from), to: nv(p.to), orderNumber: nv(p.orderNumber), orderDate: nd(p.orderDate) })) : [],
      trainingHistory: Array.isArray(r.trainingHistory) ? r.trainingHistory.map((t) => ({ trainingType: nv(t.trainingType), trainingCentre: nv(t.trainingCentre), completionDate: nd(t.completionDate), dueDate: nd(t.dueDate), result: nv(t.result) })) : [],
      locoCompetency: Array.isArray(r.locoCompetency) ? [...new Set(r.locoCompetency.map(nv).filter(Boolean))] : [],
      trafficCompetency: {
        territoryType: nv(r.trafficCompetency?.territoryType),
        kavach: nv(r.trafficCompetency?.kavach),
      },
      officeAdjustment: {
        officeName: nv(r.officeAdjustment?.officeName),
        status: nv(r.officeAdjustment?.status),
        markedAt: nd(r.officeAdjustment?.markedAt),
        relievedAt: nd(r.officeAdjustment?.relievedAt),
      },
      serviceTermination: {
        reason: nv(r.serviceTermination?.reason),
        terminationDate: nd(r.serviceTermination?.terminationDate),
        status: nv(r.serviceTermination?.status),
      },
      tenurePost: {
        postName: nv(r.tenurePost?.postName),
        parentDesignation: nv(r.tenurePost?.parentDesignation) || nv(r.crewDesg),
        orderNumber: nv(r.tenurePost?.orderNumber),
        orderDate: nd(r.tenurePost?.orderDate),
        completionDate: nd(r.tenurePost?.completionDate),
        status: nv(r.tenurePost?.status),
        relieveDate: nd(r.tenurePost?.relieveDate),
      },
      source: nv(r.source) || source, sourceRow: r.sourceRow || "", updatedAt: r.updatedAt || new Date().toISOString(),
    };
    o.id = rid(o);
    return o;
  }
  function loadRecords() {
    const seed = Array.isArray(window.CREW_SEED_DATA) ? window.CREW_SEED_DATA.map((r) => normalizeRecord(r, "Excel")) : [];
    const cached = localStorage.getItem(STORAGE_KEY);
    if (!cached) return seed;
    try { return JSON.parse(cached).map((r) => normalizeRecord(r, r.source || "Local")); } catch { return seed; }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records)); }
  function normalizeLocomotiveRecord(r, source) {
    const consistType = nv(r.consistType) || "SINGLE HEAD";
    const locomotiveNumbers = Array.isArray(r.locomotiveNumbers)
      ? r.locomotiveNumbers.map(nv).filter(Boolean)
      : [r.locomotiveNumber1, r.locomotiveNumber2, r.locomotiveNumber3, r.locomotiveNumber].map(nv).filter(Boolean);
    const o = {
      id: nv(r.id) || lrid(r),
      consistType,
      locomotiveNumbers: locomotiveNumbers.slice(0, consistType === "TRIPLE HEAD" ? 3 : consistType === "MULTIPLE UNIT" ? 2 : 1),
      homeShed: nv(r.homeShed),
      locoType: nv(r.locoType),
      traction: nv(r.traction),
      source: nv(r.source) || source,
      updatedAt: r.updatedAt || new Date().toISOString(),
    };
    o.id = lrid(o);
    return o;
  }
  function loadLocomotiveRecords() {
    const cached = localStorage.getItem(STORAGE_KEY_LOCOMOTIVES);
    if (!cached) return [];
    try { return JSON.parse(cached).map((r) => normalizeLocomotiveRecord(r, r.source || "Local")); } catch { return []; }
  }
  function saveLocomotives() { localStorage.setItem(STORAGE_KEY_LOCOMOTIVES, JSON.stringify(state.locomotiveRecords)); }
  function normalizeTrainRecord(r, source) {
    const consistType = nv(r.consistType);
    const locomotiveNumbers = Array.isArray(r.locomotiveNumbers)
      ? r.locomotiveNumbers.map(nv).filter(Boolean)
      : [r.locomotive1, r.locomotive2, r.locomotive3].map(nv).filter(Boolean);
    const count = consistType === "TH" ? 3 : consistType === "MU" ? 2 : consistType === "SH" ? 1 : 0;
    const o = {
      id: nv(r.id) || trid(r),
      category: nv(r.category),
      trainName: nv(r.trainName),
      consistType,
      loadOnTrain: nv(r.loadOnTrain),
      bpcNo: nv(r.bpcNo),
      bpcValidity: nd(r.bpcValidity),
      locomotiveNumbers: locomotiveNumbers.slice(0, count),
      source: nv(r.source) || source,
      updatedAt: r.updatedAt || new Date().toISOString(),
    };
    o.id = trid(o);
    return o;
  }
  function loadTrainRecords() {
    const cached = localStorage.getItem(STORAGE_KEY_TRAINS);
    if (!cached) return [];
    try { return JSON.parse(cached).map((r) => normalizeTrainRecord(r, r.source || "Local")); } catch { return []; }
  }
  function saveTrains() { localStorage.setItem(STORAGE_KEY_TRAINS, JSON.stringify(state.trainRecords)); }
  function loadCustomLists() {
    const cached = localStorage.getItem(STORAGE_KEY_LISTS);
    if (!cached) return Object.fromEntries(Object.keys(LIST_DEFAULTS).map((key) => [key, [...LIST_DEFAULTS[key]]]));
    try {
      const parsed = JSON.parse(cached);
      return Object.fromEntries(Object.keys(LIST_DEFAULTS).map((key) => [key, Array.isArray(parsed[key]) ? parsed[key].map(nv).filter(Boolean) : [...LIST_DEFAULTS[key]]]));
    } catch {
      return Object.fromEntries(Object.keys(LIST_DEFAULTS).map((key) => [key, [...LIST_DEFAULTS[key]]]));
    }
  }
  function loadListRemovals() {
    const cached = localStorage.getItem(`${STORAGE_KEY_LISTS}-removed`);
    if (!cached) return Object.fromEntries(Object.keys(LIST_DEFAULTS).map((key) => [key, []]));
    try {
      const parsed = JSON.parse(cached);
      return Object.fromEntries(Object.keys(LIST_DEFAULTS).map((key) => [key, Array.isArray(parsed[key]) ? parsed[key].map(nv).filter(Boolean) : []]));
    } catch {
      return Object.fromEntries(Object.keys(LIST_DEFAULTS).map((key) => [key, []]));
    }
  }
  function saveCustomLists() { localStorage.setItem(STORAGE_KEY_LISTS, JSON.stringify(state.customLists)); }
  function saveListRemovals() { localStorage.setItem(`${STORAGE_KEY_LISTS}-removed`, JSON.stringify(state.listRemovals)); }
  function activeRecords() { return state.records.filter((r) => r.serviceTermination?.status !== "TERMINATED"); }
  function terminatedRecords() { return state.records.filter((r) => r.serviceTermination?.status === "TERMINATED"); }
  function listOptions(key) {
    const dynamic = key === "crewLobby"
      ? uniq(activeRecords(), "crewLobby")
      : key === "officeName"
        ? [...new Set(activeRecords().map((r) => nv(r.officeAdjustment?.officeName)).filter(Boolean))].sort()
        : [];
    const removed = new Set((state.listRemovals[key] || []).map(nv));
    return [...new Set([...(LIST_DEFAULTS[key] || []), ...(state.customLists[key] || []), ...dynamic].map(nv).filter(Boolean))]
      .filter((value) => !removed.has(value))
      .sort();
  }
  function sort(records) { return [...records].sort((a, b) => a.crewName.localeCompare(b.crewName)); }
  function uniq(records, key) { return [...new Set(records.map((r) => nv(r[key])).filter(Boolean))].sort(); }
  function uniqBy(records, getter) { return [...new Set(records.map((r) => nv(getter(r))).filter(Boolean))].sort(); }
  function fillSelect(select, values, label) {
    if (!select) return;
    const current = select.value;
    select.innerHTML = "";
    const all = document.createElement("option");
    all.value = "";
    all.textContent = `All ${label}`;
    select.appendChild(all);
    values.forEach((v) => { const o = document.createElement("option"); o.value = v; o.textContent = v; select.appendChild(o); });
    select.value = values.includes(current) ? current : "";
  }
  function fillChoiceSelect(select, values, placeholder) {
    if (!select) return;
    const current = select.value;
    select.innerHTML = "";
    const first = document.createElement("option");
    first.value = "";
    first.textContent = placeholder;
    select.appendChild(first);
    values.forEach((v) => { const o = document.createElement("option"); o.value = v; o.textContent = v; select.appendChild(o); });
    select.value = values.includes(current) ? current : "";
  }
  function renderListManager() {
    const fieldSelect = $("listFieldSelect");
    const body = $("listValuesTableBody");
    if (!fieldSelect || !body) return;
    const current = fieldSelect.value;
    fieldSelect.innerHTML = "";
    Object.entries(LIST_LABELS).forEach(([key, label]) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = label;
      fieldSelect.appendChild(option);
    });
    fieldSelect.value = Object.keys(LIST_LABELS).includes(current) ? current : "crewLobby";
    body.innerHTML = Object.entries(LIST_LABELS).flatMap(([key, label]) => listOptions(key).map((value) => {
      const isDefault = (LIST_DEFAULTS[key] || []).includes(value);
      const action = isDefault
        ? `<span class="source-chip">Default</span>`
        : `<button class="button table-action" type="button" data-list-delete="${key}::${value}">Delete</button>`;
      return `<tr><td>${label}</td><td>${value}</td><td>${action}</td></tr>`;
    })).join("") || `<tr><td colspan="3">No configured values.</td></tr>`;
  }
  function sortLocomotives(records) { return [...records].sort((a, b) => nv(a.locomotiveNumbers?.[0]).localeCompare(nv(b.locomotiveNumbers?.[0]))); }
  function sortedLocomotiveNumberOptions() {
    return [...new Set(sortLocomotives(state.locomotiveRecords).flatMap((r) => r.locomotiveNumbers || []).map(nv).filter(Boolean))];
  }
  function findLocomotiveByNumber(number) {
    const value = nv(number).toUpperCase();
    if (!value) return null;
    return state.locomotiveRecords.find((r) => (r.locomotiveNumbers || []).some((item) => nv(item).toUpperCase() === value)) || null;
  }
  function sortTrains(records) { return [...records].sort((a, b) => a.trainName.localeCompare(b.trainName)); }
  function filteredTrainRecords(category) {
    return sortTrains(state.trainRecords.filter((r) => r.category === category));
  }
  function filteredLocomotiveRecords() {
    const search = nv($("locomotiveSearchInput")?.value).toLowerCase();
    return sortLocomotives(state.locomotiveRecords).filter((r) => !search || [r.consistType, ...(r.locomotiveNumbers || []), r.homeShed, r.locoType, r.traction].some((v) => nv(v).toLowerCase().includes(search)));
  }
  function addListValue() {
    const field = $("listFieldSelect")?.value;
    const value = nv($("listValueInput")?.value);
    const status = $("listManagerStatus");
    if (!field || !LIST_LABELS[field]) {
      if (status) status.textContent = "Select a dropdown field.";
      return;
    }
    if (!value) {
      if (status) status.textContent = "Enter a value to add.";
      return;
    }
    const existing = listOptions(field);
    if (existing.includes(value)) {
      if (status) status.textContent = "Value already exists.";
      return;
    }
    state.customLists[field] = [...(state.customLists[field] || []), value].sort();
    state.listRemovals[field] = (state.listRemovals[field] || []).filter((item) => item !== value);
    saveCustomLists();
    saveListRemovals();
    if ($("listValueInput")) $("listValueInput").value = "";
    if (status) status.textContent = `${value} added to ${LIST_LABELS[field]}.`;
    render();
  }
  function deleteListValue(payload) {
    const status = $("listManagerStatus");
    const [field, ...valueParts] = String(payload || "").split("::");
    const value = valueParts.join("::");
    if (!field || !value || !LIST_LABELS[field]) {
      if (status) status.textContent = "Invalid list value selection.";
      return;
    }
    state.customLists[field] = (state.customLists[field] || []).filter((item) => item !== value);
    state.listRemovals[field] = [...new Set([...(state.listRemovals[field] || []), value])].sort();
    saveCustomLists();
    saveListRemovals();
    if (status) status.textContent = `${value} removed from ${LIST_LABELS[field]}.`;
    render();
  }
  function filteredRecords() {
    const q = state.filters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const currentDesg = effectiveDesignation(r);
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.fathersName, r.crewLobby, currentDesg, r.officeAdjustment?.officeName, r.dateOfBirth, r.dateOfRetirement].some((v) => nv(v).toLowerCase().includes(q));
      return matches && (!state.filters.crewLobby || r.crewLobby === state.filters.crewLobby) && (!state.filters.crewDesg || currentDesg === state.filters.crewDesg);
    });
  }
  function effectiveDesignation(record) {
    return record.tenurePost?.status === "ACTIVE" && record.tenurePost?.postName ? record.tenurePost.postName : record.crewDesg;
  }
  function filteredPromotionRecords() {
    const q = state.promotionFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg].some((v) => v.toLowerCase().includes(q));
      return matches && (!state.promotionFilters.crewLobby || r.crewLobby === state.promotionFilters.crewLobby) && (!state.promotionFilters.crewDesg || r.crewDesg === state.promotionFilters.crewDesg);
    });
  }
  function filteredTrainingRecords() {
    const q = state.trainingFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg].some((v) => v.toLowerCase().includes(q));
      return matches && (!state.trainingFilters.crewLobby || r.crewLobby === state.trainingFilters.crewLobby) && (!state.trainingFilters.crewDesg || r.crewDesg === state.trainingFilters.crewDesg);
    });
  }
  function filteredCompetencyRecords() {
    const q = state.competencyFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg].some((v) => v.toLowerCase().includes(q));
      return matches && (!state.competencyFilters.crewLobby || r.crewLobby === state.competencyFilters.crewLobby) && (!state.competencyFilters.crewDesg || r.crewDesg === state.competencyFilters.crewDesg);
    });
  }
  function filteredTrafficRecords() {
    const q = state.trafficFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg].some((v) => v.toLowerCase().includes(q));
      return matches && (!state.trafficFilters.crewLobby || r.crewLobby === state.trafficFilters.crewLobby) && (!state.trafficFilters.crewDesg || r.crewDesg === state.trafficFilters.crewDesg);
    });
  }
  function filteredTenureRecords() {
    const q = state.tenureFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const tenure = r.tenurePost || {};
      const eligibleParent = ["LPG", "LPP", "LPM"].includes(dkey(tenure.parentDesignation || r.crewDesg));
      const activeTenure = tenure.status === "ACTIVE";
      const eligible = eligibleParent || activeTenure;
      const filterValue = state.tenureFilters.crewDesg;
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg, tenure.postName].some((v) => nv(v).toLowerCase().includes(q));
      const matchesDesignation = !filterValue
        || (["Crew Controller", "Traction Loco Controller"].includes(filterValue)
          ? activeTenure && tenure.postName === filterValue
          : !activeTenure && (tenure.parentDesignation || r.crewDesg) === filterValue);
      return eligible && matches && matchesDesignation && (!state.tenureFilters.crewLobby || r.crewLobby === state.tenureFilters.crewLobby);
    });
  }
  function filteredOfficeRecords() {
    const q = state.officeFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const office = r.officeAdjustment || {};
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg, office.officeName].some((v) => nv(v).toLowerCase().includes(q));
      return matches && (!state.officeFilters.crewLobby || r.crewLobby === state.officeFilters.crewLobby) && (!state.officeFilters.crewDesg || r.crewDesg === state.officeFilters.crewDesg);
    });
  }
  function filteredTerminationRecords() {
    const q = state.terminationFilters.search.toLowerCase();
    return sort(activeRecords()).filter((r) => {
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg].some((v) => nv(v).toLowerCase().includes(q));
      return matches && (!state.terminationFilters.crewLobby || r.crewLobby === state.terminationFilters.crewLobby) && (!state.terminationFilters.crewDesg || r.crewDesg === state.terminationFilters.crewDesg);
    });
  }
  function filteredTerminationArchive() {
    const q = state.terminationFilters.search.toLowerCase();
    return sort(terminatedRecords()).filter((r) => {
      const termination = r.serviceTermination || {};
      const matches = !q || [r.crewName, r.pfNo, r.hrmsId, r.crewLobby, r.crewDesg, termination.reason, termination.terminationDate].some((v) => nv(v).toLowerCase().includes(q));
      return matches && (!state.terminationFilters.crewLobby || r.crewLobby === state.terminationFilters.crewLobby) && (!state.terminationFilters.crewDesg || r.crewDesg === state.terminationFilters.crewDesg);
    });
  }
  function trainingOptionsFor(record) {
    const current = dkey(record?.crewDesg);
    const options = Object.entries(TRAINING_RULES).filter(([, allowed]) => allowed.includes(current)).map(([name]) => name).concat("PERIODICAL MEDICAL EXAMINATION");
    if (["ALP", "SR.ALP"].includes(current) && hasPassedTraining(record, "GPM")) {
      return options.filter((name) => name !== "ARM").concat("PRM").filter((value, index, array) => array.indexOf(value) === index);
    }
    return options;
  }
  function commonTrainingTypes(records) {
    if (!records.length) return [];
    return records.map(trainingOptionsFor).reduce((a, b) => a.filter((v) => b.includes(v)));
  }
  function isRefresherType(type) {
    return type === "ARM" || type === "PRM";
  }
  function latestTraining(record, type) {
    const history = Array.isArray(record.trainingHistory) ? record.trainingHistory : [];
    const items = history.filter((t) => t.trainingType === type && t.result === "PASS" && t.completionDate);
    items.sort((a, b) => b.completionDate.localeCompare(a.completionDate));
    return items[0] || null;
  }
  function hasPassedTraining(record, type) {
    return !!latestTraining(record, type);
  }
  function refresherTypeForDesignation(designation) {
    const key = dkey(designation);
    return ["ALP", "SR.ALP"].includes(key) ? "ARM" : ["LPG", "LPP", "LPM", "SHT", "SSHT"].includes(key) ? "PRM" : "";
  }
  function refresherTypeForRecord(record) {
    const key = dkey(record?.crewDesg);
    if (["ALP", "SR.ALP"].includes(key)) {
      return hasPassedTraining(record, "GPM") ? "PRM" : "ARM";
    }
    if (["LPG", "LPP", "LPM", "SHT", "SSHT"].includes(key)) return "PRM";
    return "";
  }
  function refresherValidity(record) {
    const type = refresherTypeForRecord(record);
    if (!type) return { validTo: "", status: "N/A" };
    const latest = latestTraining(record, type);
    if (!latest) return { validTo: "", status: "Not done" };
    const validTo = addYears(latest.completionDate, 3);
    if (!validTo) return { validTo: "", status: "Unknown" };
    const today = new Date();
    const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    return { validTo, status: validTo >= now ? "Valid" : "Expired" };
  }
  function renderTrainingTypeOptions(records) {
    const select = $("trainingType");
    if (!select) return;
    const current = select.value;
    const options = listOptions("trainingType").filter((value) => commonTrainingTypes(records).includes(value));
    select.innerHTML = "";
    const first = document.createElement("option");
    first.value = "";
    first.textContent = options.length ? "Select training" : "No common training available";
    select.appendChild(first);
    options.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
    select.value = options.includes(current) ? current : "";
  }
  function isMedicalTrainingType(type) {
    return type === "PERIODICAL MEDICAL EXAMINATION";
  }
  function syncTrainingFormByType() {
    const type = nv($("trainingType")?.value);
    const centreLabel = $("trainingCentre")?.closest("label");
    const resultLabel = $("trainingResult")?.closest("label");
    const completionLabel = $("trainingCompletionDate")?.closest("label");
    const dueLabel = $("trainingDueDate")?.closest("label");
    if (completionLabel) completionLabel.querySelector("span").textContent = isMedicalTrainingType(type) ? "Done Date" : "Date of Completion";
    if (centreLabel) centreLabel.classList.toggle("hidden", isMedicalTrainingType(type));
    if (resultLabel) resultLabel.classList.toggle("hidden", isMedicalTrainingType(type));
    if (dueLabel) dueLabel.classList.toggle("hidden", !isMedicalTrainingType(type));
    if (isMedicalTrainingType(type)) {
      if ($("trainingCentre")) $("trainingCentre").value = "";
      if ($("trainingResult")) $("trainingResult").value = "";
    } else if ($("trainingDueDate")) $("trainingDueDate").value = "";
  }
  function countBy(records, key) { return records.reduce((a, r) => ((a[nv(r[key]) || "Blank"] = (a[nv(r[key]) || "Blank"] || 0) + 1), a), {}); }
  function countByFn(records, getter) { return records.reduce((a, r) => ((a[nv(getter(r)) || "Blank"] = (a[nv(getter(r)) || "Blank"] || 0) + 1), a), {}); }
  function renderCountReport(node, counts) {
    if (!node) return;
    const rows = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    node.innerHTML = rows.length ? rows.map(([n, c]) => `<div class="report-row"><span>${n}</span><strong>${c}</strong></div>`).join("") : "<p>No records for current filter.</p>";
  }
  function renderMetrics(records) {
    const metrics = $("metrics");
    if (!metrics) return;
    const officeAdjusted = records.filter((r) => r.officeAdjustment?.status === "ACTIVE").length;
    metrics.innerHTML = `<article class="metric"><span>Total records</span><strong>${records.length}</strong></article>
      <article class="metric"><span>Lobby groups</span><strong>${uniq(records, "crewLobby").length}</strong></article>
      <article class="metric"><span>Designations</span><strong>${uniqBy(records, effectiveDesignation).length}</strong></article>
      <article class="metric"><span>On office duty</span><strong>${officeAdjusted}</strong></article>
      <article class="metric"><span>With CUG number</span><strong>${records.filter((r) => r.cugSim).length}</strong></article>`;
  }
  function renderMainTable(records) {
    const body = $("recordsTableBody");
    if (!body) return;
    const colspan = 11;
    if (!records.length) { body.innerHTML = `<tr><td colspan="${colspan}">No records match the current filter.</td></tr>`; return; }
    body.innerHTML = records.map((r) => `<tr>
      <td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.fathersName}</td><td>${r.crewLobby}</td><td>${page === "reports" ? effectiveDesignation(r) : r.crewDesg}</td>
      ${page === "reports" ? `<td>${r.officeAdjustment?.status === "ACTIVE" ? (r.officeAdjustment.officeName || "Yes") : "-"}</td>` : ""}
      <td>${r.cugSim}</td><td>${r.dateOfBirth}</td><td>${r.dateOfRetirement}</td>
      <td><span class="source-chip">${r.source}</span></td>${page === "reports" ? "" : `<td><button class="button table-action" type="button" data-edit-id="${r.id}">Edit</button></td>`}
    </tr>`).join("");
  }
  function locomotiveCountForConsist(type) {
    return type === "TRIPLE HEAD" ? 3 : type === "MULTIPLE UNIT" ? 2 : 1;
  }
  function trainCountForConsist(type) {
    return type === "TH" ? 3 : type === "MU" ? 2 : type === "SH" ? 1 : 0;
  }
  function syncLocomotiveConsistFields() {
    const type = nv($("consistType")?.value);
    const count = type ? locomotiveCountForConsist(type) : 0;
    ["1", "2", "3"].forEach((suffix, index) => {
      const label = $(`locomotiveNumber${suffix}`)?.closest("label");
      const input = $(`locomotiveNumber${suffix}`);
      if (!label || !input) return;
      const visible = index < count;
      label.classList.toggle("hidden", !visible);
      input.required = visible;
      if (!visible) input.value = "";
    });
  }
  function fillTrainLocomotiveSelects(prefix) {
    const options = sortedLocomotiveNumberOptions();
    const list = $("trainLocomotiveOptions");
    if (list) {
      list.innerHTML = "";
      options.forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        list.appendChild(option);
      });
    }
  }
  function syncTrainConsistFields(prefix) {
    const type = nv($(`${prefix}ConsistType`)?.value);
    const count = trainCountForConsist(type);
    ["1", "2", "3"].forEach((suffix, index) => {
      const label = $(`${prefix}Locomotive${suffix}`)?.closest("label");
      const input = $(`${prefix}Locomotive${suffix}`);
      if (!label || !input) return;
      const visible = index < count;
      label.classList.toggle("hidden", !visible);
      input.required = visible;
      if (!visible) input.value = "";
    });
    renderTrainMatchInfo(prefix);
  }
  function trainMatchHtml(number) {
    const value = nv(number);
    if (!value) return "";
    const match = findLocomotiveByNumber(value);
    if (!match) return `<div><strong>${value}</strong>: not found in locomotive register.</div>`;
    return `<div><strong>${value}</strong>: ${match.homeShed || "-"} | ${match.locoType || "-"} | ${match.traction || "-"}</div>`;
  }
  function renderTrainMatchInfo(prefix) {
    const info = $(`${prefix}MatchInfo`);
    if (!info) return;
    const consistType = nv($(`${prefix}ConsistType`)?.value);
    const count = trainCountForConsist(consistType);
    if (!count) {
      info.textContent = "Select consist type, then type locomotive number(s) to fetch details from the locomotive register.";
      return;
    }
    const values = ["1", "2", "3"].slice(0, count).map((suffix) => nv($(`${prefix}Locomotive${suffix}`)?.value)).filter(Boolean);
    if (!values.length) {
      info.textContent = "Type locomotive number(s) to fetch details from the locomotive register.";
      return;
    }
    info.innerHTML = values.map(trainMatchHtml).join("");
  }
  function setLocomotiveForm(record) {
    const form = $("locomotiveForm");
    if (!form) return;
    const value = record || emptyLocomotiveForm;
    Object.entries(value).forEach(([k, val]) => { const field = form.elements.namedItem(k); if (field) field.value = val; });
    state.selectedLocomotiveId = value.recordId || value.id || "";
    const del = $("deleteLocomotiveBtn");
    if (del) del.classList.toggle("hidden", !state.selectedLocomotiveId);
    syncLocomotiveConsistFields();
  }
  function setTrainForm(category, record) {
    const prefix = category === "FREIGHT" ? "freightTrain" : "coachingTrain";
    const form = $(`${prefix}Form`);
    if (!form) return;
    const value = record || emptyTrainForm;
    Object.entries(value).forEach(([k, val]) => { const field = form.elements.namedItem(k); if (field) field.value = val; });
    if (category === "FREIGHT") state.selectedFreightTrainId = value.recordId || value.id || "";
    if (category === "COACHING") state.selectedCoachingTrainId = value.recordId || value.id || "";
    const del = $(`delete${category === "FREIGHT" ? "Freight" : "Coaching"}TrainBtn`);
    if (del) del.classList.toggle("hidden", !(value.recordId || value.id));
    fillTrainLocomotiveSelects(prefix);
    syncTrainConsistFields(prefix);
    renderTrainMatchInfo(prefix);
  }
  function currentLocomotiveRecord() {
    const form = $("locomotiveForm");
    const consistType = form.consistType.value;
    const count = locomotiveCountForConsist(consistType);
    const locomotiveNumbers = [form.locomotiveNumber1.value, form.locomotiveNumber2.value, form.locomotiveNumber3.value].map(nv).slice(0, count);
    return normalizeLocomotiveRecord({
      id: form.recordId.value,
      consistType,
      locomotiveNumbers,
      homeShed: form.homeShed.value,
      locoType: form.locoType.value,
      traction: form.traction.value,
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local");
  }
  function currentTrainRecord(category) {
    const prefix = category === "FREIGHT" ? "freightTrain" : "coachingTrain";
    const form = $(`${prefix}Form`);
    const consistType = form.consistType.value;
    const count = trainCountForConsist(consistType);
    return normalizeTrainRecord({
      id: form.recordId.value,
      category,
      trainName: form.trainName.value,
      consistType,
      loadOnTrain: form.loadOnTrain.value,
      bpcNo: form.bpcNo ? form.bpcNo.value : "",
      bpcValidity: form.bpcValidity ? form.bpcValidity.value : "",
      locomotiveNumbers: [form.locomotive1.value, form.locomotive2.value, form.locomotive3.value].map(nv).slice(0, count),
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local");
  }
  function upsertLocomotive(record) {
    const index = state.locomotiveRecords.findIndex((x) => x.id === record.id);
    if (index >= 0) state.locomotiveRecords[index] = record; else state.locomotiveRecords.push(record);
    saveLocomotives();
    render();
    setLocomotiveForm(emptyLocomotiveForm);
  }
  function upsertTrain(record) {
    const index = state.trainRecords.findIndex((x) => x.id === record.id);
    if (index >= 0) state.trainRecords[index] = record; else state.trainRecords.push(record);
    saveTrains();
    render();
    setTrainForm(record.category, emptyTrainForm);
  }
  function editLocomotiveRecord(id) {
    const record = state.locomotiveRecords.find((x) => x.id === id);
    if (!record) return;
    setLocomotiveForm({
      recordId: record.id,
      consistType: record.consistType || "SINGLE HEAD",
      locomotiveNumber1: record.locomotiveNumbers?.[0] || "",
      locomotiveNumber2: record.locomotiveNumbers?.[1] || "",
      locomotiveNumber3: record.locomotiveNumbers?.[2] || "",
      homeShed: record.homeShed,
      locoType: record.locoType,
      traction: record.traction,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function editTrainRecord(id) {
    const record = state.trainRecords.find((x) => x.id === id);
    if (!record) return;
    setTrainForm(record.category, {
      recordId: record.id,
      trainName: record.trainName,
      consistType: record.consistType,
      loadOnTrain: record.loadOnTrain,
      bpcNo: record.bpcNo,
      bpcValidity: record.bpcValidity,
      locomotive1: record.locomotiveNumbers?.[0] || "",
      locomotive2: record.locomotiveNumbers?.[1] || "",
      locomotive3: record.locomotiveNumbers?.[2] || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function deleteSelectedLocomotive() {
    if (!state.selectedLocomotiveId) return;
    state.locomotiveRecords = state.locomotiveRecords.filter((r) => r.id !== state.selectedLocomotiveId);
    saveLocomotives();
    render();
    setLocomotiveForm(emptyLocomotiveForm);
  }
  function deleteSelectedTrain(category) {
    const selectedId = category === "FREIGHT" ? state.selectedFreightTrainId : state.selectedCoachingTrainId;
    if (!selectedId) return;
    state.trainRecords = state.trainRecords.filter((r) => r.id !== selectedId);
    saveTrains();
    render();
    setTrainForm(category, emptyTrainForm);
  }
  function renderLocomotivePage() {
    const body = $("locomotiveTableBody");
    if (!body) return;
    const visible = filteredLocomotiveRecords();
    if (!visible.length) {
      body.innerHTML = `<tr><td colspan="7">No locomotives match the current filter.</td></tr>`;
    } else {
      body.innerHTML = visible.map((r) => `<tr>
        <td>${r.consistType || "SINGLE HEAD"}</td>
        <td>${(r.locomotiveNumbers || []).join(" + ")}</td>
        <td>${r.homeShed}</td>
        <td>${r.locoType}</td>
        <td>${r.traction}</td>
        <td><span class="source-chip">${r.source}</span></td>
        <td><button class="button table-action" type="button" data-edit-locomotive-id="${r.id}">Edit</button></td>
      </tr>`).join("");
    }
    if ($("locomotiveVisibleCountBadge")) $("locomotiveVisibleCountBadge").textContent = `${visible.length} visible`;
    if ($("locomotiveRecordCountBadge")) $("locomotiveRecordCountBadge").textContent = `${state.locomotiveRecords.length} records`;
  }
  function renderTrainSection(category) {
    const prefix = category === "FREIGHT" ? "freightTrain" : "coachingTrain";
    const body = $(`${prefix}TableBody`);
    if (!body) return;
    const visible = filteredTrainRecords(category);
    fillTrainLocomotiveSelects(prefix);
    syncTrainConsistFields(prefix);
    renderTrainMatchInfo(prefix);
    if (!visible.length) {
      body.innerHTML = `<tr><td colspan="${category === "FREIGHT" ? 7 : 5}">No ${category.toLowerCase()} trains saved.</td></tr>`;
    } else {
      body.innerHTML = visible.map((r) => category === "FREIGHT"
        ? `<tr>
          <td>${r.trainName}</td>
          <td>${r.consistType}</td>
          <td>${r.loadOnTrain || "-"}</td>
          <td>${r.bpcNo || "-"}</td>
          <td>${r.bpcValidity || "-"}</td>
          <td>${(r.locomotiveNumbers || []).join(" + ")}</td>
          <td><button class="button table-action" type="button" data-edit-train-id="${r.id}">Edit</button></td>
        </tr>`
        : `<tr>
          <td>${r.trainName}</td>
          <td>${r.consistType}</td>
          <td>${r.loadOnTrain || "-"}</td>
          <td>${(r.locomotiveNumbers || []).join(" + ")}</td>
          <td><button class="button table-action" type="button" data-edit-train-id="${r.id}">Edit</button></td>
        </tr>`).join("");
    }
    if ($(`${prefix}VisibleCountBadge`)) $(`${prefix}VisibleCountBadge`).textContent = `${visible.length} visible`;
    if ($(`${prefix}CountBadge`)) $(`${prefix}CountBadge`).textContent = `${visible.length} records`;
  }
  function renderTrainsPage() {
    renderTrainSection("FREIGHT");
    renderTrainSection("COACHING");
  }
  function setForm(record) {
    const form = $("crewForm");
    if (!form) return;
    const v = record || emptyForm;
    Object.entries(v).forEach(([k, val]) => { const f = form.elements.namedItem(k); if (f) f.value = val; });
    state.selectedId = v.recordId || v.id || "";
    const del = $("deleteBtn");
    if (del) del.classList.toggle("hidden", !state.selectedId);
    syncDorField();
  }
  function syncDorField() { const form = $("crewForm"); if (form && form.dateOfBirth && form.dateOfRetirement) form.dateOfRetirement.value = calcDor(form.dateOfBirth.value); }
  function currentFormRecord() {
    const form = $("crewForm");
    const dob = form.dateOfBirth.value;
    return normalizeRecord({
      id: form.recordId.value, crewName: form.crewName.value, pfNo: form.pfNo.value, hrmsId: form.hrmsId.value, fathersName: form.fathersName.value,
      crewLobby: form.crewLobby.value, crewDesg: form.crewDesg.value, cugSim: form.cugSim.value,
      dateOfBirth: dob, dateOfRetirement: calcDor(dob), source: "Local", updatedAt: new Date().toISOString(),
    }, "Local");
  }
  function upsert(record) {
    const i = state.records.findIndex((x) => x.id === record.id);
    if (i >= 0) state.records[i] = record; else state.records.push(record);
    save(); render(); setForm(emptyForm);
  }
  function mergeRecords(records, source) {
    let inserted = 0; let updated = 0;
    records.forEach((r) => {
      const n = normalizeRecord({ ...r, source: r.source || source, updatedAt: new Date().toISOString() }, source);
      if (!n.crewName && !n.pfNo && !n.hrmsId) return;
      const i = state.records.findIndex((x) => x.id === n.id);
      if (i >= 0) { state.records[i] = n; updated += 1; } else { state.records.push(n); inserted += 1; }
    });
    save(); render(); return { inserted, updated };
  }
  function editRecord(id) {
    const r = state.records.find((x) => x.id === id);
    if (!r) return;
    setForm({ recordId: r.id, crewName: r.crewName, pfNo: r.pfNo, hrmsId: r.hrmsId, fathersName: r.fathersName, crewLobby: r.crewLobby, crewDesg: r.crewDesg, cugSim: r.cugSim, dateOfBirth: r.dateOfBirth, dateOfRetirement: r.dateOfRetirement });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function deleteSelected() {
    if (!state.selectedId) return;
    state.records = state.records.filter((r) => r.id !== state.selectedId);
    save(); render(); setForm(emptyForm);
  }
  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
  }
  function downloadJson() { downloadFile("crew-database.json", JSON.stringify(sort(state.records), null, 2), "application/json"); }
  function escCsv(v) { return `"${String(v || "").replace(/"/g, '""')}"`; }
  function downloadCsv() {
    const rows = [["CREW NAME", "PF NO", "HRMS ID", "Fathers Name", "Crew Lobby", "CREW DESG", "OFFICE DUTY", "CUG Sim", "Date of Birth", "Date of Retirement", "Source"], ...sort(filteredRecords()).map((r) => [r.crewName, r.pfNo, r.hrmsId, r.fathersName, r.crewLobby, effectiveDesignation(r), r.officeAdjustment?.status === "ACTIVE" ? (r.officeAdjustment.officeName || "Yes") : "", r.cugSim, r.dateOfBirth, r.dateOfRetirement, r.source])];
    downloadFile("crew-report.csv", rows.map((r) => r.map(escCsv).join(",")).join("\n"), "text/csv;charset=utf-8");
  }
  function setUploadStatus(msg, err) { const s = $("bulkUploadStatus"); if (s) { s.textContent = msg; s.style.color = err ? "#a63c30" : ""; } }
  function parseCsvLine(line) {
    const vals = []; let cur = ""; let q = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]; const next = line[i + 1];
      if (ch === '"') { if (q && next === '"') { cur += '"'; i += 1; } else q = !q; }
      else if (ch === "," && !q) { vals.push(cur); cur = ""; } else cur += ch;
    }
    vals.push(cur); return vals.map((v) => v.trim());
  }
  function headerMap(name) {
    const k = nv(name).toLowerCase();
    return ({ "crew name": "crewName", "pf no": "pfNo", "pf number": "pfNo", "hrms id": "hrmsId", "fathers name": "fathersName", "father's name": "fathersName", "father name": "fathersName", "crew lobby": "crewLobby", "depot ipas": "crewLobby", depot: "crewLobby", "crew desg": "crewDesg", "crew designation": "crewDesg", "cug sim": "cugSim", "cug sim no": "cugSim", "date of birth": "dateOfBirth", dob: "dateOfBirth", "date of retirement": "dateOfRetirement", dor: "dateOfRetirement" })[k] || "";
  }
  function recordsFromRows(rows) {
    const headerRow = rows.find((r) => r.some((c) => nv(c)));
    if (!headerRow) return [];
    const headers = headerRow.map(headerMap);
    return rows.slice(rows.indexOf(headerRow) + 1).map((row) => {
      const rec = {};
      headers.forEach((h, i) => { if (h) rec[h] = nv(row[i]); });
      return rec;
    }).filter((r) => r.crewName || r.pfNo || r.hrmsId);
  }
  function locomotiveHeaderMap(name) {
    const k = nv(name).toLowerCase();
    return ({
      "consist": "consistType",
      "consist type": "consistType",
      "locomotive consist": "consistType",
      "locomotive number": "locomotiveNumber1",
      "locomotive number 1": "locomotiveNumber1",
      "locomotive number 2": "locomotiveNumber2",
      "locomotive number 3": "locomotiveNumber3",
      "home shed": "homeShed",
      "shed": "homeShed",
      "type": "locoType",
      "traction": "traction",
    })[k] || "";
  }
  function locomotiveRecordsFromRows(rows) {
    const headerRow = rows.find((r) => r.some((c) => nv(c)));
    if (!headerRow) return [];
    const headers = headerRow.map(locomotiveHeaderMap);
    return rows.slice(rows.indexOf(headerRow) + 1).map((row) => {
      const rec = {};
      headers.forEach((h, i) => { if (h) rec[h] = nv(row[i]); });
      return rec;
    }).filter((r) => r.locomotiveNumber1 || r.locomotiveNumber2 || r.locomotiveNumber3);
  }
  function parseCsvRecords(text) { return recordsFromRows(text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim()).map(parseCsvLine)); }
  function parseCsvLocomotiveRecords(text) { return locomotiveRecordsFromRows(text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim()).map(parseCsvLine)); }
  function findEocd(v) { for (let o = v.byteLength - 22; o >= Math.max(0, v.byteLength - 65557); o -= 1) if (v.getUint32(o, true) === 0x06054b50) return o; throw new Error("Invalid XLSX file."); }
  function zipEntries(buffer) {
    const view = new DataView(buffer); const eocd = findEocd(view); const size = view.getUint32(eocd + 12, true); const start = view.getUint32(eocd + 16, true); const map = new Map(); const dec = new TextDecoder(); let o = start;
    while (o < start + size) {
      const fl = view.getUint16(o + 28, true); const xl = view.getUint16(o + 30, true); const cl = view.getUint16(o + 32, true);
      map.set(dec.decode(new Uint8Array(buffer, o + 46, fl)), { m: view.getUint16(o + 10, true), s: view.getUint32(o + 20, true), h: view.getUint32(o + 42, true) });
      o += 46 + fl + xl + cl;
    }
    return map;
  }
  async function unzipText(buffer, name) {
    const e = zipEntries(buffer).get(name); if (!e) throw new Error(`Missing Excel entry: ${name}`);
    const view = new DataView(buffer, e.h); const fl = view.getUint16(26, true); const xl = view.getUint16(28, true); const data = new Uint8Array(buffer, e.h + 30 + fl + xl, e.s);
    const out = e.m === 0 ? data : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
    return new TextDecoder().decode(out);
  }
  async function parseXlsxRecords(file) {
    const buffer = await file.arrayBuffer();
    const sharedText = await unzipText(buffer, "xl/sharedStrings.xml").catch(() => null);
    const wb = new DOMParser().parseFromString(await unzipText(buffer, "xl/workbook.xml"), "application/xml");
    const rels = new DOMParser().parseFromString(await unzipText(buffer, "xl/_rels/workbook.xml.rels"), "application/xml");
    const shared = [];
    if (sharedText) new DOMParser().parseFromString(sharedText, "application/xml").querySelectorAll("si").forEach((si) => shared.push([...si.querySelectorAll("t")].map((t) => t.textContent || "").join("")));
    const relId = wb.querySelector("sheet")?.getAttribute("r:id"); if (!relId) throw new Error("No worksheet found.");
    const target = [...rels.querySelectorAll("Relationship")].find((r) => r.getAttribute("Id") === relId)?.getAttribute("Target"); if (!target) throw new Error("Could not resolve worksheet path.");
    const sheet = new DOMParser().parseFromString(await unzipText(buffer, target.startsWith("xl/") ? target : `xl/${target.replace(/^\/+/, "")}`), "application/xml");
    const rows = [...sheet.querySelectorAll("row")].map((row) => {
      const arr = [];
      row.querySelectorAll("c").forEach((c) => {
        const m = (c.getAttribute("r") || "").match(/^([A-Z]+)\d+$/); if (!m) return;
        let idx = 0; for (let i = 0; i < m[1].length; i += 1) idx = (idx * 26) + (m[1].charCodeAt(i) - 64);
        const raw = c.querySelector("v")?.textContent || "";
        arr[idx - 1] = c.getAttribute("t") === "s" ? (shared[Number(raw)] || "") : raw;
      });
      return arr;
    });
    return recordsFromRows(rows);
  }
  async function parseXlsxLocomotiveRecords(file) {
    const buffer = await file.arrayBuffer();
    const sharedText = await unzipText(buffer, "xl/sharedStrings.xml").catch(() => null);
    const wb = new DOMParser().parseFromString(await unzipText(buffer, "xl/workbook.xml"), "application/xml");
    const rels = new DOMParser().parseFromString(await unzipText(buffer, "xl/_rels/workbook.xml.rels"), "application/xml");
    const shared = [];
    if (sharedText) new DOMParser().parseFromString(sharedText, "application/xml").querySelectorAll("si").forEach((si) => shared.push([...si.querySelectorAll("t")].map((t) => t.textContent || "").join("")));
    const relId = wb.querySelector("sheet")?.getAttribute("r:id"); if (!relId) throw new Error("No worksheet found.");
    const target = [...rels.querySelectorAll("Relationship")].find((r) => r.getAttribute("Id") === relId)?.getAttribute("Target"); if (!target) throw new Error("Could not resolve worksheet path.");
    const sheet = new DOMParser().parseFromString(await unzipText(buffer, target.startsWith("xl/") ? target : `xl/${target.replace(/^\/+/, "")}`), "application/xml");
    const rows = [...sheet.querySelectorAll("row")].map((row) => {
      const arr = [];
      row.querySelectorAll("c").forEach((c) => {
        const m = (c.getAttribute("r") || "").match(/^([A-Z]+)\d+$/); if (!m) return;
        let idx = 0; for (let i = 0; i < m[1].length; i += 1) idx = (idx * 26) + (m[1].charCodeAt(i) - 64);
        const raw = c.querySelector("v")?.textContent || "";
        arr[idx - 1] = c.getAttribute("t") === "s" ? (shared[Number(raw)] || "") : raw;
      });
      return arr;
    });
    return locomotiveRecordsFromRows(rows);
  }
  function mergeLocomotiveRecords(records, source) {
    let inserted = 0; let updated = 0;
    records.forEach((r) => {
      const n = normalizeLocomotiveRecord({ ...r, source: r.source || source, updatedAt: new Date().toISOString() }, source);
      if (!(n.locomotiveNumbers || []).length) return;
      const index = state.locomotiveRecords.findIndex((x) => x.id === n.id);
      if (index >= 0) { state.locomotiveRecords[index] = n; updated += 1; } else { state.locomotiveRecords.push(n); inserted += 1; }
    });
    saveLocomotives();
    render();
    return { inserted, updated };
  }
  function setLocomotiveUploadStatus(msg, err) {
    const s = $("locomotiveBulkUploadStatus");
    if (s) { s.textContent = msg; s.style.color = err ? "#a63c30" : ""; }
  }
  async function importLocomotiveBulkFile() {
    const input = $("locomotiveBulkUploadInput");
    if (!input?.files?.[0]) { setLocomotiveUploadStatus("Choose an Excel or CSV file first.", true); return; }
    const file = input.files[0];
    setLocomotiveUploadStatus(`Importing ${file.name}...`, false);
    try {
      const records = file.name.toLowerCase().endsWith(".csv") ? parseCsvLocomotiveRecords(await file.text()) : await parseXlsxLocomotiveRecords(file);
      if (!records.length) throw new Error("No usable locomotive records were found in the uploaded file.");
      const result = mergeLocomotiveRecords(records, `Upload: ${file.name}`);
      setLocomotiveUploadStatus(`Imported ${result.inserted + result.updated} locomotive records from ${file.name}. Added ${result.inserted}, updated ${result.updated}.`, false);
      input.value = "";
    } catch (e) {
      setLocomotiveUploadStatus(e.message || "Locomotive bulk import failed.", true);
    }
  }
  async function importBulkFile() {
    const input = $("bulkUploadInput");
    if (!input?.files?.[0]) { setUploadStatus("Choose an Excel or CSV file first.", true); return; }
    const file = input.files[0];
    setUploadStatus(`Importing ${file.name}...`, false);
    try {
      const records = file.name.toLowerCase().endsWith(".csv") ? parseCsvRecords(await file.text()) : await parseXlsxRecords(file);
      if (!records.length) throw new Error("No usable crew records were found in the uploaded file.");
      const r = mergeRecords(records, `Upload: ${file.name}`);
      setUploadStatus(`Imported ${r.inserted + r.updated} records from ${file.name}. Added ${r.inserted}, updated ${r.updated}.`, false);
      input.value = "";
    } catch (e) { setUploadStatus(e.message || "Bulk import failed.", true); }
  }
  function promotionOptionsFor(r) { return PROMOTION_RULES[dkey(r?.crewDesg)] || []; }
  function selectedPromotionRecords() { return state.records.filter((r) => state.promotionCheckedIds.includes(r.id)); }
  function commonTargets(records) { return !records.length ? [] : records.map(promotionOptionsFor).reduce((a, b) => a.filter((v) => b.includes(v))); }
  function renderPromotionTargets(records) {
    const sel = $("promotionTarget"); if (!sel) return;
    const current = sel.value; const opts = commonTargets(records); sel.innerHTML = "";
    const d = document.createElement("option"); d.value = ""; d.textContent = opts.length ? "Select target designation" : "No common promotion available"; sel.appendChild(d);
    opts.forEach((v) => { const o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
    sel.value = opts.includes(current) ? current : "";
  }
  function renderPromotionPage() {
    const body = $("promotionTableBody"); if (!body) return;
    fillSelect($("promotionLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("promotionDesignationFilter"), uniq(activeRecords(), "crewDesg"), "Designations");
    const visible = filteredPromotionRecords();
    state.promotionCheckedIds = state.promotionCheckedIds.filter((id) => state.records.some((r) => r.id === id));
    if (!visible.length) body.innerHTML = `<tr><td colspan="6">No employees match the current promotion filter.</td></tr>`;
    else body.innerHTML = visible.map((r) => `<tr><td><input type="checkbox" data-promotion-id="${r.id}" ${state.promotionCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td></tr>`).join("");
    const selected = selectedPromotionRecords();
    const sc = $("promotionSelectionCount"); if (sc) sc.textContent = `${state.promotionCheckedIds.length} selected`;
    const sa = $("selectAllPromotions"); if (sa) sa.checked = !!visible.length && visible.every((r) => state.promotionCheckedIds.includes(r.id));
    renderPromotionTargets(selected);
    const ps = $("promotionSummary"); if (ps) ps.textContent = !selected.length ? "Filter by depot and designation, then tick the employees to promote together." : `${selected.length} employees selected. Current designations: ${uniq(selected, "crewDesg").join(", ") || "N/A"}.`;
    const ap = $("applyPromotionBtn"); if (ap) ap.disabled = !selected.length || !commonTargets(selected).length;
  }
  function selectedCompetencyRecords() { return state.records.filter((r) => state.competencyCheckedIds.includes(r.id)); }
  function renderCompetencyLocoGrid(records) {
    const grid = $("competencyLocoGrid");
    if (!grid) return;
    const selected = records.length ? [...new Set(records.flatMap((r) => r.locoCompetency || []))] : [];
    grid.innerHTML = LOCO_TYPES.map((name) => `<label class="checkbox-item"><input type="checkbox" data-loco-type="${name}" ${selected.includes(name) ? "checked" : ""}><span>${name}</span></label>`).join("");
  }
  function renderCompetencyPage() {
    const body = $("competencyTableBody"); if (!body) return;
    fillSelect($("competencyLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("competencyDesignationFilter"), uniq(activeRecords(), "crewDesg"), "Designations");
    const visible = filteredCompetencyRecords();
    state.competencyCheckedIds = state.competencyCheckedIds.filter((id) => state.records.some((r) => r.id === id));
    if (!visible.length) body.innerHTML = `<tr><td colspan="7">No employees match the current competency filter.</td></tr>`;
    else body.innerHTML = visible.map((r) => `<tr><td><input type="checkbox" data-competency-id="${r.id}" ${state.competencyCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td><td>${(r.locoCompetency || []).join(", ") || "-"}</td></tr>`).join("");
    const selected = selectedCompetencyRecords();
    const sc = $("competencySelectionCount"); if (sc) sc.textContent = `${state.competencyCheckedIds.length} selected`;
    const sa = $("selectAllCompetency"); if (sa) sa.checked = !!visible.length && visible.every((r) => state.competencyCheckedIds.includes(r.id));
    const cs = $("competencySummary"); if (cs) cs.textContent = !selected.length ? "Filter by depot and designation, then tick the employees to update loco competency together." : `${selected.length} employees selected.`;
    renderCompetencyLocoGrid(selected);
    const btn = $("applyCompetencyBtn"); if (btn) btn.disabled = !selected.length;
  }
  function selectedTrafficRecords() { return state.records.filter((r) => state.trafficCheckedIds.includes(r.id)); }
  function renderTrafficPage() {
    const body = $("trafficTableBody"); if (!body) return;
    fillSelect($("trafficLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("trafficDesignationFilter"), uniq(activeRecords(), "crewDesg"), "Designations");
    fillChoiceSelect($("trafficTerritoryType"), listOptions("territoryType"), "Select type");
    fillChoiceSelect($("trafficKavach"), listOptions("trafficKavach"), "Select status");
    const visible = filteredTrafficRecords();
    state.trafficCheckedIds = state.trafficCheckedIds.filter((id) => state.records.some((r) => r.id === id));
    if (!visible.length) body.innerHTML = `<tr><td colspan="8">No employees match the current traffic filter.</td></tr>`;
    else body.innerHTML = visible.map((r) => `<tr><td><input type="checkbox" data-traffic-id="${r.id}" ${state.trafficCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td><td>${r.trafficCompetency?.territoryType || "-"}</td><td>${r.trafficCompetency?.kavach || "-"}</td></tr>`).join("");
    const selected = selectedTrafficRecords();
    const sc = $("trafficSelectionCount"); if (sc) sc.textContent = `${state.trafficCheckedIds.length} selected`;
    const sa = $("selectAllTraffic"); if (sa) sa.checked = !!visible.length && visible.every((r) => state.trafficCheckedIds.includes(r.id));
    const summary = $("trafficSummary"); if (summary) summary.textContent = !selected.length ? "Filter by depot and designation, then tick the employees to update traffic competency together." : `${selected.length} employees selected.`;
    const territoryType = $("trafficTerritoryType");
    const kavach = $("trafficKavach");
    if (selected.length && territoryType && kavach) {
      const types = [...new Set(selected.map((r) => r.trafficCompetency?.territoryType || "").filter(Boolean))];
      const kavachValues = [...new Set(selected.map((r) => r.trafficCompetency?.kavach || "").filter(Boolean))];
      territoryType.value = types.length === 1 ? types[0] : "";
      kavach.value = kavachValues.length === 1 ? kavachValues[0] : "";
    }
    const btn = $("applyTrafficBtn"); if (btn) btn.disabled = !selected.length;
  }
  function selectedTrainingRecords() { return state.records.filter((r) => state.trainingCheckedIds.includes(r.id)); }
  function renderTrainingPage() {
    const body = $("trainingTableBody"); if (!body) return;
    fillSelect($("trainingLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("trainingDesignationFilter"), uniq(activeRecords(), "crewDesg"), "Designations");
    fillChoiceSelect($("trainingCentre"), listOptions("trainingCentre"), "Select training centre");
    const visible = filteredTrainingRecords();
    state.trainingCheckedIds = state.trainingCheckedIds.filter((id) => state.records.some((r) => r.id === id));
    if (!visible.length) body.innerHTML = `<tr><td colspan="8">No employees match the current training filter.</td></tr>`;
    else body.innerHTML = visible.map((r) => {
      const validity = refresherValidity(r);
      const statusClass = validity.status === "Expired" ? "status-expired" : "status-valid";
      return `<tr><td><input type="checkbox" data-training-id="${r.id}" ${state.trainingCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td><td>${validity.validTo || "-"}</td><td class="${statusClass}">${validity.status}</td></tr>`;
    }).join("");
    const selected = selectedTrainingRecords();
    const sc = $("trainingSelectionCount"); if (sc) sc.textContent = `${state.trainingCheckedIds.length} selected`;
    const sa = $("selectAllTraining"); if (sa) sa.checked = !!visible.length && visible.every((r) => state.trainingCheckedIds.includes(r.id));
    renderTrainingTypeOptions(selected);
    syncTrainingFormByType();
    const ts = $("trainingSummary"); if (ts) ts.textContent = !selected.length ? "Filter by depot and designation, then tick the employees to record training together." : `${selected.length} employees selected. Current designations: ${uniq(selected, "crewDesg").join(", ") || "N/A"}.`;
    const btn = $("applyTrainingBtn"); if (btn) btn.disabled = !selected.length;
  }
  function applyBulkPromotion() {
    const selected = selectedPromotionRecords(); if (!selected.length) return window.alert("Select at least one employee for promotion.");
    const target = nv($("promotionTarget")?.value); const orderNumber = nv($("promotionOrderNumber")?.value); const orderDate = nd($("promotionOrderDate")?.value); const allowed = commonTargets(selected);
    if (!target || !allowed.includes(target)) return window.alert("Choose a valid common target designation for the selected employees.");
    if (!orderNumber) return window.alert("Enter the promotion order number.");
    if (!orderDate) return window.alert("Enter the promotion order date.");
    const ids = new Set(state.promotionCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({ ...r, crewDesg: target, promotionHistory: [...(r.promotionHistory || []), { from: r.crewDesg, to: target, orderNumber, orderDate }], source: "Local", updatedAt: new Date().toISOString() }, "Local"));
    save(); state.promotionCheckedIds = []; $("promotionOrderNumber").value = ""; $("promotionOrderDate").value = ""; $("promotionTarget").value = ""; render();
  }
  function applyBulkTraining() {
    const selected = selectedTrainingRecords();
    if (!selected.length) return window.alert("Select at least one employee for training.");
    const trainingType = nv($("trainingType")?.value);
    const trainingCentre = nv($("trainingCentre")?.value);
    const completionDate = nd($("trainingCompletionDate")?.value);
    const dueDate = nd($("trainingDueDate")?.value);
    const result = nv($("trainingResult")?.value);
    if (!trainingType) return window.alert("Select training type.");
    if (!commonTrainingTypes(selected).includes(trainingType)) return window.alert("Selected employees do not have a common valid training type.");
    if (!completionDate) return window.alert(isMedicalTrainingType(trainingType) ? "Enter done date." : "Enter date of completion.");
    if (isMedicalTrainingType(trainingType) && !dueDate) return window.alert("Enter due date.");
    if (!isMedicalTrainingType(trainingType) && !trainingCentre) return window.alert("Enter training centre.");
    if (!isMedicalTrainingType(trainingType) && !result) return window.alert("Select result.");
    const ids = new Set(state.trainingCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      trainingHistory: [...(r.trainingHistory || []), { trainingType, trainingCentre, completionDate, dueDate, result }],
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    state.trainingCheckedIds = [];
    ["trainingType", "trainingCentre", "trainingCompletionDate", "trainingDueDate", "trainingResult"].forEach((id) => { if ($(id)) $(id).value = ""; });
    syncTrainingFormByType();
    render();
  }
  function selectedLocoTypes() {
    return [...document.querySelectorAll("[data-loco-type]:checked")].map((input) => input.getAttribute("data-loco-type"));
  }
  function applyBulkCompetency() {
    const selected = selectedCompetencyRecords();
    if (!selected.length) return window.alert("Select at least one employee for loco competency.");
    const locos = selectedLocoTypes();
    if (!locos.length) return window.alert("Select at least one locomotive type.");
    const ids = new Set(state.competencyCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      locoCompetency: locos,
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    state.competencyCheckedIds = [];
    render();
  }
  function applyTrafficCompetency() {
    const selected = selectedTrafficRecords();
    if (!selected.length) return window.alert("Select at least one employee for traffic competency.");
    const territoryType = nv($("trafficTerritoryType")?.value);
    const kavach = nv($("trafficKavach")?.value);
    if (!territoryType) return window.alert("Select territory type.");
    if (!kavach) return window.alert("Select KAVACH status.");
    const ids = new Set(state.trafficCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      trafficCompetency: { territoryType, kavach },
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    state.trafficCheckedIds = [];
    if ($("trafficTerritoryType")) $("trafficTerritoryType").value = "";
    if ($("trafficKavach")) $("trafficKavach").value = "";
    render();
  }
  function tenureCompletionDate(orderDate) { return addYears(orderDate, 3); }
  function tenureStatus(record) {
    const tenure = record.tenurePost || {};
    if (tenure.status !== "ACTIVE") return tenure.status || "-";
    if (!tenure.completionDate) return "ACTIVE";
    const today = nd(new Date().toISOString().slice(0, 10));
    return tenure.completionDate < today ? "TENURE COMPLETE" : "ACTIVE";
  }
  function selectedTenureRecords() { return state.records.filter((r) => state.tenureCheckedIds.includes(r.id)); }
  function renderTenurePage() {
    const body = $("tenureTableBody"); if (!body) return;
    fillSelect($("tenureLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("tenureDesignationFilter"), ["LPG", "LPP", "LPM", "Crew Controller", "Traction Loco Controller"], "Parent / Drafted Posts");
    const visible = filteredTenureRecords();
    state.tenureCheckedIds = state.tenureCheckedIds.filter((id) => state.records.some((r) => r.id === id));
    if (!visible.length) body.innerHTML = `<tr><td colspan="11">No employees match the current tenure filter.</td></tr>`;
    else body.innerHTML = visible.map((r) => {
      const tenure = r.tenurePost || {};
      const status = tenureStatus(r);
      const statusClass = status === "TENURE COMPLETE" ? "status-expired" : "status-valid";
      return `<tr><td><input type="checkbox" data-tenure-id="${r.id}" ${state.tenureCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${tenure.parentDesignation || r.crewDesg}</td><td>${tenure.postName || "-"}</td><td>${tenure.orderNumber || "-"}</td><td>${tenure.orderDate || "-"}</td><td>${tenure.completionDate || "-"}</td><td class="${statusClass}">${status}</td></tr>`;
    }).join("");
    const selected = selectedTenureRecords();
    const sc = $("tenureSelectionCount"); if (sc) sc.textContent = `${state.tenureCheckedIds.length} selected`;
    const sa = $("selectAllTenure"); if (sa) sa.checked = !!visible.length && visible.every((r) => state.tenureCheckedIds.includes(r.id));
    const summary = $("tenureSummary"); if (summary) summary.textContent = !selected.length ? "Filter and select employees to draft into tenure posts." : `${selected.length} employees selected.`;
    const btn = $("applyTenureBtn"); if (btn) btn.disabled = !selected.length;
    const removeBtn = $("removeTenureBtn"); if (removeBtn) removeBtn.disabled = !selected.some((r) => r.tenurePost?.status === "ACTIVE");
  }
  function selectedOfficeRecords() { return state.records.filter((r) => state.officeCheckedIds.includes(r.id)); }
  function renderOfficePage() {
    const body = $("officeTableBody"); if (!body) return;
    fillSelect($("officeLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("officeDesignationFilter"), uniq(activeRecords(), "crewDesg"), "Designations");
    fillChoiceSelect($("officeName"), listOptions("officeName"), "Select office");
    const visible = filteredOfficeRecords();
    state.officeCheckedIds = state.officeCheckedIds.filter((id) => state.records.some((r) => r.id === id));
    if (!visible.length) body.innerHTML = `<tr><td colspan="8">No employees match the current office-duty filter.</td></tr>`;
    else body.innerHTML = visible.map((r) => {
      const office = r.officeAdjustment || {};
      const status = office.status === "ACTIVE" ? "OFFICE DUTY" : "-";
      return `<tr><td><input type="checkbox" data-office-id="${r.id}" ${state.officeCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td><td>${office.officeName || "-"}</td><td>${status}</td></tr>`;
    }).join("");
    const selected = selectedOfficeRecords();
    const sc = $("officeSelectionCount"); if (sc) sc.textContent = `${state.officeCheckedIds.length} selected`;
    const sa = $("selectAllOffice"); if (sa) sa.checked = !!visible.length && visible.every((r) => state.officeCheckedIds.includes(r.id));
    const summary = $("officeSummary");
    if (summary) summary.textContent = !selected.length ? "Filter and select employees to mark for local office duty." : `${selected.length} employees selected. They will remain in their parent designation while office duty is tracked separately.`;
    const btn = $("applyOfficeBtn"); if (btn) btn.disabled = !selected.length;
    const removeBtn = $("removeOfficeBtn"); if (removeBtn) removeBtn.disabled = !selected.some((r) => r.officeAdjustment?.status === "ACTIVE");
    const officeField = $("officeName");
    if (selected.length && officeField) {
      const values = [...new Set(selected.map((r) => r.officeAdjustment?.status === "ACTIVE" ? r.officeAdjustment.officeName : "").filter(Boolean))];
      officeField.value = values.length === 1 ? values[0] : "";
    }
  }
  function syncTenureCompletionField() {
    const orderDate = $("tenureOrderDate")?.value;
    if ($("tenureCompletionDate")) $("tenureCompletionDate").value = tenureCompletionDate(orderDate);
  }
  function applyTenurePost() {
    const selected = selectedTenureRecords();
    if (!selected.length) return window.alert("Select at least one employee for tenure posting.");
    const postName = nv($("tenurePostType")?.value);
    const orderNumber = nv($("tenureOrderNumber")?.value);
    const orderDate = nd($("tenureOrderDate")?.value);
    const completionDate = tenureCompletionDate(orderDate);
    if (!postName || !TENURE_POSTS.includes(postName)) return window.alert("Select tenure post.");
    if (!orderNumber) return window.alert("Enter order number.");
    if (!orderDate) return window.alert("Enter order date.");
    const invalid = selected.filter((r) => !["LPG", "LPP", "LPM"].includes(dkey(r.tenurePost?.parentDesignation || r.crewDesg)));
    if (invalid.length) return window.alert("Only LPG, LPP, and LPM staff can be drafted to these tenure posts.");
    const ids = new Set(state.tenureCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      tenurePost: {
        postName,
        parentDesignation: r.tenurePost?.parentDesignation || r.crewDesg,
        orderNumber,
        orderDate,
        completionDate,
        status: "ACTIVE",
        relieveDate: "",
      },
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    ["tenurePostType", "tenureOrderNumber", "tenureOrderDate", "tenureCompletionDate"].forEach((id) => { if ($(id)) $(id).value = ""; });
    state.tenureCheckedIds = [];
    render();
  }
  function removeTenurePost() {
    const selected = selectedTenureRecords().filter((r) => r.tenurePost?.status === "ACTIVE");
    if (!selected.length) return window.alert("Select at least one active tenure employee to remove.");
    const relieveDate = nd($("tenureRelieveDate")?.value);
    if (!relieveDate) return window.alert("Enter relieving date.");
    const ids = new Set(selected.map((r) => r.id));
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      tenurePost: {
        ...(r.tenurePost || {}),
        status: "RELIEVED",
        relieveDate,
      },
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    if ($("tenureRelieveDate")) $("tenureRelieveDate").value = "";
    state.tenureCheckedIds = [];
    render();
  }
  function applyOfficeAdjustment() {
    const selected = selectedOfficeRecords();
    if (!selected.length) return window.alert("Select at least one employee for office duty marking.");
    const officeName = nv($("officeName")?.value);
    if (!officeName) return window.alert("Select office name.");
    const ids = new Set(state.officeCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      officeAdjustment: {
        officeName,
        status: "ACTIVE",
        markedAt: nd(new Date().toISOString().slice(0, 10)),
        relievedAt: "",
      },
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    state.officeCheckedIds = [];
    if ($("officeName")) $("officeName").value = "";
    render();
  }
  function removeOfficeAdjustment() {
    const selected = selectedOfficeRecords().filter((r) => r.officeAdjustment?.status === "ACTIVE");
    if (!selected.length) return window.alert("Select at least one active office-duty employee to remove.");
    const relievedAt = nd(new Date().toISOString().slice(0, 10));
    const ids = new Set(selected.map((r) => r.id));
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      officeAdjustment: {
        ...(r.officeAdjustment || {}),
        status: "RELIEVED",
        relievedAt,
      },
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    state.officeCheckedIds = [];
    render();
  }
  function selectedTerminationRecords() { return activeRecords().filter((r) => state.terminationCheckedIds.includes(r.id)); }
  function renderTerminationPage() {
    const activeBody = $("terminationTableBody");
    const archiveBody = $("terminationArchiveBody");
    if (!activeBody || !archiveBody) return;
    fillSelect($("terminationLobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
    fillSelect($("terminationDesignationFilter"), uniq(activeRecords(), "crewDesg"), "Designations");
    const visible = filteredTerminationRecords();
    const archived = filteredTerminationArchive();
    state.terminationCheckedIds = state.terminationCheckedIds.filter((id) => activeRecords().some((r) => r.id === id));
    if (!visible.length) activeBody.innerHTML = `<tr><td colspan="6">No active employees match the current termination filter.</td></tr>`;
    else activeBody.innerHTML = visible.map((r) => `<tr><td><input type="checkbox" data-termination-id="${r.id}" ${state.terminationCheckedIds.includes(r.id) ? "checked" : ""}></td><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td></tr>`).join("");
    if (!archived.length) archiveBody.innerHTML = `<tr><td colspan="8">No terminated employees match the current filter.</td></tr>`;
    else archiveBody.innerHTML = archived.map((r) => {
      const termination = r.serviceTermination || {};
      return `<tr><td>${r.crewName}</td><td>${r.pfNo}</td><td>${r.hrmsId}</td><td>${r.crewLobby}</td><td>${r.crewDesg}</td><td>${termination.reason || "-"}</td><td>${termination.terminationDate || "-"}</td><td><span class="source-chip">Archived</span></td></tr>`;
    }).join("");
    const selected = selectedTerminationRecords();
    const count = $("terminationSelectionCount"); if (count) count.textContent = `${state.terminationCheckedIds.length} selected`;
    const all = $("selectAllTermination"); if (all) all.checked = !!visible.length && visible.every((r) => state.terminationCheckedIds.includes(r.id));
    const summary = $("terminationSummary");
    if (summary) summary.textContent = !selected.length ? "Filter and select employees to terminate from service." : `${selected.length} employees selected. They will be removed from active modules and kept in the termination archive.`;
    const btn = $("applyTerminationBtn"); if (btn) btn.disabled = !selected.length;
  }
  function applyTermination() {
    const selected = selectedTerminationRecords();
    if (!selected.length) return window.alert("Select at least one employee for termination.");
    const reason = nv($("terminationReason")?.value);
    const terminationDate = nd($("terminationDate")?.value);
    if (!reason || !TERMINATION_REASONS.includes(reason)) return window.alert("Select termination type.");
    if (!terminationDate) return window.alert("Enter termination date.");
    const ids = new Set(state.terminationCheckedIds);
    state.records = state.records.map((r) => !ids.has(r.id) ? r : normalizeRecord({
      ...r,
      serviceTermination: {
        reason,
        terminationDate,
        status: "TERMINATED",
      },
      officeAdjustment: r.officeAdjustment?.status === "ACTIVE" ? { ...(r.officeAdjustment || {}), status: "RELIEVED", relievedAt: terminationDate } : r.officeAdjustment,
      tenurePost: r.tenurePost?.status === "ACTIVE" ? { ...(r.tenurePost || {}), status: "RELIEVED", relieveDate: terminationDate } : r.tenurePost,
      source: "Local",
      updatedAt: new Date().toISOString(),
    }, "Local"));
    save();
    state.terminationCheckedIds = [];
    ["terminationReason", "terminationDate"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  }
  function render() {
    if (page === "form" || page === "reports") {
      const visible = filteredRecords();
      if (page === "form") {
        fillChoiceSelect($("crewLobby"), listOptions("crewLobby"), "Select crew lobby");
        fillChoiceSelect($("crewDesg"), listOptions("crewDesg"), "Select designation");
      }
      if (page === "reports") {
        fillSelect($("lobbyFilter"), uniq(activeRecords(), "crewLobby"), "Depots");
        fillSelect($("designationFilter"), uniqBy(activeRecords(), effectiveDesignation), "Designations");
        renderMetrics(visible); renderCountReport($("lobbyReport"), countBy(visible, "crewLobby")); renderCountReport($("designationReport"), countByFn(visible, effectiveDesignation)); renderCountReport($("officeDutyReport"), countByFn(visible.filter((r) => r.officeAdjustment?.status === "ACTIVE"), (r) => r.officeAdjustment?.officeName));
      }
      renderMainTable(visible);
      if ($("recordCountBadge")) $("recordCountBadge").textContent = `${activeRecords().length} records`;
      if ($("visibleCountBadge")) $("visibleCountBadge").textContent = `${visible.length} visible`;
    }
    if (page === "promotions") renderPromotionPage();
    if (page === "training") renderTrainingPage();
    if (page === "competency") renderCompetencyPage();
    if (page === "traffic") renderTrafficPage();
    if (page === "lists") renderListManager();
    if (page === "tenure") renderTenurePage();
    if (page === "office") renderOfficePage();
    if (page === "termination") renderTerminationPage();
    if (page === "locomotive") renderLocomotivePage();
    if (page === "trains" || page === "freight-trains" || page === "coaching-trains") renderTrainsPage();
  }

  if ($("crewForm")) {
    $("crewForm").addEventListener("submit", (e) => { e.preventDefault(); upsert(currentFormRecord()); });
    $("crewForm").dateOfBirth.addEventListener("input", syncDorField);
    setForm(emptyForm);
  }
  if ($("locomotiveForm")) {
    $("locomotiveForm").addEventListener("submit", (e) => { e.preventDefault(); upsertLocomotive(currentLocomotiveRecord()); });
    setLocomotiveForm(emptyLocomotiveForm);
  }
  if ($("freightTrainForm")) {
    $("freightTrainForm").addEventListener("submit", (e) => { e.preventDefault(); upsertTrain(currentTrainRecord("FREIGHT")); });
    setTrainForm("FREIGHT", emptyTrainForm);
  }
  if ($("coachingTrainForm")) {
    $("coachingTrainForm").addEventListener("submit", (e) => { e.preventDefault(); upsertTrain(currentTrainRecord("COACHING")); });
    setTrainForm("COACHING", emptyTrainForm);
  }
  if ($("resetFormBtn")) $("resetFormBtn").addEventListener("click", () => setForm(emptyForm));
  if ($("resetLocomotiveFormBtn")) $("resetLocomotiveFormBtn").addEventListener("click", () => setLocomotiveForm(emptyLocomotiveForm));
  if ($("resetFreightTrainFormBtn")) $("resetFreightTrainFormBtn").addEventListener("click", () => setTrainForm("FREIGHT", emptyTrainForm));
  if ($("resetCoachingTrainFormBtn")) $("resetCoachingTrainFormBtn").addEventListener("click", () => setTrainForm("COACHING", emptyTrainForm));
  if ($("deleteBtn")) $("deleteBtn").addEventListener("click", () => { if (window.confirm("Delete this crew record from the local database?")) deleteSelected(); });
  if ($("deleteLocomotiveBtn")) $("deleteLocomotiveBtn").addEventListener("click", () => { if (window.confirm("Delete this locomotive record from the local database?")) deleteSelectedLocomotive(); });
  if ($("deleteFreightTrainBtn")) $("deleteFreightTrainBtn").addEventListener("click", () => { if (window.confirm("Delete this freight train record from the local database?")) deleteSelectedTrain("FREIGHT"); });
  if ($("deleteCoachingTrainBtn")) $("deleteCoachingTrainBtn").addEventListener("click", () => { if (window.confirm("Delete this coaching train record from the local database?")) deleteSelectedTrain("COACHING"); });
  if ($("recordsTableBody")) $("recordsTableBody").addEventListener("click", (e) => { const b = e.target.closest("[data-edit-id]"); if (b) editRecord(b.getAttribute("data-edit-id")); });
  if ($("locomotiveTableBody")) $("locomotiveTableBody").addEventListener("click", (e) => { const b = e.target.closest("[data-edit-locomotive-id]"); if (b) editLocomotiveRecord(b.getAttribute("data-edit-locomotive-id")); });
  if ($("freightTrainTableBody")) $("freightTrainTableBody").addEventListener("click", (e) => { const b = e.target.closest("[data-edit-train-id]"); if (b) editTrainRecord(b.getAttribute("data-edit-train-id")); });
  if ($("coachingTrainTableBody")) $("coachingTrainTableBody").addEventListener("click", (e) => { const b = e.target.closest("[data-edit-train-id]"); if (b) editTrainRecord(b.getAttribute("data-edit-train-id")); });
  if ($("searchInput")) $("searchInput").addEventListener("input", (e) => { state.filters.search = e.target.value.trim(); render(); });
  if ($("locomotiveSearchInput")) $("locomotiveSearchInput").addEventListener("input", renderLocomotivePage);
  if ($("locomotiveBulkUploadBtn")) $("locomotiveBulkUploadBtn").addEventListener("click", importLocomotiveBulkFile);
  if ($("consistType")) $("consistType").addEventListener("change", syncLocomotiveConsistFields);
  if ($("freightTrainConsistType")) $("freightTrainConsistType").addEventListener("change", () => syncTrainConsistFields("freightTrain"));
  if ($("coachingTrainConsistType")) $("coachingTrainConsistType").addEventListener("change", () => syncTrainConsistFields("coachingTrain"));
  ["1", "2", "3"].forEach((suffix) => {
    if ($(`freightTrainLocomotive${suffix}`)) $(`freightTrainLocomotive${suffix}`).addEventListener("input", () => renderTrainMatchInfo("freightTrain"));
    if ($(`coachingTrainLocomotive${suffix}`)) $(`coachingTrainLocomotive${suffix}`).addEventListener("input", () => renderTrainMatchInfo("coachingTrain"));
  });
  if ($("lobbyFilter")) $("lobbyFilter").addEventListener("change", (e) => { state.filters.crewLobby = e.target.value; render(); });
  if ($("designationFilter")) $("designationFilter").addEventListener("change", (e) => { state.filters.crewDesg = e.target.value; render(); });
  if ($("resetFiltersBtn")) $("resetFiltersBtn").addEventListener("click", () => { state.filters = { search: "", crewLobby: "", crewDesg: "" }; ["searchInput", "lobbyFilter", "designationFilter"].forEach((id) => { if ($(id)) $(id).value = ""; }); render(); });
  if ($("downloadJsonBtn")) $("downloadJsonBtn").addEventListener("click", downloadJson);
  if ($("downloadCsvBtn")) $("downloadCsvBtn").addEventListener("click", downloadCsv);
  if ($("printBtn")) $("printBtn").addEventListener("click", () => window.print());
  if ($("bulkUploadBtn")) $("bulkUploadBtn").addEventListener("click", importBulkFile);
  if ($("promotionSearchInput")) $("promotionSearchInput").addEventListener("input", (e) => { state.promotionFilters.search = e.target.value.trim(); render(); });
  if ($("promotionLobbyFilter")) $("promotionLobbyFilter").addEventListener("change", (e) => { state.promotionFilters.crewLobby = e.target.value; render(); });
  if ($("promotionDesignationFilter")) $("promotionDesignationFilter").addEventListener("change", (e) => { state.promotionFilters.crewDesg = e.target.value; state.promotionCheckedIds = []; render(); });
  if ($("resetPromotionFiltersBtn")) $("resetPromotionFiltersBtn").addEventListener("click", () => { state.promotionFilters = { search: "", crewLobby: "", crewDesg: "" }; state.promotionCheckedIds = []; ["promotionSearchInput", "promotionLobbyFilter", "promotionDesignationFilter"].forEach((id) => { if ($(id)) $(id).value = ""; }); render(); });
  if ($("promotionTableBody")) $("promotionTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-promotion-id]"); if (!c) return; const id = c.getAttribute("data-promotion-id");
    if (c.checked) { if (!state.promotionCheckedIds.includes(id)) state.promotionCheckedIds.push(id); } else state.promotionCheckedIds = state.promotionCheckedIds.filter((x) => x !== id);
    renderPromotionPage();
  });
  if ($("selectAllPromotions")) $("selectAllPromotions").addEventListener("change", (e) => {
    const ids = filteredPromotionRecords().map((r) => r.id);
    state.promotionCheckedIds = e.target.checked ? [...new Set([...state.promotionCheckedIds, ...ids])] : state.promotionCheckedIds.filter((id) => !ids.includes(id));
    renderPromotionPage();
  });
  if ($("applyPromotionBtn")) $("applyPromotionBtn").addEventListener("click", applyBulkPromotion);
  if ($("trainingSearchInput")) $("trainingSearchInput").addEventListener("input", (e) => { state.trainingFilters.search = e.target.value.trim(); render(); });
  if ($("trainingLobbyFilter")) $("trainingLobbyFilter").addEventListener("change", (e) => { state.trainingFilters.crewLobby = e.target.value; render(); });
  if ($("trainingDesignationFilter")) $("trainingDesignationFilter").addEventListener("change", (e) => { state.trainingFilters.crewDesg = e.target.value; state.trainingCheckedIds = []; render(); });
  if ($("resetTrainingFiltersBtn")) $("resetTrainingFiltersBtn").addEventListener("click", () => {
    state.trainingFilters = { search: "", crewLobby: "", crewDesg: "" };
    state.trainingCheckedIds = [];
    ["trainingSearchInput", "trainingLobbyFilter", "trainingDesignationFilter"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  });
  if ($("trainingTableBody")) $("trainingTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-training-id]"); if (!c) return; const id = c.getAttribute("data-training-id");
    if (c.checked) { if (!state.trainingCheckedIds.includes(id)) state.trainingCheckedIds.push(id); } else state.trainingCheckedIds = state.trainingCheckedIds.filter((x) => x !== id);
    renderTrainingPage();
  });
  if ($("selectAllTraining")) $("selectAllTraining").addEventListener("change", (e) => {
    const ids = filteredTrainingRecords().map((r) => r.id);
    state.trainingCheckedIds = e.target.checked ? [...new Set([...state.trainingCheckedIds, ...ids])] : state.trainingCheckedIds.filter((id) => !ids.includes(id));
    renderTrainingPage();
  });
  if ($("trainingType")) $("trainingType").addEventListener("change", syncTrainingFormByType);
  if ($("applyTrainingBtn")) $("applyTrainingBtn").addEventListener("click", applyBulkTraining);
  if ($("competencySearchInput")) $("competencySearchInput").addEventListener("input", (e) => { state.competencyFilters.search = e.target.value.trim(); render(); });
  if ($("competencyLobbyFilter")) $("competencyLobbyFilter").addEventListener("change", (e) => { state.competencyFilters.crewLobby = e.target.value; render(); });
  if ($("competencyDesignationFilter")) $("competencyDesignationFilter").addEventListener("change", (e) => { state.competencyFilters.crewDesg = e.target.value; state.competencyCheckedIds = []; render(); });
  if ($("resetCompetencyFiltersBtn")) $("resetCompetencyFiltersBtn").addEventListener("click", () => {
    state.competencyFilters = { search: "", crewLobby: "", crewDesg: "" };
    state.competencyCheckedIds = [];
    ["competencySearchInput", "competencyLobbyFilter", "competencyDesignationFilter"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  });
  if ($("competencyTableBody")) $("competencyTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-competency-id]"); if (!c) return; const id = c.getAttribute("data-competency-id");
    if (c.checked) { if (!state.competencyCheckedIds.includes(id)) state.competencyCheckedIds.push(id); } else state.competencyCheckedIds = state.competencyCheckedIds.filter((x) => x !== id);
    renderCompetencyPage();
  });
  if ($("selectAllCompetency")) $("selectAllCompetency").addEventListener("change", (e) => {
    const ids = filteredCompetencyRecords().map((r) => r.id);
    state.competencyCheckedIds = e.target.checked ? [...new Set([...state.competencyCheckedIds, ...ids])] : state.competencyCheckedIds.filter((id) => !ids.includes(id));
    renderCompetencyPage();
  });
  if ($("applyCompetencyBtn")) $("applyCompetencyBtn").addEventListener("click", applyBulkCompetency);
  if ($("trafficSearchInput")) $("trafficSearchInput").addEventListener("input", (e) => { state.trafficFilters.search = e.target.value.trim(); render(); });
  if ($("trafficLobbyFilter")) $("trafficLobbyFilter").addEventListener("change", (e) => { state.trafficFilters.crewLobby = e.target.value; render(); });
  if ($("trafficDesignationFilter")) $("trafficDesignationFilter").addEventListener("change", (e) => { state.trafficFilters.crewDesg = e.target.value; state.trafficCheckedIds = []; render(); });
  if ($("resetTrafficFiltersBtn")) $("resetTrafficFiltersBtn").addEventListener("click", () => {
    state.trafficFilters = { search: "", crewLobby: "", crewDesg: "" };
    state.trafficCheckedIds = [];
    ["trafficSearchInput", "trafficLobbyFilter", "trafficDesignationFilter"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  });
  if ($("trafficTableBody")) $("trafficTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-traffic-id]"); if (!c) return; const id = c.getAttribute("data-traffic-id");
    if (c.checked) { if (!state.trafficCheckedIds.includes(id)) state.trafficCheckedIds.push(id); } else state.trafficCheckedIds = state.trafficCheckedIds.filter((x) => x !== id);
    renderTrafficPage();
  });
  if ($("selectAllTraffic")) $("selectAllTraffic").addEventListener("change", (e) => {
    const ids = filteredTrafficRecords().map((r) => r.id);
    state.trafficCheckedIds = e.target.checked ? [...new Set([...state.trafficCheckedIds, ...ids])] : state.trafficCheckedIds.filter((id) => !ids.includes(id));
    renderTrafficPage();
  });
  if ($("applyTrafficBtn")) $("applyTrafficBtn").addEventListener("click", applyTrafficCompetency);
  if ($("tenureSearchInput")) $("tenureSearchInput").addEventListener("input", (e) => { state.tenureFilters.search = e.target.value.trim(); render(); });
  if ($("tenureLobbyFilter")) $("tenureLobbyFilter").addEventListener("change", (e) => { state.tenureFilters.crewLobby = e.target.value; render(); });
  if ($("tenureDesignationFilter")) $("tenureDesignationFilter").addEventListener("change", (e) => { state.tenureFilters.crewDesg = e.target.value; state.tenureCheckedIds = []; render(); });
  if ($("resetTenureFiltersBtn")) $("resetTenureFiltersBtn").addEventListener("click", () => {
    state.tenureFilters = { search: "", crewLobby: "", crewDesg: "" };
    state.tenureCheckedIds = [];
    ["tenureSearchInput", "tenureLobbyFilter", "tenureDesignationFilter"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  });
  if ($("tenureTableBody")) $("tenureTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-tenure-id]"); if (!c) return; const id = c.getAttribute("data-tenure-id");
    if (c.checked) { if (!state.tenureCheckedIds.includes(id)) state.tenureCheckedIds.push(id); } else state.tenureCheckedIds = state.tenureCheckedIds.filter((x) => x !== id);
    renderTenurePage();
  });
  if ($("selectAllTenure")) $("selectAllTenure").addEventListener("change", (e) => {
    const ids = filteredTenureRecords().map((r) => r.id);
    state.tenureCheckedIds = e.target.checked ? [...new Set([...state.tenureCheckedIds, ...ids])] : state.tenureCheckedIds.filter((id) => !ids.includes(id));
    renderTenurePage();
  });
  if ($("tenureOrderDate")) $("tenureOrderDate").addEventListener("input", syncTenureCompletionField);
  if ($("applyTenureBtn")) $("applyTenureBtn").addEventListener("click", applyTenurePost);
  if ($("removeTenureBtn")) $("removeTenureBtn").addEventListener("click", removeTenurePost);
  if ($("officeSearchInput")) $("officeSearchInput").addEventListener("input", (e) => { state.officeFilters.search = e.target.value.trim(); render(); });
  if ($("officeLobbyFilter")) $("officeLobbyFilter").addEventListener("change", (e) => { state.officeFilters.crewLobby = e.target.value; render(); });
  if ($("officeDesignationFilter")) $("officeDesignationFilter").addEventListener("change", (e) => { state.officeFilters.crewDesg = e.target.value; state.officeCheckedIds = []; render(); });
  if ($("resetOfficeFiltersBtn")) $("resetOfficeFiltersBtn").addEventListener("click", () => {
    state.officeFilters = { search: "", crewLobby: "", crewDesg: "" };
    state.officeCheckedIds = [];
    ["officeSearchInput", "officeLobbyFilter", "officeDesignationFilter", "officeName"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  });
  if ($("officeTableBody")) $("officeTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-office-id]"); if (!c) return; const id = c.getAttribute("data-office-id");
    if (c.checked) { if (!state.officeCheckedIds.includes(id)) state.officeCheckedIds.push(id); } else state.officeCheckedIds = state.officeCheckedIds.filter((x) => x !== id);
    renderOfficePage();
  });
  if ($("selectAllOffice")) $("selectAllOffice").addEventListener("change", (e) => {
    const ids = filteredOfficeRecords().map((r) => r.id);
    state.officeCheckedIds = e.target.checked ? [...new Set([...state.officeCheckedIds, ...ids])] : state.officeCheckedIds.filter((id) => !ids.includes(id));
    renderOfficePage();
  });
  if ($("applyOfficeBtn")) $("applyOfficeBtn").addEventListener("click", applyOfficeAdjustment);
  if ($("removeOfficeBtn")) $("removeOfficeBtn").addEventListener("click", removeOfficeAdjustment);
  if ($("terminationSearchInput")) $("terminationSearchInput").addEventListener("input", (e) => { state.terminationFilters.search = e.target.value.trim(); render(); });
  if ($("terminationLobbyFilter")) $("terminationLobbyFilter").addEventListener("change", (e) => { state.terminationFilters.crewLobby = e.target.value; render(); });
  if ($("terminationDesignationFilter")) $("terminationDesignationFilter").addEventListener("change", (e) => { state.terminationFilters.crewDesg = e.target.value; state.terminationCheckedIds = []; render(); });
  if ($("resetTerminationFiltersBtn")) $("resetTerminationFiltersBtn").addEventListener("click", () => {
    state.terminationFilters = { search: "", crewLobby: "", crewDesg: "" };
    state.terminationCheckedIds = [];
    ["terminationSearchInput", "terminationLobbyFilter", "terminationDesignationFilter", "terminationReason", "terminationDate"].forEach((id) => { if ($(id)) $(id).value = ""; });
    render();
  });
  if ($("terminationTableBody")) $("terminationTableBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-termination-id]"); if (!c) return; const id = c.getAttribute("data-termination-id");
    if (c.checked) { if (!state.terminationCheckedIds.includes(id)) state.terminationCheckedIds.push(id); } else state.terminationCheckedIds = state.terminationCheckedIds.filter((x) => x !== id);
    renderTerminationPage();
  });
  if ($("selectAllTermination")) $("selectAllTermination").addEventListener("change", (e) => {
    const ids = filteredTerminationRecords().map((r) => r.id);
    state.terminationCheckedIds = e.target.checked ? [...new Set([...state.terminationCheckedIds, ...ids])] : state.terminationCheckedIds.filter((id) => !ids.includes(id));
    renderTerminationPage();
  });
  if ($("applyTerminationBtn")) $("applyTerminationBtn").addEventListener("click", applyTermination);
  if ($("addListValueBtn")) $("addListValueBtn").addEventListener("click", addListValue);
  if ($("listFieldSelect")) $("listFieldSelect").addEventListener("change", renderListManager);
  if ($("listValuesTableBody")) $("listValuesTableBody").addEventListener("click", (e) => {
    const button = e.target.closest("[data-list-delete]");
    if (!button) return;
    deleteListValue(button.getAttribute("data-list-delete"));
  });
  render();
})();
