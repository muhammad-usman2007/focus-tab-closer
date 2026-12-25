import { test } from "node:test";
import assert from "node:assert/strict";

// Minimal chrome.* stub so the service worker can run under Node.
const store = {};
const listeners = {};
const removedTabs = [];
let tabsInWindow = [];

function capture(name) {
  return { addListener: (fn) => { listeners[name] = fn; } };
}

globalThis.chrome = {
  runtime: { id: "test-extension", onMessage: capture("onMessage") },
  storage: {
    local: {
      get: async (defaults) => ({ ...defaults, ...store }),
      set: async (patch) => { Object.assign(store, patch); }
    },
    onChanged: capture("storageOnChanged")
  },
  action: {
    setBadgeText: async () => {},
    setBadgeBackgroundColor: async () => {}
  },
  alarms: {
    create: async () => {},
    clear: async () => {},
    onAlarm: capture("onAlarm")
  },
  commands: { onCommand: capture("onCommand") },
  tabs: {
    query: async () => tabsInWindow,
    remove: async (id) => { removedTabs.push(id); },
    update: async () => {},
    get: async (id) => tabsInWindow.find((t) => t.id === id),
    onCreated: capture("tabsOnCreated"),
    onUpdated: capture("tabsOnUpdated"),
    onActivated: capture("tabsOnActivated"),
    onRemoved: capture("tabsOnRemoved")
  },
  windows: { onRemoved: capture("windowsOnRemoved") }
};

await import("../background.js");

function send(msg) {
  return new Promise((resolve) => listeners.onMessage(msg, {}, resolve));
}

test("start focus closes other tabs, keeps allowed sites, counts them", async () => {
  tabsInWindow = [
    { id: 1, windowId: 10, title: "Work", url: "https://example.com/work" },
    { id: 2, windowId: 10, title: "Social", url: "https://facebook.com/" },
    { id: 3, windowId: 10, title: "Doc", url: "https://docs.google.com/document" }
  ];
  await send({ type: "SAVE_ALLOWLIST", allowlist: ["https://docs.google.com/x", "junk"] });
  const res = await send({
    type: "START_FOCUS",
    durationMinutes: 25,
    tab: tabsInWindow[0]
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.focusEnabled, true);
  assert.deepEqual(res.state.allowlist, ["docs.google.com"]);
  assert.deepEqual(removedTabs, [2]);
  assert.equal(res.state.blockedCount, 1);
  assert.equal(res.state.totalSessions, 1);
  assert.ok(res.state.sessionEndsAt > Date.now());
});

test("new non-allowed tab closes, allowed tab stays", async () => {
  await listeners.tabsOnCreated({ id: 4, windowId: 10, url: "https://youtube.com/" });
  await listeners.tabsOnCreated({ id: 5, windowId: 10, url: "https://docs.google.com/sheet" });
  assert.deepEqual(removedTabs, [2, 4]);
  const res = await send({ type: "GET_STATE" });
  assert.equal(res.state.blockedCount, 2);
  assert.equal(res.state.totalBlocked, 2);
});

test("stop focus clears the session", async () => {
  const res = await send({ type: "STOP_FOCUS" });
  assert.equal(res.state.focusEnabled, false);
  assert.equal(res.state.workTabId, null);
  assert.equal(res.state.sessionEndsAt, null);
});
