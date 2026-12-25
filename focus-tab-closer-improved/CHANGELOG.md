# Changelog

## 1.1.0 - 2026-12-25

- Session timer: 25, 50 or 90 minutes, or no timer. Focus stops by itself
  when the timer ends, even if the service worker was asleep.
- Keyboard shortcut Alt+Shift+F starts or stops focus.
- Local stats: total sessions, total tabs closed and total focused time.
- **Allow this site** button adds the current site to the allowed list.
- Allowed sites are cleaned and validated on save (full URLs, duplicates
  and junk entries are handled).
- Fixed a counter race where rapid tab closes could lose counts.
- Pure logic moved to `lib.js` with unit tests (`node --test "tests/*.test.js"`).
- Added CONTRIBUTING, SECURITY, issue templates and CI.

## 1.0.0 - 2026-11-23

- First release: set a work tab, other tabs close automatically, optional
  allowed sites, ON badge and per-session closed count.
