const STORAGE_KEYS = {
  user: "nobleShieldsUser",
  properties: "nobleShieldsProperties",
  reports: "nobleShieldsReports",
  schedules: "nobleShieldsSchedules",
  employees: "nobleShieldsEmployees",
  employeesSeeded: "nobleShieldsEmployeesSeeded",
  timecards: "nobleShieldsTimecards",
  visitors: "nobleShieldsVisitors",
  messages: "nobleShieldsMessages",
  policies: "nobleShieldsPolicies",
  scheduleTemplates: "nobleShieldsScheduleTemplates",
};

const defaultProperties = [
  {
    id: "p-101",
    name: "Harbor Point Apartments",
    address: "410 Lakeview Drive",
    zone: "North Patrol",
    contact: "M. Jenkins",
    latitude: 35.2271,
    longitude: -80.8431,
    geofenceRadiusMeters: 300,
    status: "Due",
    lastCheck: "Not checked today",
    notes: "Garage gate code updated. Verify west stairwell lighting.",
  },
  {
    id: "p-102",
    name: "Cedar Ridge Plaza",
    address: "855 Market Street",
    zone: "Retail Watch",
    contact: "A. Patel",
    latitude: 35.2226,
    longitude: -80.8373,
    geofenceRadiusMeters: 300,
    status: "Checked",
    lastCheck: "06:50 AM",
    notes: "Loading dock clear. Overnight tenant reported no issues.",
  },
  {
    id: "p-103",
    name: "Riverside Storage",
    address: "1220 Foundry Lane",
    zone: "Industrial",
    contact: "S. Gomez",
    latitude: 35.214,
    longitude: -80.858,
    geofenceRadiusMeters: 350,
    status: "Attention",
    lastCheck: "05:35 AM",
    notes: "Fence panel near bay 14 needs follow-up inspection.",
  },
  {
    id: "p-104",
    name: "Oak Square Offices",
    address: "210 Grant Avenue",
    zone: "Business District",
    contact: "D. Walker",
    latitude: 35.235,
    longitude: -80.826,
    geofenceRadiusMeters: 300,
    status: "Due",
    lastCheck: "Not checked today",
    notes: "Confirm lobby doors are secured after tenant event.",
  },
  {
    id: "p-aesc-training",
    name: "AESC Training Site",
    address: "Address needed",
    zone: "Training",
    contact: "AESC",
    latitude: 0,
    longitude: 0,
    geofenceRadiusMeters: 300,
    status: "Due",
    lastCheck: "Not checked today",
    notes: "Update address and geofence coordinates from the Properties tab.",
  },
];

const defaultEmployees = [
  {
    id: "e-1042",
    code: "NS-1042",
    name: "Officer NS-1042",
    role: "Security Officer",
    assignedPropertyId: "p-101",
    assignedPropertyIds: ["p-101"],
    phone: "",
    status: "Active",
    notes: "Demo officer account.",
    addedAt: "May 16, 2026",
    terminatedAt: "",
  },
  {
    id: "e-1024",
    code: "NS-1024",
    name: "Officer NS-1024",
    role: "Security Officer",
    assignedPropertyId: "p-aesc-training",
    assignedPropertyIds: ["p-aesc-training"],
    phone: "",
    status: "Active",
    notes: "Demo officer account.",
    addedAt: "May 16, 2026",
    terminatedAt: "",
  },
  {
    id: "e-1043",
    code: "NS-1043",
    name: "Avery Brooks",
    role: "Shift Supervisor",
    assignedPropertyId: "all",
    assignedPropertyIds: ["all"],
    phone: "",
    status: "Active",
    notes: "North Patrol supervisor.",
    addedAt: "May 16, 2026",
    terminatedAt: "",
  },
  {
    id: "e-1044",
    code: "NS-1044",
    name: "Morgan Lee",
    role: "Security Officer",
    assignedPropertyId: "p-102",
    assignedPropertyIds: ["p-102"],
    phone: "",
    status: "Active",
    notes: "Retail Watch officer.",
    addedAt: "May 16, 2026",
    terminatedAt: "",
  },
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let properties = load(STORAGE_KEYS.properties, defaultProperties);
let reports = load(STORAGE_KEYS.reports, []);
let schedules = load(STORAGE_KEYS.schedules, []);
let employees = load(STORAGE_KEYS.employees, defaultEmployees);
let timecards = load(STORAGE_KEYS.timecards, []);
let visitors = load(STORAGE_KEYS.visitors, []);
let messages = load(STORAGE_KEYS.messages, []);
let policies = load(STORAGE_KEYS.policies, []);
let scheduleTemplates = load(STORAGE_KEYS.scheduleTemplates, []);
let currentUser = load(STORAGE_KEYS.user, null);
let gpsWatchId = null;
let gpsTimerId = null;

if (!load(STORAGE_KEYS.employeesSeeded, false)) {
  if (!Array.isArray(employees) || employees.length === 0) {
    employees = defaultEmployees;
  }
  save(STORAGE_KEYS.employees, employees);
  save(STORAGE_KEYS.employeesSeeded, true);
}

employees = employees.map((employee) => ({
  ...employee,
  assignedPropertyIds:
    employee.assignedPropertyIds ||
    [
      employee.assignedPropertyId ||
        defaultEmployees.find((defaultEmployee) => defaultEmployee.code === employee.code)?.assignedPropertyId ||
        "p-101",
    ],
  assignedPropertyId:
    employee.assignedPropertyId ||
    employee.assignedPropertyIds?.[0] ||
    defaultEmployees.find((defaultEmployee) => defaultEmployee.code === employee.code)?.assignedPropertyId ||
    "p-101",
}));
save(STORAGE_KEYS.employees, employees);

properties = properties.map((property) => {
  const defaults = defaultProperties.find((item) => item.id === property.id);
  return {
    ...property,
    latitude: property.latitude ?? defaults?.latitude ?? 0,
    longitude: property.longitude ?? defaults?.longitude ?? 0,
    geofenceRadiusMeters: property.geofenceRadiusMeters ?? defaults?.geofenceRadiusMeters ?? 300,
  };
});
save(STORAGE_KEYS.properties, properties);

function load(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  queueBackendSync();
}

var backendSyncTimer;

function stateForBackend() {
  return {
    [STORAGE_KEYS.properties]: properties,
    [STORAGE_KEYS.reports]: reports,
    [STORAGE_KEYS.schedules]: schedules,
    [STORAGE_KEYS.employees]: employees,
    [STORAGE_KEYS.timecards]: timecards,
    [STORAGE_KEYS.visitors]: visitors,
    [STORAGE_KEYS.messages]: messages,
    [STORAGE_KEYS.policies]: policies,
    [STORAGE_KEYS.scheduleTemplates]: scheduleTemplates,
  };
}

function applyBackendState(state) {
  if (!state || typeof state !== "object") {
    return;
  }
  properties = state[STORAGE_KEYS.properties] || properties;
  reports = state[STORAGE_KEYS.reports] || reports;
  schedules = state[STORAGE_KEYS.schedules] || schedules;
  employees = state[STORAGE_KEYS.employees] || employees;
  timecards = state[STORAGE_KEYS.timecards] || timecards;
  visitors = state[STORAGE_KEYS.visitors] || visitors;
  messages = state[STORAGE_KEYS.messages] || messages;
  policies = state[STORAGE_KEYS.policies] || policies;
  scheduleTemplates = state[STORAGE_KEYS.scheduleTemplates] || scheduleTemplates;
  Object.entries(stateForBackend()).forEach(([key, value]) => {
    localStorage.setItem(key, JSON.stringify(value));
  });
}

function queueBackendSync() {
  window.clearTimeout(backendSyncTimer);
  backendSyncTimer = window.setTimeout(syncBackendState, 250);
}

async function syncBackendState() {
  try {
    await fetch(`${window.NOBLE_API_BASE || ""}/api/state`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(stateForBackend()),
    });
  } catch {
    // The app still works offline or when opened as a file/mobile shell.
  }
}

