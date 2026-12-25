// Shared pure logic for Focus Tab Closer.
// Kept separate from the Chrome APIs so it can be unit tested with Node.

export function normalizeDomain(entry) {
  let value = String(entry || "").trim().toLowerCase();
  if (!value) return "";
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  value = value.split("/")[0].split("?")[0].split("#")[0];
  value = value.replace(/^www\./, "");
  value = value.replace(/:\d+$/, "");
  // A usable entry looks like a hostname: labels of letters, numbers and
  // hyphens separated by dots, with at least one dot.
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(value)) return "";
  return value;
}

export function normalizeAllowlist(entries) {
  const seen = new Set();
  const result = [];
  for (const entry of entries || []) {
    const domain = normalizeDomain(entry);
    if (domain && !seen.has(domain)) {
      seen.add(domain);
      result.push(domain);
    }
  }
  return result;
}

export function hostnameOf(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch (e) {
    return "";
  }
}

export function isAllowedUrl(url, allowlist) {
  if (!url) return false;
  const host = hostnameOf(url);
  if (!host) return false;
  return normalizeAllowlist(allowlist).some(
    (domain) => host === domain || host.endsWith("." + domain)
  );
}

export function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes || 0));
  if (minutes < 60) return minutes + " min";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? hours + "h " + rest + "m" : hours + "h";
}

export function remainingMinutes(endsAt, now) {
  if (!endsAt) return null;
  return Math.max(0, Math.ceil((endsAt - now) / 60000));
}
