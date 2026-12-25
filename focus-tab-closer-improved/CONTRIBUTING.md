# Contributing

Thanks for helping Focus Tab Closer stay small and reliable.

## Report a bug

Open an issue with:

- Chrome or Edge version and your operating system
- What you did, step by step
- What you expected and what happened instead
- Whether an allowed site was involved

## Make a change

1. Fork the repo and create a branch.
2. Keep the change small and focused. This extension does one job.
3. Put pure logic in `lib.js` so it can be tested, and add a test in
   `tests/` for new logic.
4. Run the tests before opening a pull request:

```sh
node --test "tests/*.test.js"
```

5. Do not add network calls, analytics, accounts or new permissions
   without discussing it in an issue first. Privacy is a feature here.

## Test in Chrome

Load the folder with **Load unpacked** at `chrome://extensions` (Developer
mode on), then reload the extension after each change.
