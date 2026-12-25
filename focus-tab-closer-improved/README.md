# Focus Tab Closer

A small Chrome extension that keeps only your work tab open. While focus is
on, any other tab you open closes right away, so distractions cannot pull
you away from your work.

No account. No tracking. No network calls. Your settings and stats stay in
your browser.

## Features

- One work tab: set the current tab as your work tab and every other tab in
  the window closes.
- New tabs close instantly while focus is on, including empty Ctrl+T tabs.
- Allowed sites: list sites like `docs.google.com` that may stay open, or
  click **Allow this site** for the current tab.
- Session timer: 25, 50 or 90 minutes, or no timer. Focus stops by itself
  when the timer ends.
- Keyboard shortcut: **Alt+Shift+F** starts or stops focus.
- Honest stats: sessions, tabs closed and total focused time, stored
  locally only.
- Green **ON** badge while focus is active.

## Install

### From a release zip

1. Download the latest `focus-tab-closer-vX.Y.Z.zip` from
   [Releases](https://github.com/muhammad-usman2007/focus-tab-closer/releases)
   and unzip it.
2. Open Chrome and go to `chrome://extensions` (Edge: `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the unzipped folder.
5. Pin **Focus Tab Closer** from the puzzle piece menu.

This works on a computer browser only, not on phone.

## How to use

1. Open your work tab (the one site you want to stay on).
2. Click the Focus Tab Closer icon, pick a session length, and press
   **Set this tab as my work tab and start focus**.
3. Every other tab in that window closes. Any new tab closes instantly.
4. Switching to a tab that is not allowed closes it and brings you back.
5. To stop, click the icon and press **Stop focus**, press Alt+Shift+F,
   wait for the timer, or close the work tab.

## Allowed sites (optional)

Add one site per line in the popup, for example:

```
docs.google.com
mail.google.com
```

Tabs on these sites (and their subdomains) will not be closed. Leave the
list empty for full strict focus.

Note: links that open in a new tab will also close unless the site is
listed here.

## Privacy

- Permissions used: `tabs` (to see and close tabs), `storage` (to save your
  settings and stats locally) and `alarms` (to end timed sessions).
- No data leaves your browser. There are no network calls, no analytics
  and no account.

## Notes and limits

- Tabs already open in other windows before you start are left alone, but
  new tabs opened anywhere during focus close unless allowed.
- The extension cannot stop you switching to another browser, another
  Chrome profile, or another app. It guards this browser profile only.
- Closing the work tab or its window turns focus off by itself.

## Development

The extension is plain JavaScript with no build step.

```sh
node --test "tests/*.test.js"
```

`lib.js` holds the pure logic (allowlist matching, timers, formatting) and
is covered by the tests. `background.js` is the Manifest V3 service worker
and `popup.js` drives the popup.

## Contributing

Bug reports and small pull requests are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE). Anyone can use, copy, modify and share this
code, as long as the copyright notice stays in it.
