const STORAGE_KEY = "ucdc-summer-2026-state";
const SETTINGS_KEY = "ucdc-summer-2026-firebase";
const DB_PATH = "ucdc-2026";
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAgV3XObjR_KfXF_wZ8G42VgfRF5apeuN0",
  authDomain: "ucdc-app-manager-10.firebaseapp.com",
  databaseURL: "https://ucdc-app-manager-10-default-rtdb.firebaseio.com",
  projectId: "ucdc-app-manager-10",
  appId: "1:405217856993:web:0fb6a174dda1a6dab1d6a0"
};

const summerPracticeDates = [
  "2026-06-30",
  "2026-07-02",
  "2026-07-03",
  "2026-07-06",
  "2026-07-07",
  "2026-07-09",
  "2026-07-10",
  "2026-07-13",
  "2026-07-14",
  "2026-07-16",
  "2026-07-20",
  "2026-07-21",
  "2026-07-23",
  "2026-07-24",
  "2026-07-27",
  "2026-07-28",
  "2026-07-30",
  "2026-07-31",
  "2026-08-03",
  "2026-08-04",
  "2026-08-06",
  "2026-08-07",
  "2026-08-11",
  "2026-08-13",
  "2026-08-14",
  "2026-08-18",
  "2026-08-20",
  "2026-08-24",
  "2026-08-25"
];

const seedEvents = [
  event("2026-06-30", "여름 방학 연습 시작", "practice", "10:30~17:30 정규 연습"),
  event("2026-07-16", "발표회 1차 오디션", "audition", "목적: 진도 확인"),
  event("2026-07-17", "여름 방학 MT", "event", "07/17~07/19, 밀양유원지펜션"),
  event("2026-07-18", "여름 방학 MT", "event", "밀양유원지펜션"),
  event("2026-07-19", "여름 방학 MT", "event", "밀양유원지펜션"),
  event("2026-08-07", "발표회 2차 오디션", "audition", "진도 확인, 의상 피드백, 무대 완성도"),
  event("2026-08-10", "UCDC JAM Battle", "event", "UCDC JAM Battle"),
  event("2026-08-21", "UCDC 특훈", "event", "UCDC 특훈"),
  event("2026-08-26", "발표회 총 리허설", "rehearsal", "총 리허설"),
  event("2026-08-27", "발표회 3차 오디션", "audition", "진도 확인, 의상 피드백, 무대 완성도, 무대 순서"),
  event("2026-08-28", "대학극장 리허설", "rehearsal", "오전 동선·조명 체크, 오후 전체 돌려보기"),
  event("2026-09-02", "발표회 1차 돌려보기", "audition", "정규 및 돌려보기"),
  event("2026-09-04", "2학기 개강총회 예정", "event", "개강총회 예정"),
  event("2026-09-07", "발표회 2차 돌려보기", "audition", "정규 및 돌려보기"),
  event("2026-09-08", "발표회 3차 돌려보기", "audition", "정규 및 돌려보기"),
  event("2026-09-09", "발표회 4차 돌려보기", "audition", "정규 및 돌려보기"),
  event("2026-09-11", "제34회 발표회", "show", "장소: 부경대학교 대학극장")
];

for (const date of summerPracticeDates) {
  if (!seedEvents.some((item) => item.date === date && item.type === "practice")) {
    seedEvents.push(event(date, "여름 방학 정규 연습", "practice", "10:30~17:30"));
  }
}

const state = {
  selectedMonth: "2026-07",
  selectedDate: "2026-07-16",
  events: seedEvents.sort((a, b) => a.date.localeCompare(b.date)),
  members: [],
  attendance: {}
};

let firebaseApi = null;
let dbRef = null;
let authApi = null;
let authInstance = null;
let currentUser = null;
let isAdmin = false;
let remoteReady = false;
let isApplyingRemote = false;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function event(date, title, type, note) {
  return { id: `${date}-${title}`, date, title, type, note };
}

function loadLocalState() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  Object.assign(state, saved);
  state.events = mergeEvents(seedEvents, state.events || []);
}

function mergeEvents(base, custom) {
  const map = new Map();
  for (const item of base) map.set(item.id, item);
  for (const item of custom) map.set(item.id, item);
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function saveState() {
  if (isApplyingRemote) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (remoteReady && firebaseApi && dbRef && canEdit()) {
    firebaseApi.update(dbRef, {
      events: state.events,
      members: state.members,
      attendance: state.attendance
    });
  }
}

function canEdit() {
  return remoteReady && isAdmin;
}

function requireEditPermission() {
  if (canEdit()) return true;
  alert("출석장/임원진 계정만 수정할 수 있습니다.");
  return false;
}

function init() {
  loadLocalState();
  setupTabs();
  setupMonthSelect();
  setupAttendanceDateSelect();
  setupMembers();
  setupAuth();
  renderAll();
  connectFirebase(getFirebaseConfig());
}

function setupTabs() {
  $$(".tab").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".tab").forEach((item) => item.classList.remove("active"));
      $$(".view").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      $(`#${button.dataset.view}View`).classList.add("active");
    });
  });
}