async function hydrateBackendState() {
  try {
    const response = await fetch(`${window.NOBLE_API_BASE || ""}/api/state`, { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    applyBackendState(await response.json());
    renderAll();
  } catch {
    // Local storage remains the offline fallback.
  }
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDateTime(date = new Date()) {
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(date = new Date()) {
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function dateKeyOffset(daysFromToday) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return todayKey(date);
}

function displayDateKey(key) {
  if (!key) {
    return formatDate();
  }
  return new Date(`${key}T12:00:00`).toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDuration(hours) {
  return hours.toFixed(2);
}

function hoursBetween(startIso, endIso = new Date().toISOString()) {
  return Math.max(0, (new Date(endIso) - new Date(startIso)) / 36e5);
}

function minutesFromTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function timeFromMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function displayTime(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return new Date(2026, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function propertyName(propertyId) {
  if (propertyId === "all") {
    return "All properties";
  }
  return properties.find((property) => property.id === propertyId)?.name || "Unassigned";
}

function assignedPropertyIds(employee) {
  if (!employee) {
    return [];
  }
  const ids = employee.assignedPropertyIds?.length
    ? employee.assignedPropertyIds
    : [employee.assignedPropertyId || "p-101"];
  return ids.includes("all") ? ["all"] : [...new Set(ids)];
}

function propertyNamesForEmployee(employee) {
  const ids = assignedPropertyIds(employee);
  if (ids.includes("all")) {
    return "All properties";
  }
  return ids.map(propertyName).join(", ") || "Unassigned";
}

function employeeCanAccessProperty(employee, propertyId) {
  const ids = assignedPropertyIds(employee);
  return ids.includes("all") || ids.includes(propertyId);
}

function primaryAssignedPropertyId(employee) {
  const ids = assignedPropertyIds(employee);
  return ids.includes("all") ? properties[0]?.id : ids[0];
}

function selectedValues(selector) {
  return [...$(selector).selectedOptions].map((option) => option.value);
}

function setMultiSelectValues(selector, values) {
  const selected = new Set(values);
  [...$(selector).options].forEach((option) => {
    option.selected = selected.has(option.value);
  });
}

function resetEmployeeForm() {
  $("#employeeForm").reset();
  $("#employeeProfileId").value = "";
  $("#employeeRole").value = "Security Officer";
  $("#employeeFormTitle").textContent = "Add Employee";
  $("#employeeSubmitLabel").textContent = "Add employee";
  $("#cancelEmployeeEditBtn").hidden = true;
  $("#employeeError").textContent = "";
  setMultiSelectValues("#employeeAssignedProperty", []);
}

function editEmployeeProfile(employeeId) {
  const employee = employees.find((item) => item.id === employeeId);
  if (!employee) {
    return;
  }

  $("#employeeProfileId").value = employee.id;
  $("#employeeFullName").value = employee.name;
  $("#employeeCode").value = employee.code;
  $("#employeeRole").value = employee.role;
  $("#employeePhone").value = employee.phone || "";
  $("#employeeNotes").value = employee.notes || "";
  setMultiSelectValues("#employeeAssignedProperty", assignedPropertyIds(employee));
  $("#employeeFormTitle").textContent = "Edit Employee";
  $("#employeeSubmitLabel").textContent = "Save profile";
  $("#cancelEmployeeEditBtn").hidden = false;
  $("#employeeError").textContent = "";
  $("#employeeForm").scrollIntoView({ behavior: "smooth", block: "start" });
}

function distanceMeters(from, to) {
  const earthRadius = 6371000;
  const toRadians = (value) => (value * Math.PI) / 180;
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location is not available on this device."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          capturedAt: new Date().toISOString(),
        });
      },
      () => reject(new Error("Location permission is required for this action.")),
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30000,
      },
    );
  });
}

async function verifyGeofence(propertyId) {
  const property = properties.find((item) => item.id === propertyId);
  if (!property) {
    throw new Error("Property could not be found.");
  }
  if (!property.latitude || !property.longitude) {
    throw new Error("This property does not have geofence coordinates.");
  }

  const location = await getCurrentLocation();
  const distance = distanceMeters(location, property);
  const allowed = distance <= property.geofenceRadiusMeters;
  return {
    allowed,
    propertyId,
    propertyName: property.name,
    distanceMeters: Math.round(distance),
    radiusMeters: property.geofenceRadiusMeters,
    location,
  };
}

function geofenceFromLocation(propertyId, location) {
  const property = properties.find((item) => item.id === propertyId);
  if (!property || !location) {
    return null;
  }

  const distance = distanceMeters(location, property);
  return {
    allowed: distance <= property.geofenceRadiusMeters,
    propertyId,
    propertyName: property.name,
    distanceMeters: Math.round(distance),
    radiusMeters: property.geofenceRadiusMeters,
    location,
  };
}

function applyGpsLocation(location) {
  const activeCard = currentTimecard();
  if (!activeCard) {
    stopLiveTracking();
    return;
  }

  const geofence = geofenceFromLocation(activeCard.assignedPropertyId, location);
  const point = {
    ...location,
    distanceMeters: geofence?.distanceMeters ?? null,
    insideGeofence: Boolean(geofence?.allowed),
  };

  timecards = timecards.map((timecard) =>
    timecard.id === activeCard.id
      ? {
          ...timecard,
          lastLocation: point,
          lastGeofence: geofence,
          locations: [...(timecard.locations || []), point].slice(-120),
        }
      : timecard,
  );
  save(STORAGE_KEYS.timecards, timecards);
  renderPayrollAndGps();
}

function startLiveTracking() {
  if (gpsWatchId || gpsTimerId || !navigator.geolocation || !currentTimecard()) {
    return;
  }

  gpsWatchId = navigator.geolocation.watchPosition(
    (position) =>
      applyGpsLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        capturedAt: new Date().toISOString(),
      }),
    () => {},
    {
      enableHighAccuracy: true,
      maximumAge: 15000,
      timeout: 15000,
    },
  );

  gpsTimerId = window.setInterval(async () => {
    try {
      applyGpsLocation(await getCurrentLocation());
    } catch {
      // The next location permission/update attempt will try again.
    }
  }, 60000);
}

function stopLiveTracking() {
  if (gpsWatchId && navigator.geolocation) {
    navigator.geolocation.clearWatch(gpsWatchId);
  }
  if (gpsTimerId) {
    window.clearInterval(gpsTimerId);
  }
  gpsWatchId = null;
  gpsTimerId = null;
}

function showActionMessage(message) {
  const target = $("#clockMessage") || $("#loginError");
  if (target) {
    target.textContent = message;
  }
}

function filesToPhotos(files) {
  return Promise.all(
    [...files].map(
      (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              name: file.name,
              type: file.type,
              size: file.size,
              dataUrl: reader.result,
            });
          reader.onerror = () => reject(new Error("Could not read photo."));
          reader.readAsDataURL(file);
        }),
    ),
  );
}

function loggedInEmployee() {
  return employees.find((employee) => employee.code === currentUser?.id);
}

function canViewAllSites() {
  const employee = loggedInEmployee();
  return Boolean(employee && (assignedPropertyIds(employee).includes("all") || employee.role !== "Security Officer"));
}

function visibleProperties() {
  const employee = loggedInEmployee();
  if (canViewAllSites()) {
    return properties;
  }
  return properties.filter((property) => employeeCanAccessProperty(employee, property.id));
}

function visibleReports() {
  const propertyIds = new Set(visibleProperties().map((property) => property.id));
  return reports.filter((report) => propertyIds.has(report.propertyId));
}

function visibleSchedules() {
  const propertyIds = new Set(visibleProperties().map((property) => property.id));
  return schedules.filter((check) => propertyIds.has(check.propertyId));
}

function visibleEmployees() {
  const employee = loggedInEmployee();
  if (canViewAllSites()) {
    return employees;
  }
  const propertyIds = assignedPropertyIds(employee);
  return employees.filter((item) => assignedPropertyIds(item).some((id) => propertyIds.includes(id)));
}

function visibleVisitors() {
  const propertyIds = new Set(visibleProperties().map((property) => property.id));
  return visitors.filter((visitor) => propertyIds.has(visitor.propertyId));
}

function visiblePolicies() {
  const propertyIds = new Set(["all", ...visibleProperties().map((property) => property.id)]);
  return policies.filter((policy) => propertyIds.has(policy.propertyId));
}

function visibleMessages() {
  const employee = loggedInEmployee();
  if (!employee) {
    return [];
  }

  return messages.filter((message) => {
    if (message.audience === "all") {
      return true;
    }
    if (message.audience === "property") {
      return employeeCanAccessProperty(employee, message.target);
    }
    if (message.audience === "role") {
      return message.target === employee.role;
    }
    if (message.audience === "employee") {
      return message.target === employee.code;
    }
    return false;
  });
}

function propertyInUse(propertyId) {
  return (
    employees.some((employee) => employeeCanAccessProperty(employee, propertyId)) ||
    reports.some((report) => report.propertyId === propertyId) ||
    schedules.some((check) => check.propertyId === propertyId) ||
    timecards.some((timecard) => timecard.assignedPropertyId === propertyId) ||
    visitors.some((visitor) => visitor.propertyId === propertyId) ||
    policies.some((policy) => policy.propertyId === propertyId) ||
    messages.some((message) => message.audience === "property" && message.target === propertyId)
  );
}

function resetPropertyForm() {
  $("#propertyForm").reset();
  $("#propertyId").value = "";
  $("#propertyRadius").value = "300";
  $("#propertyStatus").value = "Due";
  $("#propertyFormMode").textContent = "New site";
  $("#cancelPropertyEditBtn").hidden = true;
  $("#propertyError").textContent = "";
}

function currentTimecard() {
  return timecards.find((timecard) => timecard.employeeCode === currentUser?.id && !timecard.clockOut);
}

function todaysTimecards() {
  const key = todayKey();
  return timecards.filter((timecard) => timecard.employeeCode === currentUser?.id && timecard.date === key);
}

function visibleTimecards() {
  const employee = loggedInEmployee();
  if (canViewAllSites()) {
    return timecards;
  }
  return timecards.filter((timecard) => timecard.employeeCode === employee?.code);
}

function timecardHours(timecard) {
  return timecard.clockOut ? timecard.hours : hoursBetween(timecard.clockIn);
}

function activateApp(user) {
  currentUser = user;
  save(STORAGE_KEYS.user, currentUser);
  $("#employeeName").textContent = currentUser.name;
  $("#loginScreen").hidden = true;
  $("#appScreen").hidden = false;
  $$(".nav-tab").forEach((button) => {
    if (button.dataset.tab === "employees") {
      button.hidden = false;
    }
  });
  renderAll();
  if (!canViewAllSites() && !currentTimecard()) {
    setTab("employees");
  }
}

