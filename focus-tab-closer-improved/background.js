// Focus Tab Closer - background service worker
// While focus is ON, your chosen work tab is the only tab allowed.
// Any other tab that gets opened is closed right away, unless its
// site is on your allowed list.

import { isAllowedUrl, normalizeAllowlist } from "./lib.js";

const DEFAULTS = {
  focusEnabled: false,
  workTabId: null,
  workWindowId: null,
  workTitle: "",
  workUrl: "",
  blockedCount: 0,
  allowlist: [],
  sessionStartedAt: null,
  sessionEndsAt: null,
  totalSessions: 0,
  totalBlocked: 0,
  totalFocusMinutes: 0
};

const TIMER_ALARM = "focus-session-end";

// Serialize state writes so rapid tab closes cannot lose counter updates.
let writeQueue = Promise.resolve();
function enqueue(task) {
  writeQueue = writeQueue.then(task, task);
  return writeQueue;
}

async function getState() {
  const data = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...data };
}

function setState(patch) {
  return enqueue(() => chrome.storage.local.set(patch));
}

function isOwnPage(url) {
  return typeof url === "string" && url.startsWith("chrome-extension://" + chrome.runtime.id + "/");
}

function isAllowed(url, allowlist) {
  return isOwnPage(url) || isAllowedUrl(url, allowlist);
}

async function updateBadge(enabled) {
  try {
    await chrome.action.setBadgeText({ text: enabled ? "ON" : "" });
    if (enabled) {
      await chrome.action.setBadgeBackgroundColor({ color: "#1a9e4b" });
    }
  } catch (e) { /* badge is cosmetic, ignore failures */ }
}

async function closeTab(tabId) {
  try {
    await chrome.tabs.remove(tabId);
  } catch (e) {
    return false;
  }
  await enqueue(async () => {
    const state = await getState();
    await chrome.storage.local.set({
      blockedCount: (state.blockedCount || 0) + 1,
      totalBlocked: (state.totalBlocked || 0) + 1
    });
  });
  return true;
}

async function startFocus(tab, durationMinutes) {
  const now = Date.now();
  const minutes = Number(durationMinutes) || 0;
  const state = await getState();
  await setState({
    focusEnabled: true,
    workTabId: tab.id,
    workWindowId: tab.windowId,
    workTitle: tab.title || "",
    workUrl: tab.url || tab.pendingUrl || "",
    blockedCount: 0,
    sessionStartedAt: now,
    sessionEndsAt: minutes > 0 ? now + minutes * 60000 : null,
    totalSessions: (state.totalSessions || 0) + 1
  });
  await updateBadge(true);
  try { await chrome.alarms.clear(TIMER_ALARM); } catch (e) {}
  if (minutes > 0) {
    try { await chrome.alarms.create(TIMER_ALARM, { delayInMinutes: minutes }); } catch (e) {}
  }

  // Close every other tab already open in this window.
  const others = await chrome.tabs.query({ windowId: tab.windowId });
  const fresh = await getState();
  for (const t of others) {
    if (t.id === tab.id) continue;
    if (isAllowed(t.url || t.pendingUrl || "", fresh.allowlist)) continue;
    await closeTab(t.id);
  }
  try { await chrome.tabs.update(tab.id, { active: true }); } catch (e) {}
}

async function stopFocus() {
  const state = await getState();
  const patch = {
    focusEnabled: false,
    workTabId: null,
    workWindowId: null,
    workTitle: "",
    workUrl: "",
    sessionStartedAt: null,
    sessionEndsAt: null
  };
  if (state.focusEnabled && state.sessionStartedAt) {
    const minutes = Math.round((Date.now() - state.sessionStartedAt) / 60000);
    patch.totalFocusMinutes = (state.totalFocusMinutes || 0) + Math.max(0, minutes);
  }
  await setState(patch);
  await updateBadge(false);
  try { await chrome.alarms.clear(TIMER_ALARM); } catch (e) {}
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === TIMER_ALARM) await stopFocus();
});

// Keyboard shortcut: Alt+Shift+F toggles focus on the current tab.
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-focus") return;
  const state = await getState();
  if (state.focusEnabled) {
    await stopFocus();
    return;
  }
  const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const tab = tabs && tabs[0];
  if (tab && tab.id != null) await startFocus(tab, 0);
});

// A brand new tab was opened anywhere: close it unless it is the work
// tab or an allowed site.
chrome.tabs.onCreated.addListener(async (tab) => {
  const state = await getState();
  if (!state.focusEnabled || state.workTabId == null) return;
  if (tab.id === state.workTabId) return;
  const url = tab.pendingUrl || tab.url || "";
  if (isAllowed(url, state.allowlist)) return;
  await closeTab(tab.id);
});

// A tab navigated somewhere new: if it is not the work tab and the new
// site is not allowed, close it. Also keep the work tab info fresh.
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const state = await getState();
  if (!state.focusEnabled || state.workTabId == null) return;
  if (tabId === state.workTabId) {
    if (changeInfo.title || changeInfo.url) {
      await setState({ workTitle: tab.title || state.workTitle, workUrl: tab.url || state.workUrl });
    }
    return;
  }
  if (!changeInfo.url) return;
  if (tab.windowId !== state.workWindowId) return;
  if (isAllowed(changeInfo.url, state.allowlist)) return;
  await closeTab(tabId);
});

// Switching to some other tab inside the work window: close it and go
// back to the work tab, unless that tab is an allowed site.
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const state = await getState();
  if (!state.focusEnabled || state.workTabId == null) return;
  if (activeInfo.windowId !== state.workWindowId) return;
  if (activeInfo.tabId === state.workTabId) return;
  let tab = null;
  try { tab = await chrome.tabs.get(activeInfo.tabId); } catch (e) { return; }
  if (isAllowed(tab.url || tab.pendingUrl || "", state.allowlist)) return;
  const closed = await closeTab(activeInfo.tabId);
  if (closed) {
    try { await chrome.tabs.update(state.workTabId, { active: true }); } catch (e) {}
  }
});

// If the work tab itself is closed, focus mode turns off.
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const state = await getState();
  if (state.focusEnabled && tabId === state.workTabId) {
    await stopFocus();
  }
});

chrome.windows.onRemoved.addListener(async (windowId) => {
  const state = await getState();
  if (state.focusEnabled && windowId === state.workWindowId) {
    await stopFocus();
  }
});

// Messages from the popup.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg && msg.type === "START_FOCUS" && msg.tab) {
      await startFocus(msg.tab, msg.durationMinutes);
      sendResponse({ ok: true, state: await getState() });
    } else if (msg && msg.type === "STOP_FOCUS") {
      await stopFocus();
      sendResponse({ ok: true, state: await getState() });
    } else if (msg && msg.type === "SAVE_ALLOWLIST") {
      const allowlist = normalizeAllowlist(msg.allowlist || []);
      await setState({ allowlist });
      sendResponse({ ok: true, state: await getState(), allowlist });
    } else if (msg && msg.type === "GET_STATE") {
      sendResponse({ ok: true, state: await getState() });
    } else {
      sendResponse({ ok: false });
    }
  })();
  return true; // keep the message channel open for the async reply
});

// Restore the badge after the service worker restarts. If a timed
// session already ended while the worker slept, stop it cleanly.
(async () => {
  const state = await getState();
  if (state.focusEnabled && state.sessionEndsAt && state.sessionEndsAt <= Date.now()) {
    await stopFocus();
    return;
  }
  await updateBadge(!!state.focusEnabled);
})();
