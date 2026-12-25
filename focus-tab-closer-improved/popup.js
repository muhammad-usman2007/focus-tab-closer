// Focus Tab Closer - popup logic

import { formatDuration, hostnameOf, normalizeAllowlist, remainingMinutes } from "./lib.js";

const dot = document.getElementById("dot");
const statusText = document.getElementById("statusText");
const workBox = document.getElementById("workBox");
const workTitle = document.getElementById("workTitle");
const timerBox = document.getElementById("timerBox");
const durationEl = document.getElementById("duration");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const allowlistEl = document.getElementById("allowlist");
const addCurrentBtn = document.getElementById("addCurrentBtn");
const saveBtn = document.getElementById("saveBtn");
const countEl = document.getElementById("count");
const statsEl = document.getElementById("stats");
const msgEl = document.getElementById("msg");

function render(state) {
  const on = !!state.focusEnabled;
  dot.classList.toggle("on", on);
  const left = remainingMinutes(state.sessionEndsAt, Date.now());
  statusText.textContent = on
    ? "Focus is ON" + (left != null ? " (" + left + " min left)" : "")
    : "Focus is off";
  startBtn.hidden = on;
  timerBox.hidden = on;
  stopBtn.hidden = !on;
  if (on) {
    workBox.hidden = false;
    workTitle.textContent = state.workTitle || state.workUrl || "Your work tab";
    countEl.textContent = "Tabs closed this session: " + (state.blockedCount || 0);
  } else {
    workBox.hidden = true;
    countEl.textContent = "";
  }
  statsEl.textContent =
    "All time: " + (state.totalSessions || 0) + " sessions, " +
    (state.totalBlocked || 0) + " tabs closed, " +
    formatDuration(state.totalFocusMinutes || 0) + " focused.";
  const saved = (state.allowlist || []).join("\n");
  if (document.activeElement !== allowlistEl && allowlistEl.value !== saved) {
    allowlistEl.value = saved;
  }
}

async function refresh() {
  const res = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  if (res && res.ok) render(res.state);
}

async function currentTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs && tabs[0];
}

startBtn.addEventListener("click", async () => {
  msgEl.textContent = "";
  const tab = await currentTab();
  if (!tab || tab.id == null) {
    msgEl.textContent = "Could not find the current tab. Try again.";
    return;
  }
  const res = await chrome.runtime.sendMessage({
    type: "START_FOCUS",
    durationMinutes: Number(durationEl.value) || 0,
    tab: { id: tab.id, windowId: tab.windowId, title: tab.title || "", url: tab.url || tab.pendingUrl || "" }
  });
  if (res && res.ok) {
    render(res.state);
    msgEl.textContent = "Focus is on. Other tabs in this window were closed.";
  }
});

stopBtn.addEventListener("click", async () => {
  const res = await chrome.runtime.sendMessage({ type: "STOP_FOCUS" });
  if (res && res.ok) {
    render(res.state);
    msgEl.textContent = "Focus is off. You can open tabs normally again.";
  }
});

addCurrentBtn.addEventListener("click", async () => {
  const tab = await currentTab();
  const host = hostnameOf((tab && (tab.url || tab.pendingUrl)) || "");
  if (!host) {
    msgEl.textContent = "This tab has no site to allow.";
    return;
  }
  const list = normalizeAllowlist([...allowlistEl.value.split("\n"), host]);
  allowlistEl.value = list.join("\n");
  msgEl.textContent = host + " added. Click Save allowed sites.";
});

saveBtn.addEventListener("click", async () => {
  const list = normalizeAllowlist(allowlistEl.value.split("\n"));
  const res = await chrome.runtime.sendMessage({ type: "SAVE_ALLOWLIST", allowlist: list });
  if (res && res.ok) {
    allowlistEl.value = (res.allowlist || []).join("\n");
    render(res.state);
    msgEl.textContent = "Allowed sites saved.";
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local") refresh();
});

refresh();