function setupMonthSelect() {
  const select = $("#monthSelect");
  for (const value of ["2026-06", "2026-07", "2026-08", "2026-09"]) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = `${Number(value.slice(5))}월`;
    select.append(option);
  }
  select.addEventListener("change", () => {
    state.selectedMonth = select.value;
    renderCalendar();
  });
}

function setupAttendanceDateSelect() {
  $("#attendanceDate").addEventListener("change", (eventTarget) => {
    state.selectedDate = eventTarget.target.value;
    renderAttendance();
  });
  $("#markAllPresent").addEventListener("click", () => {
    if (!requireEditPermission()) return;
    for (const member of state.members) {
      setAttendance(member.id, state.selectedDate, { status: "present", minutes: 0 });
    }
    saveState();
    renderAttendance();
  });
  $("#clearDay").addEventListener("click", () => {
    if (!requireEditPermission()) return;
    delete state.attendance[state.selectedDate];
    saveState();
    renderAttendance();
  });
}

function setupMembers() {
  $("#memberForm").addEventListener("submit", (eventTarget) => {
    eventTarget.preventDefault();
    if (!requireEditPermission()) return;
    const name = $("#memberName").value.trim();
    const role = $("#memberRole").value;
    if (!name) return;
    state.members.push({ id: crypto.randomUUID(), name, role });
    $("#memberName").value = "";
    saveState();
    renderAll();
  });
}

function setupAuth() {
  $("#loginGoogle").addEventListener("click", async () => {
    if (!authApi || !authInstance) {
      alert("관리자 로그인을 사용할 수 없습니다. 온라인 저장 설정을 확인해 주세요.");
      return;
    }
    const provider = new authApi.GoogleAuthProvider();
    await authApi.signInWithPopup(authInstance, provider);
  });

  $("#logoutGoogle").addEventListener("click", async () => {
    if (authApi && authInstance) await authApi.signOut(authInstance);
  });
}

function renderAll() {
  renderCalendar();
  renderAttendanceDateSelect();
  renderAttendance();
  renderMembers();
  updatePermissionUI();
  updateAuthUI();
}

function renderCalendar() {
  const select = $("#monthSelect");
  select.value = state.selectedMonth;
  const calendar = $("#calendar");
  calendar.innerHTML = "";
  for (const weekday of ["일", "월", "화", "수", "목", "금", "토"]) {
    const cell = document.createElement("div");
    cell.className = "weekday";
    cell.textContent = weekday;
    calendar.append(cell);
  }

  const [year, month] = state.selectedMonth.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const last = new Date(year, month, 0);
  for (let i = 0; i < first.getDay(); i += 1) {
    const empty = document.createElement("div");
    empty.className = "day empty";
    calendar.append(empty);
  }

  for (let day = 1; day <= last.getDate(); day += 1) {
    const date = toDateId(year, month, day);
    const events = state.events.filter((item) => item.date === date);
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day";
    cell.innerHTML = `<span class="day-number">${day}</span>`;
    for (const item of events) {
      const chip = document.createElement("span");
      chip.className = `event-chip ${item.type}`;
      chip.textContent = item.title;
      cell.append(chip);
    }
    cell.addEventListener("click", () => {
      state.selectedDate = date;
      renderDayDetail(date);
      renderAttendanceDateSelect();
      renderAttendance();
    });
    calendar.append(cell);
  }
  renderDayDetail(state.selectedDate);
}

function renderDayDetail(date) {
  const box = $("#dayDetail");
  const events = state.events.filter((item) => item.date === date);
  const label = formatDate(date);
  if (!events.length) {
    box.innerHTML = `<h3>${label}</h3><p>등록된 일정이 없습니다.</p>`;
    return;
  }
  box.innerHTML = `<h3>${label}</h3><ul>${events
    .map((item) => `<li><strong>${item.title}</strong> - ${item.note}</li>`)
    .join("")}</ul>`;
}

function renderAttendanceDateSelect() {
  const select = $("#attendanceDate");
  const current = state.selectedDate;
  select.innerHTML = "";
  const dates = [...new Set(state.events.map((item) => item.date))].sort();
  for (const date of dates) {
    const option = document.createElement("option");
    option.value = date;
    const titles = state.events
      .filter((item) => item.date === date)
      .map((item) => item.title)
      .join(", ");
    option.textContent = `${formatDate(date)} - ${titles}`;
    select.append(option);
  }
  select.value = dates.includes(current) ? current : dates[0];
  state.selectedDate = select.value;
}

