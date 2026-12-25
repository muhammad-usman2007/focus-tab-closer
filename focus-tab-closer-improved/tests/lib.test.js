import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatDuration,
  isAllowedUrl,
  normalizeAllowlist,
  normalizeDomain,
  remainingMinutes
} from "../lib.js";

test("normalizeDomain cleans full URLs", () => {
  assert.equal(normalizeDomain("https://www.Docs.Google.com/document/d/1"), "docs.google.com");
  assert.equal(normalizeDomain("mail.google.com:443"), "mail.google.com");
  assert.equal(normalizeDomain("  example.com  "), "example.com");
});

test("normalizeDomain rejects junk", () => {
  assert.equal(normalizeDomain(""), "");
  assert.equal(normalizeDomain("not a domain"), "");
  assert.equal(normalizeDomain("localhost"), "");
  assert.equal(normalizeDomain("chrome://extensions"), "");
});

test("normalizeAllowlist dedupes and drops invalid entries", () => {
  assert.deepEqual(
    normalizeAllowlist(["docs.google.com", "https://docs.google.com/x", "junk", "mail.google.com"]),
    ["docs.google.com", "mail.google.com"]
  );
});

test("isAllowedUrl matches domain and subdomains only", () => {
  const list = ["google.com"];
  assert.equal(isAllowedUrl("https://google.com/search", list), true);
  assert.equal(isAllowedUrl("https://docs.google.com/document", list), true);
  assert.equal(isAllowedUrl("https://notgoogle.com/", list), false);
  assert.equal(isAllowedUrl("https://google.com.evil.example/", list), false);
  assert.equal(isAllowedUrl("", list), false);
  assert.equal(isAllowedUrl("chrome://newtab", list), false);
});

test("formatDuration", () => {
  assert.equal(formatDuration(0), "0 min");
  assert.equal(formatDuration(25), "25 min");
  assert.equal(formatDuration(60), "1h");
  assert.equal(formatDuration(95), "1h 35m");
});

test("remainingMinutes", () => {
  const now = 1_000_000;
  assert.equal(remainingMinutes(null, now), null);
  assert.equal(remainingMinutes(now + 25 * 60000, now), 25);
  assert.equal(remainingMinutes(now - 60000, now), 0);
});