function activateLogin() {
  currentUser = null;
  localStorage.removeItem(STORAGE_KEYS.user);
  $("#appScreen").hidden = true;
  $("#loginScreen").hidden = false;
  $("#employeeId").focus();
}

function setTab(tabId) {
  $$(".nav-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabId);
  });
  $$(".tab-view").forEach((view) => {
    view.classList.toggle("active", view.id === tabId);
  });
  const titleMap = {
    dashboard: "Dashboard",
    properties: "Properties",
    schedules: "Schedules",
    employees: "Employees",
    visitors: "Visitors",
    mail: "Mail",
    policies: "Policies",
    reports: "Reports",
  };
  $("#pageTitle").textContent =
    tabId === "employees" && !canViewAllSites()
      ? "Officer"
      : titleMap[tabId] || tabId.charAt(0).toUpperCase() + tabId.slice(1);
}

function renderAll() {
  renderMetrics();
  renderDashboardProperties();
  renderPropertyAdmin();
  renderPropertyCards();
  renderScheduleOptions();
  renderSchedules();
  renderAutoScheduleOptions();
  renderScheduleTemplates();
  renderEmployees();
  renderOfficerTimeClock();
  renderPayrollAndGps();
  renderVisitorOptions();
  renderVisitors();
  renderMailOptions();
  renderMail();
  renderPolicyOptions();
  renderPolicies();
  renderReportOptions();
  renderReports();
  $("#reportTime").textContent = formatDateTime();
  $("#scheduleDateLabel").textContent = formatDate();
  $("#employeeDateLabel").textContent = formatDate();
  $("#clockTodayLabel").textContent = formatDate();
  $("#visitorDateLabel").textContent = formatDate();
  $("#mailDateLabel").textContent = formatDate();
  $("#policyDateLabel").textContent = formatDate();
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function renderMetrics() {
  const scopedProperties = visibleProperties();
  const scopedReports = visibleReports();
  const scopedSchedules = visibleSchedules();
  $("#assignedCount").textContent = scopedProperties.length;
  $("#checksCount").textContent = scopedProperties.filter((property) => property.status === "Checked").length;
  $("#scheduledCount").textContent = scopedSchedules.length;
  $("#activeEmployeeCount").textContent = visibleEmployees().filter((employee) => employee.status === "Active").length;
  $("#openIncidents").textContent = scopedReports.filter((report) => report.followUp || ["High", "Critical"].includes(report.severity)).length;
  const latestReport = scopedReports[0]?.createdAt;
  const latestCheck = scopedProperties
    .map((property) => property.lastCheck)
    .find((lastCheck) => lastCheck !== "Not checked today");
  $("#lastActivity").textContent = latestReport || latestCheck || "None";
}

function sortedSchedules() {
  return [...visibleSchedules()].sort((a, b) => a.time.localeCompare(b.time));
}

function renderDashboardProperties() {
  $("#dashboardProperties").innerHTML = visibleProperties()
    .slice(0, 4)
    .map(
      (property) => `
        <article class="property-row">
          <div class="row-top">
            <div>
              <strong>${property.name}</strong>
              <span>${property.zone} • ${property.address}</span>
            </div>
            <span class="status ${property.status}">${property.status}</span>
          </div>
          <p class="meta">Last check: ${property.lastCheck}</p>
        </article>
      `,
    )
    .join("");
}

function renderPropertyAdmin() {
  $("#propertyAdminPanel").hidden = !canViewAllSites();
  if (!canViewAllSites()) {
    return;
  }

  $("#managedPropertyList").innerHTML = properties
    .map(
      (property) => `
        <article class="property-row">
          <div class="row-top">
            <div>
              <strong>${property.name}</strong>
              <span>${property.zone} • ${property.address}</span>
            </div>
            <span class="status ${property.status}">${property.status}</span>
          </div>
          <p class="meta">Contact: ${property.contact} • Geofence: ${property.geofenceRadiusMeters}m • ${property.latitude}, ${property.longitude}</p>
          <div class="employee-actions">
            <button class="secondary-btn" data-edit-property="${property.id}">
              <i data-lucide="pencil" aria-hidden="true"></i>
              Edit
            </button>
            <button class="ghost-btn compact" data-remove-property="${property.id}">
              <i data-lucide="trash-2" aria-hidden="true"></i>
              Remove
            </button>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderPropertyCards() {
  const search = $("#propertySearch").value.trim().toLowerCase();
  const status = $("#propertyFilter").value;
  const filtered = visibleProperties().filter((property) => {
    const matchesStatus = status === "all" || property.status === status;
    const haystack = `${property.name} ${property.address} ${property.zone}`.toLowerCase();
    return matchesStatus && haystack.includes(search);
  });

  $("#propertyCards").innerHTML = filtered
    .map(
      (property) => `
        <article class="property-card">
          <div class="row-top">
            <div>
              <strong>${property.name}</strong>
              <span>${property.address}</span>
            </div>
            <span class="status ${property.status}">${property.status}</span>
          </div>
          <p class="meta">Zone: ${property.zone} • Contact: ${property.contact}</p>
          <p class="meta">Geofence: ${property.geofenceRadiusMeters} meters from site center</p>
          <p>${property.notes}</p>
          <p class="meta">Last check: ${property.lastCheck}</p>
          <footer>
            <button class="secondary-btn" data-check="${property.id}">
              <i data-lucide="check-circle-2" aria-hidden="true"></i>
              Mark checked
            </button>
            <button class="ghost-btn" data-attention="${property.id}">
              <i data-lucide="alert-triangle" aria-hidden="true"></i>
              Flag
            </button>
          </footer>
        </article>
      `,
    )
    .join("");

  if (!filtered.length) {
    $("#propertyCards").innerHTML = `<div class="panel empty-state"></div>`;
  }
}

function renderReportOptions() {
  $("#reportProperty").innerHTML = visibleProperties()
    .map((property) => `<option value="${property.id}">${property.name}</option>`)
    .join("");
  $("#clearReportsBtn").hidden = !canViewAllSites();
}

function renderScheduleOptions() {
  $("#scheduleForm").hidden = !canViewAllSites();
  $("#autoScheduleForm").hidden = !canViewAllSites();
  $("#scheduleTemplatePanel").hidden = !canViewAllSites();
  $("#clearScheduleBtn").hidden = !canViewAllSites();
  const selectedProperty = $("#scheduleProperty").value;
  $("#scheduleProperty").innerHTML = visibleProperties()
    .map((property) => `<option value="${property.id}">${property.name}</option>`)
    .join("");
  if (selectedProperty && visibleProperties().some((property) => property.id === selectedProperty)) {
    $("#scheduleProperty").value = selectedProperty;
  }
  renderScheduleOfficerOptions();
}

function renderScheduleOfficerOptions() {
  const selectedProperty = $("#scheduleProperty").value;
  const selectedOfficer = $("#scheduleOfficer").value;
  const activeEmployees = employees.filter(
    (employee) =>
      employee.status === "Active" &&
      employeeCanAccessProperty(employee, selectedProperty),
  );
  $("#scheduleOfficer").innerHTML = activeEmployees
    .map((employee) => `<option value="${employee.code}">${employee.name} (${employee.code})</option>`)
    .join("");
  if (selectedOfficer && activeEmployees.some((employee) => employee.code === selectedOfficer)) {
    $("#scheduleOfficer").value = selectedOfficer;
  }
  $("#scheduleOfficer").disabled = !activeEmployees.length;
}

function renderAutoScheduleOptions() {
  if (!canViewAllSites()) {
    return;
  }

  const selectedProperty = $("#autoScheduleProperty").value;
  $("#autoScheduleProperty").innerHTML = properties
    .map((property) => `<option value="${property.id}">${property.name}</option>`)
    .join("");
  if (selectedProperty && properties.some((property) => property.id === selectedProperty)) {
    $("#autoScheduleProperty").value = selectedProperty;
  }

  const propertyId = $("#autoScheduleProperty").value;
  const selectedOfficer = $("#autoScheduleOfficer").value;
  const activeEmployees = employees.filter(
    (employee) =>
      employee.status === "Active" &&
      employeeCanAccessProperty(employee, propertyId),
  );
  $("#autoScheduleOfficer").innerHTML = activeEmployees
    .map((employee) => `<option value="${employee.code}">${employee.name} (${employee.code})</option>`)
    .join("");
  if (selectedOfficer && activeEmployees.some((employee) => employee.code === selectedOfficer)) {
    $("#autoScheduleOfficer").value = selectedOfficer;
  }
  $("#autoScheduleOfficer").disabled = !activeEmployees.length;
}

function renderEmployees() {
  $("#employeeTabLabel").textContent = canViewAllSites() ? "Employees" : "Officer";
  $("#officerPanel").hidden = canViewAllSites();
  $(".employee-layout").hidden = !canViewAllSites();

  if (!canViewAllSites()) {
    return;
  }

  $("#employeeAssignedProperty").innerHTML = [
    `<option value="all">All properties</option>`,
    ...properties.map((property) => `<option value="${property.id}">${property.name}</option>`),
  ].join("");
  const editingEmployee = employees.find((employee) => employee.id === $("#employeeProfileId").value);
  setMultiSelectValues("#employeeAssignedProperty", editingEmployee ? assignedPropertyIds(editingEmployee) : []);

  const filter = $("#employeeFilter").value;
  const visibleRoster = employees
    .filter((employee) => filter === "all" || employee.status === filter)
    .sort((a, b) => a.name.localeCompare(b.name));

  $("#employeeList").innerHTML = visibleRoster
    .map(
      (employee) => `
        <article class="employee-row">
          <div>
            <div class="row-top">
              <div>
                <strong>${employee.name}</strong>
                <span>${employee.code} • ${employee.role} • ${propertyNamesForEmployee(employee)}${employee.phone ? ` • ${employee.phone}` : ""}</span>
              </div>
              <span class="status ${employee.status}">${employee.status}</span>
            </div>
            <p class="meta">${employee.notes || "No notes."}${employee.terminatedAt ? ` • Terminated ${employee.terminatedAt}` : ` • Added ${employee.addedAt}`}</p>
            <div class="assignment-editor">
              <label>
                Site assignments
                <select data-assignment-select="${employee.id}" multiple size="4">
                  <option value="all" ${assignedPropertyIds(employee).includes("all") ? "selected" : ""}>All properties</option>
                  ${properties
                    .map(
                      (property) =>
                        `<option value="${property.id}" ${assignedPropertyIds(employee).includes(property.id) ? "selected" : ""}>${property.name}</option>`,
                    )
                    .join("")}
                </select>
              </label>
              <button class="secondary-btn" data-update-assignments="${employee.id}" type="button">
                <i data-lucide="map-pin-check" aria-hidden="true"></i>
                Save sites
              </button>
            </div>
          </div>
          <div class="employee-actions">
            <button class="secondary-btn" data-edit-employee="${employee.id}" type="button">
              <i data-lucide="pencil" aria-hidden="true"></i>
              Edit profile
            </button>
            ${
              employee.status === "Active"
                ? `<button class="ghost-btn compact" data-terminate-employee="${employee.id}">
                    <i data-lucide="user-x" aria-hidden="true"></i>
                    Terminate
                  </button>`
                : `<button class="secondary-btn" data-reactivate-employee="${employee.id}">
                    <i data-lucide="user-check" aria-hidden="true"></i>
                    Reactivate
                  </button>
                  <button class="ghost-btn compact" data-remove-employee="${employee.id}">
                    <i data-lucide="trash-2" aria-hidden="true"></i>
                    Remove
                  </button>`
            }
          </div>
        </article>
      `,
    )
    .join("");
}

function renderOfficerTimeClock() {
  const employee = loggedInEmployee();
  if (!employee) {
    return;
  }

  const activeCard = currentTimecard();
  const todayCards = todaysTimecards();
  const completedHours = todayCards.reduce(
    (total, timecard) => total + (timecard.clockOut ? timecard.hours : 0),
    0,
  );
  const runningHours = activeCard ? hoursBetween(activeCard.clockIn) : 0;

  $("#officerProfileName").textContent = employee.name;
  $("#officerProfileCode").textContent = employee.code;
  $("#officerProfileProperty").textContent = propertyNamesForEmployee(employee);
  $("#officerProfileRole").textContent = employee.role;
  $("#officerStatusBadge").textContent = activeCard ? "On duty" : "Off duty";
  $("#officerStatusBadge").className = `status ${activeCard ? "Active" : "Pending"}`;
  $("#currentShiftTime").textContent = activeCard ? `${formatDuration(runningHours)} hrs` : "Not clocked in";
  $("#hoursToday").textContent = formatDuration(completedHours + runningHours);
  $("#clockInBtn").disabled = Boolean(activeCard);
  $("#clockOutBtn").disabled = !activeCard;
  const clockProperties = visibleProperties();
  const selectedClockProperty = $("#clockProperty").value;
  $("#clockProperty").innerHTML = clockProperties
    .map((property) => `<option value="${property.id}">${property.name}</option>`)
    .join("");
  if (selectedClockProperty && clockProperties.some((property) => property.id === selectedClockProperty)) {
    $("#clockProperty").value = selectedClockProperty;
  }
  $("#clockProperty").disabled = Boolean(activeCard);

  $("#clockHistory").innerHTML = todayCards
    .slice()
    .reverse()
    .map(
      (timecard) => `
        <article class="schedule-row">
          <div class="schedule-time">
            ${new Date(timecard.clockIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            <span>${timecard.clockOut ? "Completed shift" : "Active shift"}</span>
          </div>
          <div>
            <div class="row-top">
              <div>
                <strong>${propertyName(timecard.assignedPropertyId)}</strong>
                <span>${timecard.clockOut ? `Clocked out ${new Date(timecard.clockOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Currently clocked in"}</span>
              </div>
              <span class="status ${timecard.clockOut ? "Complete" : "Active"}">${timecard.clockOut ? `${formatDuration(timecard.hours)} hrs` : "Active"}</span>
            </div>
          </div>
          <p class="meta">${timecard.clockOut ? "Recorded" : "Clock out when shift ends"}</p>
        </article>
      `,
    )
    .join("");

  if (activeCard) {
    startLiveTracking();
  }
}

function renderPayrollAndGps() {
  $("#payrollPanel").hidden = !canViewAllSites();
  if (!canViewAllSites()) {
    return;
  }

  const filter = $("#payrollFilter").value || "today";
  const today = todayKey();
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const payrollCards = visibleTimecards().filter((timecard) => {
    if (filter === "today") {
      return timecard.date === today;
    }
    if (filter === "week") {
      return new Date(`${timecard.date}T12:00:00`) >= new Date(`${todayKey(weekStart)}T00:00:00`);
    }
    return true;
  });

  const totals = payrollCards.reduce((summary, timecard) => {
    const current = summary.get(timecard.employeeCode) || {
      employeeName: timecard.employeeName,
      employeeCode: timecard.employeeCode,
      assignedPropertyId: timecard.assignedPropertyId,
      hours: 0,
      shifts: 0,
    };
    current.hours += timecardHours(timecard);
    current.shifts += 1;
    summary.set(timecard.employeeCode, current);
    return summary;
  }, new Map());

  $("#payrollList").innerHTML = [...totals.values()]
    .sort((a, b) => a.employeeName.localeCompare(b.employeeName))
    .map(
      (row) => `
        <article class="employee-row">
          <div>
            <div class="row-top">
              <div>
                <strong>${row.employeeName}</strong>
                <span>${row.employeeCode} • ${propertyName(row.assignedPropertyId)} • ${row.shifts} shift${row.shifts === 1 ? "" : "s"}</span>
              </div>
              <span class="status Complete">${formatDuration(row.hours)} hrs</span>
            </div>
          </div>
        </article>
      `,
    )
    .join("");

  const activeCards = timecards.filter((timecard) => !timecard.clockOut);
  $("#gpsList").innerHTML = activeCards
    .map((timecard) => {
      const geofence = timecard.lastGeofence || timecard.geofence;
      const location = timecard.lastLocation || geofence?.location;
      return `
        <article class="employee-row">
          <div>
            <div class="row-top">
              <div>
                <strong>${timecard.employeeName}</strong>
                <span>${propertyName(timecard.assignedPropertyId)} • Clocked in ${new Date(timecard.clockIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <span class="status ${geofence?.allowed ? "Active" : "Attention"}">${geofence?.allowed ? "Inside" : "Outside"}</span>
            </div>
            <p class="meta">${geofence ? `${geofence.distanceMeters}m from site • Radius ${geofence.radiusMeters}m` : "Waiting for GPS update."}</p>
            <p class="meta">${location ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)} • Accuracy ${Math.round(location.accuracy || 0)}m • ${formatDateTime(new Date(location.capturedAt))}` : "No live location yet."}</p>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderScheduleRows(target, items, emptyMessage = "No scheduled checks yet.") {
  target.innerHTML = items
    .map((check) => {
      const property = properties.find((item) => item.id === check.propertyId);
      return `
        <article class="schedule-row">
          <div class="schedule-time">
            ${displayTime(check.time)}
            <span>${displayDateKey(check.date || todayKey())}</span>
          </div>
          <div>
            <div class="row-top">
              <div>
                <strong>${property?.name || "Unknown property"}</strong>
                <span>${check.officer} • ${property?.address || ""}</span>
              </div>
              <span class="status ${check.status}">${check.status}</span>
            </div>
            <p class="meta">${check.instructions || "Standard property check."}${check.completedAt ? ` • Completed ${check.completedAt}` : ""}</p>
          </div>
          ${
            check.status === "Pending"
              ? `<div class="schedule-actions">
                  <button class="secondary-btn" data-complete-check="${check.id}">
                    <i data-lucide="check-circle-2" aria-hidden="true"></i>
                    Complete
                  </button>
                  <button class="ghost-btn" data-missed-check="${check.id}">
                    <i data-lucide="clock-alert" aria-hidden="true"></i>
                    Missed
                  </button>
                </div>`
              : `<p class="meta">${check.status === "Complete" ? "Recorded" : "Requires supervisor review"}</p>`
          }
        </article>
      `;
    })
    .join("");

  if (!items.length) {
    target.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
  }
}

function renderSchedules() {
  const filter = $("#scheduleFilter").value;
  const visible = sortedSchedules().filter((check) => filter === "all" || check.status === filter);
  const upcoming = sortedSchedules()
    .filter((check) => check.status === "Pending")
    .slice(0, 4);
  renderScheduleRows($("#scheduleList"), visible);
  renderScheduleRows($("#upcomingChecks"), upcoming, "No pending hourly checks.");
}

function renderScheduleTemplates() {
  if (!canViewAllSites()) {
    return;
  }

  $("#scheduleTemplateList").innerHTML = scheduleTemplates
    .map(
      (template) => `
        <article class="schedule-row">
          <div class="schedule-time">
            ${displayTime(template.start)}
            <span>${displayTime(template.end)}</span>
          </div>
          <div>
            <div class="row-top">
              <div>
                <strong>${propertyName(template.propertyId)}</strong>
                <span>${template.officerName} • ${template.daysLabel} • Every ${template.intervalMinutes} min</span>
              </div>
              <span class="status Active">Auto</span>
            </div>
            <p class="meta">${template.instructions || "Standard property check."} • Last generated ${template.createdAt}</p>
          </div>
          <div class="schedule-actions">
            <button class="ghost-btn compact" data-remove-template="${template.id}">
              <i data-lucide="trash-2" aria-hidden="true"></i>
              Remove
            </button>
          </div>
        </article>
      `,
    )
    .join("");
}

function dayMatchesTemplate(date, daysMode) {
  const day = date.getDay();
  if (daysMode === "weekdays") {
    return day >= 1 && day <= 5;
  }
  if (daysMode === "weekends") {
    return day === 0 || day === 6;
  }
  return true;
}

function checksFromTemplate(template) {
  const checks = [];
  const startMinutes = minutesFromTime(template.start);
  const endMinutes = minutesFromTime(template.end);
  for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    if (!dayMatchesTemplate(date, template.daysMode)) {
      continue;
    }
    const dateKey = todayKey(date);
    for (let minute = startMinutes; minute <= endMinutes; minute += template.intervalMinutes) {
      const time = timeFromMinutes(minute);
      const alreadyScheduled = schedules.some(
        (check) =>
          check.propertyId === template.propertyId &&
          check.officerCode === template.officerCode &&
          (check.date || todayKey()) === dateKey &&
          check.time === time,
      );
      if (!alreadyScheduled) {
        checks.push({
          id: crypto.randomUUID(),
          templateId: template.id,
          propertyId: template.propertyId,
          officer: template.officerName,
          officerCode: template.officerCode,
          date: dateKey,
          time,
          status: "Pending",
          instructions: template.instructions,
          completedAt: "",
          createdAt: formatDateTime(),
        });
      }
    }
  }
  return checks;
}

function renderReports() {
  const scopedReports = visibleReports();
  const reportMarkup = scopedReports
    .map((report) => {
      const property = properties.find((item) => item.id === report.propertyId);
      return `
        <article class="incident-row">
          <div class="row-top">
            <div>
              <strong>${report.summary}</strong>
              <span>${property?.name || "Unknown property"} • ${report.createdAt}</span>
            </div>
            <span class="status ${report.severity}">${report.severity}</span>
          </div>
          <p>${report.details}</p>
          ${
            report.photos?.length
              ? `<div class="photo-strip">${report.photos
                  .map((photo) => `<img src="${photo.dataUrl}" alt="Incident photo" />`)
                  .join("")}</div>`
              : ""
          }
          <p class="meta">${report.type} • Notified: ${report.contactNotified}${report.followUp ? " • Follow-up required" : ""}${report.photosLogged || report.photos?.length ? " • Photos logged" : ""}${report.geofence ? ` • Location ${report.geofence.distanceMeters}m from site` : ""}</p>
        </article>
      `;
    })
    .join("");

  $("#reportList").innerHTML = reportMarkup;
  $("#recentIncidents").innerHTML = scopedReports.slice(0, 3).map((report) => {
    const property = properties.find((item) => item.id === report.propertyId);
    return `
      <article class="incident-row">
        <div class="row-top">
          <div>
            <strong>${report.summary}</strong>
            <span>${property?.name || "Unknown property"} • ${report.createdAt}</span>
          </div>
          <span class="status ${report.severity}">${report.severity}</span>
        </div>
      </article>
    `;
  }).join("");
}

function renderVisitorOptions() {
  const selectedProperty = $("#visitorProperty").value;
  $("#visitorProperty").innerHTML = visibleProperties()
    .map((property) => `<option value="${property.id}">${property.name}</option>`)
    .join("");
  if (selectedProperty && visibleProperties().some((property) => property.id === selectedProperty)) {
    $("#visitorProperty").value = selectedProperty;
  }
}

function renderVisitors() {
  const filter = $("#visitorFilter").value;
  const scopedVisitors = visibleVisitors()
    .filter((visitor) => {
      if (filter === "active") {
        return !visitor.checkedOutAt;
      }
      if (filter === "left") {
        return Boolean(visitor.checkedOutAt);
      }
      return true;
    })
    .sort((a, b) => new Date(b.checkedInIso) - new Date(a.checkedInIso));

  $("#visitorList").innerHTML = scopedVisitors
    .map(
      (visitor) => `
        <article class="visitor-row">
          <div class="row-top">
            <div>
              <strong>${visitor.name}</strong>
              <span>${propertyName(visitor.propertyId)} • ${visitor.purpose}</span>
            </div>
            <span class="status ${visitor.checkedOutAt ? "Complete" : "Active"}">${visitor.checkedOutAt ? "Left" : "On site"}</span>
          </div>
          <p class="meta">Checked in ${visitor.checkedInAt}${visitor.checkedOutAt ? ` • Left ${visitor.checkedOutAt}` : ""}</p>
          <p class="meta">${visitor.company || "No company"}${visitor.host ? ` • Host: ${visitor.host}` : ""}${visitor.badge ? ` • Badge/ID: ${visitor.badge}` : ""}</p>
          ${visitor.notes ? `<p>${visitor.notes}</p>` : ""}
          ${
            !visitor.checkedOutAt
              ? `<div class="employee-actions">
                  <button class="secondary-btn" data-checkout-visitor="${visitor.id}">
                    <i data-lucide="log-out" aria-hidden="true"></i>
                    Mark visitor left
                  </button>
                </div>`
              : ""
          }
        </article>
      `,
    )
    .join("");
}

function renderMailOptions() {
  const selectedAudience = $("#mailAudience").value || "all";
  const audienceOptions = canViewAllSites()
    ? [
        ["all", "All employees"],
        ["property", "One property"],
        ["role", "One role"],
        ["employee", "One employee"],
      ]
    : [["property", "Assigned property"]];
  $("#mailAudience").innerHTML = audienceOptions
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join("");
  $("#mailAudience").value = audienceOptions.some(([value]) => value === selectedAudience)
    ? selectedAudience
    : audienceOptions[0][0];

  const selectedProperty = $("#mailProperty").value;
  $("#mailProperty").innerHTML = visibleProperties()
    .map((property) => `<option value="${property.id}">${property.name}</option>`)
    .join("");
  if (selectedProperty && visibleProperties().some((property) => property.id === selectedProperty)) {
    $("#mailProperty").value = selectedProperty;
  }

  const selectedEmployee = $("#mailEmployee").value;
  $("#mailEmployee").innerHTML = employees
    .filter((employee) => employee.status === "Active")
    .map((employee) => `<option value="${employee.code}">${employee.name} (${employee.code})</option>`)
    .join("");
  if (selectedEmployee && employees.some((employee) => employee.code === selectedEmployee)) {
    $("#mailEmployee").value = selectedEmployee;
  }

  const audience = $("#mailAudience").value;
  $("#mailPropertyLabel").hidden = audience !== "property";
  $("#mailRoleLabel").hidden = audience !== "role";
  $("#mailEmployeeLabel").hidden = audience !== "employee";
}

function renderMail() {
  const employee = loggedInEmployee();
  const scopedMessages = visibleMessages().sort((a, b) => new Date(b.createdIso) - new Date(a.createdIso));
  $("#mailList").innerHTML = scopedMessages
    .map((message) => {
      const readBy = message.readBy || [];
      const isRead = readBy.includes(employee?.code);
      return `
        <article class="mail-row">
          <div class="row-top">
            <div>
              <strong>${message.subject}</strong>
              <span>${message.senderName} • ${message.createdAt} • ${message.targetLabel}</span>
            </div>
            <span class="status ${message.priority}">${message.priority}</span>
          </div>
          <p>${message.body}</p>
          <div class="employee-actions">
            <span class="meta">${isRead ? "Read" : "Unread"}</span>
            ${
              isRead
                ? ""
                : `<button class="secondary-btn" data-read-message="${message.id}">
                    <i data-lucide="check" aria-hidden="true"></i>
                    Mark read
                  </button>`
            }
          </div>
        </article>
      `;
    })
    .join("");
}

function renderPolicyOptions() {
  $("#policyForm").hidden = !canViewAllSites();
  const selectedProperty = $("#policyProperty").value;
  $("#policyProperty").innerHTML = [
    `<option value="all">All properties</option>`,
    ...properties.map((property) => `<option value="${property.id}">${property.name}</option>`),
  ].join("");
  if (selectedProperty && (selectedProperty === "all" || properties.some((property) => property.id === selectedProperty))) {
    $("#policyProperty").value = selectedProperty;
  }
}

function renderPolicies() {
  const filter = $("#policyFilter").value;
  const scopedPolicies = visiblePolicies()
    .filter((policy) => filter === "all" || policy.category === filter)
    .sort((a, b) => new Date(b.createdIso) - new Date(a.createdIso));

  $("#policyList").innerHTML = scopedPolicies
    .map(
      (policy) => `
        <article class="policy-row">
          <div class="row-top">
            <div>
              <strong>${policy.title}</strong>
              <span>${policy.category} • ${propertyName(policy.propertyId)} • ${policy.createdAt}</span>
            </div>
            <span class="status ${policy.priority}">${policy.priority}</span>
          </div>
          <p>${policy.body}</p>
          ${
            canViewAllSites()
              ? `<div class="employee-actions">
                  <button class="ghost-btn compact" data-remove-policy="${policy.id}">
                    <i data-lucide="trash-2" aria-hidden="true"></i>
                    Remove
                  </button>
                </div>`
              : ""
          }
        </article>
      `,
    )
    .join("");
}

function setPropertyStatus(id, nextStatus, geofence) {
  if (!visibleProperties().some((property) => property.id === id)) {
    return;
  }
  properties = properties.map((property) =>
    property.id === id
      ? {
          ...property,
          status: nextStatus,
          lastCheck: nextStatus === "Checked" ? formatTime() : property.lastCheck,
          lastGeofence: geofence,
        }
      : property,
  );
  save(STORAGE_KEYS.properties, properties);
  renderAll();
}

function updateScheduleStatus(id, status) {
  if (!visibleSchedules().some((check) => check.id === id)) {
    return;
  }
  schedules = schedules.map((check) =>
    check.id === id
      ? {
          ...check,
          status,
          completedAt: status === "Complete" ? formatTime() : check.completedAt,
        }
      : check,
  );
  save(STORAGE_KEYS.schedules, schedules);
  renderAll();
}

function normalizeEmployeeCode(value) {
  return value.trim().toUpperCase();
}

function upsertEmployeeStatus(id, status) {
  employees = employees.map((employee) =>
    employee.id === id
      ? {
          ...employee,
          status,
          terminatedAt: status === "Terminated" ? formatDate() : "",
        }
      : employee,
  );
  save(STORAGE_KEYS.employees, employees);
  renderAll();
}

$("#loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const employeeId = $("#employeeId").value.trim().toUpperCase();
  const password = $("#password").value;
  const employee = employees.find((item) => item.code === employeeId);

  if (password !== "demo") {
    $("#loginError").textContent = "Invalid demo password.";
    return;
  }

  if (!employee) {
    $("#loginError").textContent = "Employee ID is not on the roster.";
    return;
  }

  if (employee.status !== "Active") {
    $("#loginError").textContent = "This employee account is not active.";
    return;
  }

  $("#loginError").textContent = "";
  activateApp({
    id: employee.code,
    name: employee.name,
    role: employee.role,
    assignedPropertyId: employee.assignedPropertyId,
    assignedPropertyIds: assignedPropertyIds(employee),
  });
});

$("#logoutBtn").addEventListener("click", activateLogin);

$$(".nav-tab").forEach((button) => {
  button.addEventListener("click", () => setTab(button.dataset.tab));
});

$$("[data-open-tab]").forEach((button) => {
  button.addEventListener("click", () => setTab(button.dataset.openTab));
});

$("#propertySearch").addEventListener("input", renderPropertyCards);
$("#propertyFilter").addEventListener("change", renderPropertyCards);
$("#refreshBtn").addEventListener("click", renderAll);
$("#scheduleProperty").addEventListener("change", renderScheduleOfficerOptions);
$("#autoScheduleProperty").addEventListener("change", renderAutoScheduleOptions);
$("#scheduleFilter").addEventListener("change", renderSchedules);
$("#employeeFilter").addEventListener("change", renderEmployees);
$("#payrollFilter").addEventListener("change", renderPayrollAndGps);
$("#refreshGpsBtn").addEventListener("click", renderPayrollAndGps);
$("#visitorFilter").addEventListener("change", renderVisitors);
$("#mailAudience").addEventListener("change", renderMailOptions);
$("#policyFilter").addEventListener("change", renderPolicies);

$("#useCurrentLocationBtn").addEventListener("click", async () => {
  const button = $("#useCurrentLocationBtn");
  button.disabled = true;
  $("#propertyError").textContent = "Getting device location...";
  try {
    const location = await getCurrentLocation();
    $("#propertyLatitude").value = location.latitude.toFixed(6);
    $("#propertyLongitude").value = location.longitude.toFixed(6);
    $("#propertyError").textContent = "";
  } catch (error) {
    $("#propertyError").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

$("#propertyCards").addEventListener("click", async (event) => {
  const checkButton = event.target.closest("[data-check]");
  const attentionButton = event.target.closest("[data-attention]");
  const button = checkButton || attentionButton;
  if (!button) {
    return;
  }

  const propertyId = checkButton?.dataset.check || attentionButton?.dataset.attention;
  const status = checkButton ? "Checked" : "Attention";
  button.disabled = true;
  try {
    const geofence = await verifyGeofence(propertyId);
    if (!geofence.allowed) {
      showActionMessage(`You are ${geofence.distanceMeters}m from ${geofence.propertyName}. Must be within ${geofence.radiusMeters}m.`);
      return;
    }
    setPropertyStatus(propertyId, status, geofence);
    showActionMessage("");
  } catch (error) {
    showActionMessage(error.message);
  } finally {
    button.disabled = false;
  }
});

$("#propertyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canViewAllSites()) {
    return;
  }

  const id = $("#propertyId").value || `p-${crypto.randomUUID()}`;
  const latitude = Number($("#propertyLatitude").value);
  const longitude = Number($("#propertyLongitude").value);
  const geofenceRadiusMeters = Number($("#propertyRadius").value);

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    $("#propertyError").textContent = "Latitude must be between -90 and 90.";
    return;
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    $("#propertyError").textContent = "Longitude must be between -180 and 180.";
    return;
  }
  if (!Number.isFinite(geofenceRadiusMeters) || geofenceRadiusMeters < 50) {
    $("#propertyError").textContent = "Geofence radius must be at least 50 meters.";
    return;
  }

  const existing = properties.find((property) => property.id === id);
  const nextProperty = {
    id,
    name: $("#propertyName").value.trim(),
    address: $("#propertyAddress").value.trim(),
    zone: $("#propertyZone").value.trim(),
    contact: $("#propertyContact").value.trim(),
    latitude,
    longitude,
    geofenceRadiusMeters,
    status: $("#propertyStatus").value,
    lastCheck: existing?.lastCheck || "Not checked today",
    notes: $("#propertyNotes").value.trim(),
  };

  properties = existing
    ? properties.map((property) => (property.id === id ? nextProperty : property))
    : [nextProperty, ...properties];
  save(STORAGE_KEYS.properties, properties);
  resetPropertyForm();
  renderAll();
});

$("#managedPropertyList").addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit-property]");
  const removeButton = event.target.closest("[data-remove-property]");

  if (editButton) {
    const property = properties.find((item) => item.id === editButton.dataset.editProperty);
    if (!property) {
      return;
    }
    $("#propertyId").value = property.id;
    $("#propertyName").value = property.name;
    $("#propertyAddress").value = property.address;
    $("#propertyZone").value = property.zone;
    $("#propertyContact").value = property.contact;
    $("#propertyLatitude").value = property.latitude;
    $("#propertyLongitude").value = property.longitude;
    $("#propertyRadius").value = property.geofenceRadiusMeters;
    $("#propertyStatus").value = property.status;
    $("#propertyNotes").value = property.notes;
    $("#propertyFormMode").textContent = "Editing site";
    $("#cancelPropertyEditBtn").hidden = false;
    $("#propertyError").textContent = "";
  }

  if (removeButton) {
    const propertyId = removeButton.dataset.removeProperty;
    if (propertyInUse(propertyId)) {
      $("#propertyError").textContent = "This property is assigned or has reports/schedules. Reassign or clear those records before removing it.";
      return;
    }
    properties = properties.filter((property) => property.id !== propertyId);
    save(STORAGE_KEYS.properties, properties);
    resetPropertyForm();
    renderAll();
  }
});

$("#cancelPropertyEditBtn").addEventListener("click", resetPropertyForm);

$("#scheduleForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const propertyId = $("#scheduleProperty").value;
  const selectedEmployee = employees.find((employee) => employee.code === $("#scheduleOfficer").value);
  const officer = selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.code})` : "";
  const start = $("#scheduleStart").value;
  const end = $("#scheduleEnd").value;
  const instructions = $("#scheduleInstructions").value.trim();
  const startMinutes = minutesFromTime(start);
  const endMinutes = minutesFromTime(end);

  if (!officer) {
    $("#scheduleError").textContent = "Add an active employee before scheduling checks.";
    return;
  }

  if (endMinutes <= startMinutes) {
    $("#scheduleError").textContent = "End time must be later than start time.";
    return;
  }

  $("#scheduleError").textContent = "";
  const newChecks = [];
  for (let minute = startMinutes; minute <= endMinutes; minute += 60) {
    const time = timeFromMinutes(minute);
    const alreadyScheduled = schedules.some(
      (check) => check.propertyId === propertyId && check.officer === officer && check.time === time,
    );
    if (alreadyScheduled) {
      continue;
    }

    newChecks.push({
      id: crypto.randomUUID(),
      propertyId,
      officer,
      officerCode: selectedEmployee.code,
      time,
      status: "Pending",
      instructions,
      completedAt: "",
      createdAt: formatDateTime(),
    });
  }

  if (!newChecks.length) {
    $("#scheduleError").textContent = "Those hourly checks are already scheduled.";
    return;
  }

  schedules = [...schedules, ...newChecks];
  save(STORAGE_KEYS.schedules, schedules);
  $("#scheduleInstructions").value = "";
  renderAll();
});

$("#autoScheduleForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canViewAllSites()) {
    return;
  }

  const propertyId = $("#autoScheduleProperty").value;
  const selectedEmployee = employees.find((employee) => employee.code === $("#autoScheduleOfficer").value);
  const start = $("#autoScheduleStart").value;
  const end = $("#autoScheduleEnd").value;
  const startMinutes = minutesFromTime(start);
  const endMinutes = minutesFromTime(end);

  if (!selectedEmployee) {
    $("#autoScheduleError").textContent = "Choose an active officer for this template.";
    return;
  }
  if (endMinutes <= startMinutes) {
    $("#autoScheduleError").textContent = "End time must be later than start time.";
    return;
  }

  const daysMode = $("#autoScheduleDays").value;
  const template = {
    id: crypto.randomUUID(),
    propertyId,
    officerCode: selectedEmployee.code,
    officerName: `${selectedEmployee.name} (${selectedEmployee.code})`,
    daysMode,
    daysLabel: $("#autoScheduleDays").selectedOptions[0].textContent,
    intervalMinutes: Number($("#autoScheduleInterval").value),
    start,
    end,
    instructions: $("#autoScheduleInstructions").value.trim(),
    createdAt: formatDateTime(),
  };
  const newChecks = checksFromTemplate(template);

  if (!newChecks.length) {
    $("#autoScheduleError").textContent = "No new checks were created because that schedule already exists.";
    return;
  }

  scheduleTemplates = [template, ...scheduleTemplates];
  schedules = [...schedules, ...newChecks];
  save(STORAGE_KEYS.scheduleTemplates, scheduleTemplates);
  save(STORAGE_KEYS.schedules, schedules);
  $("#autoScheduleError").textContent = "";
  $("#autoScheduleInstructions").value = "";
  renderAll();
});

$("#scheduleTemplateList").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-template]");
  if (!removeButton || !canViewAllSites()) {
    return;
  }
  scheduleTemplates = scheduleTemplates.filter((template) => template.id !== removeButton.dataset.removeTemplate);
  save(STORAGE_KEYS.scheduleTemplates, scheduleTemplates);
  renderAll();
});

$("#scheduleList").addEventListener("click", (event) => {
  const completeButton = event.target.closest("[data-complete-check]");
  const missedButton = event.target.closest("[data-missed-check]");
  if (completeButton) {
    updateScheduleStatus(completeButton.dataset.completeCheck, "Complete");
  }
  if (missedButton) {
    updateScheduleStatus(missedButton.dataset.missedCheck, "Missed");
  }
});

$("#upcomingChecks").addEventListener("click", (event) => {
  const completeButton = event.target.closest("[data-complete-check]");
  const missedButton = event.target.closest("[data-missed-check]");
  if (completeButton) {
    updateScheduleStatus(completeButton.dataset.completeCheck, "Complete");
  }
  if (missedButton) {
    updateScheduleStatus(missedButton.dataset.missedCheck, "Missed");
  }
});

$("#clearScheduleBtn").addEventListener("click", () => {
  schedules = [];
  save(STORAGE_KEYS.schedules, schedules);
  renderAll();
});

$("#employeeForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const profileId = $("#employeeProfileId").value;
  const code = normalizeEmployeeCode($("#employeeCode").value);
  const name = $("#employeeFullName").value.trim();
  let assignedIds = selectedValues("#employeeAssignedProperty");

  if (assignedIds.includes("all")) {
    assignedIds = ["all"];
  }
  if (!assignedIds.length) {
    $("#employeeError").textContent = "Select at least one assigned property.";
    return;
  }

  if (employees.some((employee) => employee.code === code && employee.id !== profileId)) {
    $("#employeeError").textContent = "That employee ID already exists.";
    return;
  }

  $("#employeeError").textContent = "";
  let editedCurrentUser = false;
  if (profileId) {
    const existingEmployee = employees.find((employee) => employee.id === profileId);
    if (!existingEmployee) {
      $("#employeeError").textContent = "Employee profile could not be found.";
      return;
    }

    const oldCode = existingEmployee.code;
    const oldName = existingEmployee.name;
    editedCurrentUser = currentUser?.id === oldCode;
    employees = employees.map((employee) =>
      employee.id === profileId
        ? {
            ...employee,
            code,
            name,
            role: $("#employeeRole").value,
            assignedPropertyId: assignedIds[0],
            assignedPropertyIds: assignedIds,
            phone: $("#employeePhone").value.trim(),
            notes: $("#employeeNotes").value.trim(),
          }
        : employee,
    );

    schedules = schedules.map((schedule) =>
      schedule.officerCode === oldCode
        ? {
            ...schedule,
            officerCode: code,
            officer: schedule.officer.replace(oldCode, code).replace(oldName, name),
          }
        : schedule,
    );
    timecards = timecards.map((timecard) =>
      timecard.employeeCode === oldCode
        ? {
            ...timecard,
            employeeCode: code,
            employeeName: name,
          }
        : timecard,
    );
    visitors = visitors.map((visitor) =>
      visitor.officerCode === oldCode
        ? {
            ...visitor,
            officerCode: code,
            officerName: name,
          }
        : visitor,
    );
    messages = messages.map((message) =>
      message.senderCode === oldCode
        ? {
            ...message,
            senderCode: code,
            senderName: name,
            target: message.audience === "employee" && message.target === oldCode ? code : message.target,
            targetLabel: message.audience === "employee" && message.target === oldCode ? `${name} (${code})` : message.targetLabel,
            readBy: (message.readBy || []).map((readerCode) => (readerCode === oldCode ? code : readerCode)),
          }
        : {
            ...message,
            target: message.audience === "employee" && message.target === oldCode ? code : message.target,
            targetLabel: message.audience === "employee" && message.target === oldCode ? `${name} (${code})` : message.targetLabel,
            readBy: (message.readBy || []).map((readerCode) => (readerCode === oldCode ? code : readerCode)),
          },
    );
    scheduleTemplates = scheduleTemplates.map((template) =>
      template.officerCode === oldCode
        ? {
            ...template,
            officerCode: code,
            officerName: `${name} (${code})`,
          }
        : template,
    );
  } else {
    employees = [
      {
        id: crypto.randomUUID(),
        code,
        name,
        role: $("#employeeRole").value,
        assignedPropertyId: assignedIds[0],
        assignedPropertyIds: assignedIds,
        phone: $("#employeePhone").value.trim(),
        status: "Active",
        notes: $("#employeeNotes").value.trim(),
        addedAt: formatDate(),
        terminatedAt: "",
      },
      ...employees,
    ];
  }

  save(STORAGE_KEYS.employees, employees);
  save(STORAGE_KEYS.schedules, schedules);
  save(STORAGE_KEYS.timecards, timecards);
  save(STORAGE_KEYS.visitors, visitors);
  save(STORAGE_KEYS.messages, messages);
  save(STORAGE_KEYS.scheduleTemplates, scheduleTemplates);
  if (editedCurrentUser) {
    const updatedCurrentEmployee = employees.find((employee) => employee.id === profileId);
    if (updatedCurrentEmployee) {
      currentUser = {
        id: updatedCurrentEmployee.code,
        name: updatedCurrentEmployee.name,
        role: updatedCurrentEmployee.role,
        assignedPropertyId: updatedCurrentEmployee.assignedPropertyId,
        assignedPropertyIds: assignedPropertyIds(updatedCurrentEmployee),
      };
      save(STORAGE_KEYS.user, currentUser);
      $("#employeeName").textContent = currentUser.name;
    }
  }
  resetEmployeeForm();
  renderAll();
});

$("#cancelEmployeeEditBtn").addEventListener("click", resetEmployeeForm);

$("#employeeList").addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit-employee]");
  const terminateButton = event.target.closest("[data-terminate-employee]");
  const reactivateButton = event.target.closest("[data-reactivate-employee]");
  const removeButton = event.target.closest("[data-remove-employee]");
  const updateAssignmentsButton = event.target.closest("[data-update-assignments]");

  if (editButton) {
    editEmployeeProfile(editButton.dataset.editEmployee);
  }
  if (terminateButton) {
    upsertEmployeeStatus(terminateButton.dataset.terminateEmployee, "Terminated");
  }
  if (reactivateButton) {
    upsertEmployeeStatus(reactivateButton.dataset.reactivateEmployee, "Active");
  }
  if (removeButton) {
    employees = employees.filter((employee) => employee.id !== removeButton.dataset.removeEmployee);
    save(STORAGE_KEYS.employees, employees);
    renderAll();
  }
  if (updateAssignmentsButton) {
    const employeeId = updateAssignmentsButton.dataset.updateAssignments;
    const select = $(`[data-assignment-select="${employeeId}"]`);
    let assignedIds = [...select.selectedOptions].map((option) => option.value);
    if (assignedIds.includes("all")) {
      assignedIds = ["all"];
    }
    if (!assignedIds.length) {
      $("#employeeError").textContent = "Select at least one property before saving assignments.";
      return;
    }
    employees = employees.map((employee) =>
      employee.id === employeeId
        ? {
            ...employee,
            assignedPropertyId: assignedIds[0],
            assignedPropertyIds: assignedIds,
          }
        : employee,
    );
    save(STORAGE_KEYS.employees, employees);
    $("#employeeError").textContent = "";
    renderAll();
  }
});

$("#visitorForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const propertyId = $("#visitorProperty").value;
  const submitButton = $("#visitorForm button[type='submit']");
  submitButton.disabled = true;
  let geofence;

  try {
    geofence = await verifyGeofence(propertyId);
    if (!geofence.allowed) {
      $("#visitorError").textContent = `You are ${geofence.distanceMeters}m from ${geofence.propertyName}. Visitor check-in requires being within ${geofence.radiusMeters}m.`;
      return;
    }
  } catch (error) {
    $("#visitorError").textContent = error.message;
    return;
  } finally {
    submitButton.disabled = false;
  }

  const now = new Date();
  visitors = [
    {
      id: crypto.randomUUID(),
      propertyId,
      name: $("#visitorName").value.trim(),
      company: $("#visitorCompany").value.trim(),
      host: $("#visitorHost").value.trim(),
      purpose: $("#visitorPurpose").value.trim(),
      badge: $("#visitorBadge").value.trim(),
      notes: $("#visitorNotes").value.trim(),
      officerCode: currentUser.id,
      officerName: currentUser.name,
      geofence,
      checkedInIso: now.toISOString(),
      checkedInAt: formatDateTime(now),
      checkedOutIso: "",
      checkedOutAt: "",
    },
    ...visitors,
  ];
  save(STORAGE_KEYS.visitors, visitors);
  $("#visitorError").textContent = "";
  event.target.reset();
  renderAll();
});

$("#visitorList").addEventListener("click", (event) => {
  const checkoutButton = event.target.closest("[data-checkout-visitor]");
  if (!checkoutButton) {
    return;
  }

  const now = new Date();
  visitors = visitors.map((visitor) =>
    visitor.id === checkoutButton.dataset.checkoutVisitor
      ? {
          ...visitor,
          checkedOutIso: now.toISOString(),
          checkedOutAt: formatDateTime(now),
        }
      : visitor,
  );
  save(STORAGE_KEYS.visitors, visitors);
  renderAll();
});

$("#mailForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const employee = loggedInEmployee();
  let audience = $("#mailAudience").value;
  let target = "all";
  let targetLabel = "All employees";

  if (!canViewAllSites()) {
    audience = "property";
  }

  if (audience === "property") {
    target = $("#mailProperty").value || primaryAssignedPropertyId(employee);
    targetLabel = propertyName(target);
  } else if (audience === "role") {
    target = $("#mailRole").value;
    targetLabel = target;
  } else if (audience === "employee") {
    target = $("#mailEmployee").value;
    const recipient = employees.find((item) => item.code === target);
    targetLabel = recipient ? `${recipient.name} (${recipient.code})` : target;
  }

  if (!target) {
    $("#mailError").textContent = "Choose a recipient.";
    return;
  }

  const now = new Date();
  messages = [
    {
      id: crypto.randomUUID(),
      audience,
      target,
      targetLabel,
      priority: $("#mailPriority").value,
      subject: $("#mailSubject").value.trim(),
      body: $("#mailBody").value.trim(),
      senderCode: employee.code,
      senderName: employee.name,
      readBy: [employee.code],
      createdIso: now.toISOString(),
      createdAt: formatDateTime(now),
    },
    ...messages,
  ];
  save(STORAGE_KEYS.messages, messages);
  $("#mailError").textContent = "";
  event.target.reset();
  renderAll();
});

$("#mailList").addEventListener("click", (event) => {
  const readButton = event.target.closest("[data-read-message]");
  const employee = loggedInEmployee();
  if (!readButton || !employee) {
    return;
  }

  messages = messages.map((message) =>
    message.id === readButton.dataset.readMessage
      ? {
          ...message,
          readBy: [...new Set([...(message.readBy || []), employee.code])],
        }
      : message,
  );
  save(STORAGE_KEYS.messages, messages);
  renderAll();
});

$("#policyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canViewAllSites()) {
    $("#policyError").textContent = "Only supervisors and managers can add policies.";
    return;
  }

  const now = new Date();
  policies = [
    {
      id: crypto.randomUUID(),
      title: $("#policyTitle").value.trim(),
      category: $("#policyCategory").value,
      propertyId: $("#policyProperty").value,
      priority: $("#policyPriority").value,
      body: $("#policyBody").value.trim(),
      createdBy: currentUser.name,
      createdIso: now.toISOString(),
      createdAt: formatDateTime(now),
    },
    ...policies,
  ];
  save(STORAGE_KEYS.policies, policies);
  $("#policyError").textContent = "";
  event.target.reset();
  $("#policyProperty").value = "all";
  renderAll();
});

$("#policyList").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-policy]");
  if (!removeButton || !canViewAllSites()) {
    return;
  }

  policies = policies.filter((policy) => policy.id !== removeButton.dataset.removePolicy);
  save(STORAGE_KEYS.policies, policies);
  renderAll();
});

$("#incidentPhotos").addEventListener("change", async () => {
  try {
    const photos = await filesToPhotos($("#incidentPhotos").files);
    $("#photoPreview").innerHTML = photos
      .map((photo) => `<img src="${photo.dataUrl}" alt="Selected incident photo" />`)
      .join("");
  } catch (error) {
    $("#photoPreview").innerHTML = "";
    showActionMessage(error.message);
  }
});

$("#clockInBtn").addEventListener("click", async () => {
  const employee = loggedInEmployee();
  if (!employee) {
    return;
  }
  if (currentTimecard()) {
    $("#clockMessage").textContent = "You are already clocked in.";
    return;
  }

  $("#clockInBtn").disabled = true;
  let geofence;
  const propertyId = $("#clockProperty").value || primaryAssignedPropertyId(employee);
  if (!propertyId || !employeeCanAccessProperty(employee, propertyId)) {
    $("#clockMessage").textContent = "Choose one of your assigned sites before clocking in.";
    renderAll();
    return;
  }
  try {
    geofence = await verifyGeofence(propertyId);
    if (!geofence.allowed) {
      $("#clockMessage").textContent = `You are ${geofence.distanceMeters}m from ${geofence.propertyName}. Clock-in requires being within ${geofence.radiusMeters}m.`;
      renderAll();
      return;
    }
  } catch (error) {
    $("#clockMessage").textContent = error.message;
    renderAll();
    return;
  }

  timecards = [
    ...timecards,
    {
      id: crypto.randomUUID(),
      employeeCode: employee.code,
      employeeName: employee.name,
      assignedPropertyId: propertyId,
      geofence,
      lastGeofence: geofence,
      lastLocation: geofence.location,
      locations: [
        {
          ...geofence.location,
          distanceMeters: geofence.distanceMeters,
          insideGeofence: geofence.allowed,
        },
      ],
      date: todayKey(),
      clockIn: new Date().toISOString(),
      clockOut: "",
      hours: 0,
    },
  ];
  save(STORAGE_KEYS.timecards, timecards);
  $("#clockMessage").textContent = "";
  renderAll();
  startLiveTracking();
});

$("#clockOutBtn").addEventListener("click", () => {
  const activeCard = currentTimecard();
  if (!activeCard) {
    $("#clockMessage").textContent = "You are not clocked in.";
    return;
  }

  const clockOut = new Date().toISOString();
  timecards = timecards.map((timecard) =>
    timecard.id === activeCard.id
      ? {
          ...timecard,
          clockOut,
          hours: hoursBetween(timecard.clockIn, clockOut),
        }
      : timecard,
  );
  save(STORAGE_KEYS.timecards, timecards);
  stopLiveTracking();
  $("#clockMessage").textContent = "";
  renderAll();
});

$("#incidentForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const propertyId = $("#reportProperty").value;
  const submitButton = $("#incidentForm button[type='submit']");
  submitButton.disabled = true;
  let geofence;
  let photos = [];

  try {
    geofence = await verifyGeofence(propertyId);
    if (!geofence.allowed) {
      showActionMessage(`You are ${geofence.distanceMeters}m from ${geofence.propertyName}. Incident reports require being within ${geofence.radiusMeters}m.`);
      return;
    }
    photos = await filesToPhotos($("#incidentPhotos").files);
  } catch (error) {
    showActionMessage(error.message);
    return;
  } finally {
    submitButton.disabled = false;
  }

  const report = {
    id: crypto.randomUUID(),
    propertyId,
    type: $("#incidentType").value,
    severity: $("#severity").value,
    contactNotified: $("#contactNotified").value,
    summary: $("#summary").value.trim(),
    details: $("#details").value.trim(),
    followUp: $("#followUp").checked,
    photosLogged: $("#photosLogged").checked || photos.length > 0,
    photos,
    geofence,
    createdAt: formatDateTime(),
  };

  reports = [report, ...reports];
  save(STORAGE_KEYS.reports, reports);
  event.target.reset();
  $("#photoPreview").innerHTML = "";
  $("#severity").value = "Low";
  $("#contactNotified").value = "Property manager";
  showActionMessage("");
  renderAll();
});

$("#clearReportsBtn").addEventListener("click", () => {
  reports = [];
  save(STORAGE_KEYS.reports, reports);
  renderAll();
});

if (currentUser && employees.some((employee) => employee.code === currentUser.id && employee.status === "Active")) {
  activateApp(currentUser);
} else {
  activateLogin();
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }
  resetPropertyForm();
  if (currentTimecard()) {
    startLiveTracking();
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/service-worker.js").catch(() => {});
  }
  hydrateBackendState();
});