function renderAttendance() {
  const list = $("#attendanceList");
  list.innerHTML = "";
  if (!state.members.length) {
    list.innerHTML = `<div class="day-detail">명단에서 동아리원을 먼저 추가해 주세요.</div>`;
    return;
  }
  for (const member of state.members) {
    const row = $("#attendanceRowTemplate").content.firstElementChild.cloneNode(true);
    const record = getAttendance(member.id, state.selectedDate);
    row.querySelector(".person-name").textContent = member.name;
    row.querySelector(".person-meta").innerHTML = buildMemberSummary(member);
    const status = row.querySelector(".status-select");
    const minutes = row.querySelector(".minutes-input");
    status.value = record.status || "present";
    minutes.value = record.minutes || "";
    status.disabled = !canEdit();
    minutes.disabled = !canEdit();
    status.addEventListener("change", () => {
      if (!requireEditPermission()) return;
      setAttendance(member.id, state.selectedDate, {
        status: status.value,
        minutes: Number(minutes.value || 0)
      });
      saveState();
      renderAttendance();
    });
    minutes.addEventListener("change", () => {
      if (!requireEditPermission()) return;
      setAttendance(member.id, state.selectedDate, {
        status: status.value,
        minutes: Number(minutes.value || 0)
      });
      saveState();
      renderAttendance();
    });
    list.append(row);
  }
}

function renderMembers() {
  const list = $("#memberList");
  list.innerHTML = "";
  if (!state.members.length) {
    list.innerHTML = `<div class="day-detail">아직 등록된 동아리원이 없습니다.</div>`;
    return;
  }
  for (const member of state.members) {
    const card = document.createElement("article");
    card.className = "member-card";
    card.innerHTML = `
      <div class="member-card-head">
        <div>
          <strong>${member.name}</strong>
          <div class="summary">${roleLabel(member.role)} · ${buildMemberSummary(member)}</div>
        </div>
        <div class="form-actions">
          <button type="button" class="history-toggle">기록 보기</button>
          <button type="button" class="delete-member">삭제</button>
        </div>
      </div>
      <div class="history">${buildHistory(member.id)}</div>
    `;
    card.querySelector(".history-toggle").addEventListener("click", () => {
      card.classList.toggle("open");
      card.querySelector(".history-toggle").textContent = card.classList.contains("open") ? "기록 닫기" : "기록 보기";
    });
    const deleteButton = card.querySelector(".delete-member");
    deleteButton.disabled = !canEdit();
    deleteButton.addEventListener("click", () => {
      if (!requireEditPermission()) return;
      state.members = state.members.filter((item) => item.id !== member.id);
      for (const day of Object.keys(state.attendance)) {
        delete state.attendance[day][member.id];
      }
      saveState();
      renderAll();
    });
    list.append(card);
  }
}

function buildHistory(memberId) {
  return summerPracticeDates
    .map((date) => {
      const record = getAttendance(memberId, date);
      const status = normalizedStatus(record);
      const minutes = record.minutes ? ` · ${record.minutes}분` : "";
      const events = state.events
        .filter((item) => item.date === date)
        .map((item) => item.title)
        .join(", ");
      return `
        <div class="history-item">
          <span class="history-date">${formatDate(date)}${events ? ` · ${events}` : ""}</span>
          <span class="history-status">${statusLabel(status)}${minutes}</span>
        </div>
      `;
    })
    .join("");
}

function statusLabel(status) {
  return {
    present: "출석",
    late: "지각",
    early: "조퇴",
    absent: "결석",
    excusedLate: "인정 지각",
    excusedAbsent: "인정 결석"
  }[status] || "출석";
}

function buildMemberSummary(member) {
  const summary = calculateMember(member.id);
  const limit = member.role === "active" ? 2 : 3;
  const risk = summary.absenceEquivalent >= limit ? " danger" : "";
  return `<span class="summary${risk}">출석률 ${summary.rate}% · 결석환산 ${summary.absenceEquivalent}회 · 벌금 ${summary.fee.toLocaleString()}원</span>`;
}

function calculateMember(memberId) {
  let present = 0;
  let late = 0;
  let absent = 0;
  let lateFee = 0;

  for (const date of summerPracticeDates) {
    const record = getAttendance(memberId, date);
    const status = normalizedStatus(record);
    if (status === "present" || status === "excusedLate" || status === "excusedAbsent") present += 1;
    if (status === "late" || status === "early") late += 1;
    if (status === "absent") absent += 1;
    lateFee += latePenaltyFee(status, record.minutes || 0);
  }

  const absenceEquivalent = absent + Math.floor(late / 2);
  const fee = absencePenaltyFee(absent) + lateFee;
  const rate = Math.round((present / summerPracticeDates.length) * 100);
  return { present, late, absent, absenceEquivalent, rate, fee };
}

function normalizedStatus(record) {
  if (!record.status) return "present";
  if (record.status === "late" && Number(record.minutes || 0) >= 50) return "absent";
  if (record.status === "early" && Number(record.minutes || 0) >= 50) return "absent";
  return record.status;
}

function absencePenaltyFee(count) {
  if (count <= 0) return 0;
  if (count === 1) return 3000;
  if (count === 2) return 6000;
  if (count === 3) return 10000;
  return 15000;
}

function latePenaltyFee(status, minutes) {
  if (status !== "late" && status !== "early") return 0;
  if (minutes <= 0) return 0;
  if (minutes <= 10) return 1000;
  if (minutes <= 20) return 3000;
  if (minutes <= 30) return 5000;
  return 10000;
}

function getAttendance(memberId, date) {
  return state.attendance?.[date]?.[memberId] || { status: "present", minutes: 0 };
}

function setAttendance(memberId, date, record) {
  if (!state.attendance[date]) state.attendance[date] = {};
  state.attendance[date][memberId] = record;
}

function roleLabel(role) {
  return role === "active" ? "활동기" : "준비기";
}

function formatDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = ["일", "월", "화", "수", "목", "금", "토"][new Date(year, month - 1, day).getDay()];
  return `${month}/${day} ${weekday}`;
}

function toDateId(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function updatePermissionUI() {
  const editable = canEdit();
  $("#markAllPresent").disabled = !editable;
  $("#clearDay").disabled = !editable;
  $("#memberName").disabled = !editable;
  $("#memberRole").disabled = !editable;
  $("#memberForm button[type='submit']").disabled = !editable;

  const message = editable
    ? "관리자 권한으로 접속 중입니다. 출석과 명단을 수정할 수 있습니다."
    : "보기 전용입니다. 출석장/임원진 Google 계정으로 로그인하면 수정할 수 있습니다.";
  $("#attendancePermission").textContent = message;
  $("#memberPermission").textContent = message;
}

function updateAuthUI() {
  $("#userStatus").textContent = currentUser ? (isAdmin ? "관리자 로그인" : "보기 전용 로그인") : "로그인 전";
  $("#loginGoogle").hidden = Boolean(currentUser);
  $("#logoutGoogle").hidden = !currentUser;
}

function getFirebaseConfig() {
  const configured = Object.values(FIREBASE_CONFIG).every(Boolean);
  if (configured) {
    return { ...FIREBASE_CONFIG, dbPath: DB_PATH };
  }

  const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
  if (settings.apiKey && settings.databaseURL && settings.projectId && settings.appId) {
    return settings;
  }

  return null;
}

async function connectFirebase(settings) {
  if (!settings?.apiKey || !settings.databaseURL || !settings.projectId || !settings.appId) {
    $("#syncStatus").textContent = "온라인 저장 설정 필요";
    updatePermissionUI();
    return;
  }

  $("#syncStatus").textContent = "온라인 연결 중";
  const [appModule, database, auth] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js"),
    import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js")
  ]);
  const app = appModule.getApps().length ? appModule.getApp() : appModule.initializeApp({
    apiKey: settings.apiKey,
    authDomain: settings.authDomain,
    databaseURL: settings.databaseURL,
    projectId: settings.projectId,
    appId: settings.appId
  });
  const db = database.getDatabase(app);
  firebaseApi = database;
  authApi = auth;
  authInstance = auth.getAuth(app);
  dbRef = database.ref(db, settings.dbPath || DB_PATH);
  remoteReady = true;
  $("#syncStatus").textContent = "온라인 연결됨";
  updatePermissionUI();
  updateAuthUI();

  auth.onAuthStateChanged(authInstance, (user) => {
    currentUser = user;
    isAdmin = false;
    updateAuthUI();
    updatePermissionUI();
    renderAll();

    if (!user) return;

    const adminRef = database.child(dbRef, `admins/${user.uid}`);
    database.onValue(adminRef, (snapshot) => {
      isAdmin = snapshot.val() === true;
      updateAuthUI();
      updatePermissionUI();
      renderAll();
    });
  });

  database.onValue(dbRef, (snapshot) => {
    const remote = snapshot.val();
    if (!remote && canEdit()) {
      saveState();
      return;
    }
    if (!remote) return;
    isApplyingRemote = true;
    state.events = mergeEvents(seedEvents, remote.events || []);
    state.members = remote.members || [];
    state.attendance = remote.attendance || {};
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    isApplyingRemote = false;
    renderAll();
  });
}

init();
